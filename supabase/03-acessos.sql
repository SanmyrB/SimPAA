-- =====================================================================
-- 03. PROFESSORES, TURMAS E ADMINISTRADOR
-- Rode depois do 02. Pode rodar de novo sem estragar.
--
-- Estudante: cria a conta sozinho ou pelo link de um professor. As duas
--   contas funcionam igual, e dá para entrar numa turma depois, ou sair dela.
-- Professor: pede no cadastro. Só depois de aprovado ganha o link da turma.
-- Administrador: aprova ou recusa professores, com as duas etapas ativas.
--
-- As tabelas ficam fechadas para o site: tudo passa pelas funções abaixo,
-- que conferem quem está pedindo.
-- =====================================================================
begin;

-- Funções da primeira versão, das quatro áreas, que o site não usa mais
drop function if exists public.minhas_areas(), public.pedir_areas(text[]),
  public.pedidos_de_acesso(), public.decidir_acesso(uuid, text, boolean);

-- ---------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------
create table if not exists public.administradores (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.professores (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  situacao     text not null default 'pedido'
               check (situacao in ('pedido', 'liberado', 'recusado')),
  pedido_em    timestamptz not null default now(),
  decidido_em  timestamptz,
  decidido_por uuid references auth.users (id) on delete set null,
  check ((situacao = 'pedido') = (decidido_em is null))
);

-- O código do link. Só existe para professor aprovado.
create table if not exists public.convites (
  professor_id uuid primary key references public.professores (user_id) on delete cascade,
  codigo       text not null unique default replace(gen_random_uuid()::text, '-', ''),
  aberto       boolean not null default true
);

-- Estudante sem linha aqui: conta própria. No máximo um professor por vez.
create table if not exists public.alunos (
  aluno_id     uuid primary key references auth.users (id) on delete cascade,
  professor_id uuid not null references public.professores (user_id) on delete cascade,
  entrou_em    timestamptz not null default now(),
  check (aluno_id <> professor_id)
);
create index if not exists alunos_professor_idx on public.alunos (professor_id);

select public.fechar_tabela(t)
  from unnest(array['administradores', 'professores', 'convites', 'alunos']) t;

-- ---------------------------------------------------------------------
-- 2. Quem é quem
--    O site nunca cadastra administrador: só o script 05, no SQL Editor.
-- ---------------------------------------------------------------------
create or replace function public.sou_administrador()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.dois_fatores_ok()
     and exists (select 1 from public.administradores a where a.user_id = auth.uid());
$$;

create or replace function public.exigir_administrador()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.sou_administrador() then
    raise exception 'Só o administrador pode fazer isso.' using errcode = '42501';
  end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'A conta do administrador precisa da verificação em duas etapas. Ative em Minha conta.'
      using errcode = '42501', hint = 'ativar_dois_fatores';
  end if;
end;
$$;

create or replace function public.exigir_professor()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_dois_fatores();
  if not exists (select 1 from public.professores p
                  where p.user_id = auth.uid() and p.situacao = 'liberado') then
    raise exception 'Só um professor aprovado pode fazer isso.' using errcode = '42501';
  end if;
end;
$$;

-- papel: 'professor' só depois de aprovado; antes disso, 'estudante'.
-- pedido: situação do pedido de professor, vazia para quem não pediu.
-- professor: de quem é a turma, vazio na conta própria.
create or replace function public.meu_vinculo()
returns table (papel text, pedido text, professor text, professor_curso text,
               professor_ies text, entrou_em timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_dois_fatores();
  return query
  select case when p.situacao = 'liberado' then 'professor' else 'estudante' end,
         p.situacao, d.nome, d.curso, d.ies, a.entrou_em
    from (select auth.uid() as id) eu
    left join public.professores p on p.user_id = eu.id
    left join public.alunos a on a.aluno_id = eu.id
    left join public.perfis d on d.id = a.professor_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Entrar na turma pelo link
-- ---------------------------------------------------------------------
-- Uso interno, o site não chama. Falso: link errado, trocado ou fechado.
create or replace function public.vincular(p_aluno uuid, p_codigo text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_professor uuid;
begin
  -- segura o convite: não dá para fechá-lo no meio da entrada
  select c.professor_id into v_professor from public.convites c
   where c.codigo = p_codigo and c.aberto for share;
  if v_professor is null then
    return false;
  end if;
  -- a IES passa a ser a do professor, e fica travada enquanto durar a turma
  update public.perfis a
     set ies = coalesce(d.ies, a.ies), curso = coalesce(a.curso, d.curso)
    from public.perfis d
   where a.id = p_aluno and d.id = v_professor;
  insert into public.alunos (aluno_id, professor_id) values (p_aluno, v_professor);
  return true;
end;
$$;

-- ÚNICA função aberta a quem não entrou: a tela do link mostra de quem ele é.
-- Só responde a quem tem o código, que não dá para adivinhar.
create or replace function public.ver_convite(p_codigo text)
returns table (professor text, curso text, ies text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.nome, d.curso, d.ies
    from public.convites c join public.perfis d on d.id = c.professor_id
   where c.codigo = p_codigo and c.aberto;
$$;

create or replace function public.entrar_na_turma(p_codigo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_dois_fatores();
  if not exists (select 1 from auth.users u
                  where u.id = auth.uid() and u.email_confirmed_at is not null) then
    raise exception 'Confirme o seu e-mail antes de entrar numa turma.';
  end if;
  if exists (select 1 from public.professores p
              where p.user_id = auth.uid() and p.situacao <> 'recusado') then
    raise exception 'Conta de professor não entra em turma.';
  end if;
  if exists (select 1 from public.alunos a where a.aluno_id = auth.uid()) then
    raise exception 'Saia da turma atual antes de entrar em outra.';
  end if;
  if not public.vincular(auth.uid(), p_codigo) then
    raise exception 'Este link não funciona. Peça um novo ao professor.';
  end if;
end;
$$;

create or replace function public.sair_da_turma()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_dois_fatores();
  delete from public.alunos a where a.aluno_id = auth.uid();
end;
$$;

-- Quando o e-mail é confirmado: guarda o pedido de professor ou entra na turma
-- do link. O que vem do navegador só PEDE: ninguém vira professor aqui. O link
-- é conferido nesta hora: se já foi trocado ou fechado, a conta nasce própria,
-- e ninguém fica esperando fora da vista do professor.
create or replace function public.novo_vinculo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if new.email_confirmed_at is null then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if old.email_confirmed_at is not null then
      return new;
    end if;
  end if;
  if v ->> 'tipo' = 'professor' then
    insert into public.professores (user_id) values (new.id) on conflict do nothing;
  elsif v ->> 'convite' is not null
        and not exists (select 1 from public.alunos a where a.aluno_id = new.id) then
    perform public.vincular(new.id, v ->> 'convite');
  end if;
  return new;
end;
$$;

-- Roda depois do simpaa_novo_usuario (ordem alfabética), que cria o perfil
drop trigger if exists simpaa_novo_vinculo on auth.users;
create trigger simpaa_novo_vinculo
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.novo_vinculo();

-- Quem entrou pela versão antiga sem confirmar o e-mail: entra de novo, com o
-- link conferido, quando confirmar
delete from public.alunos a using auth.users u
 where u.id = a.aluno_id and u.email_confirmed_at is null;

-- Recomeça um cadastro que outra pessoa começou com o e-mail de alguém. Quem
-- digitou o código do e-mail, mas não sabe a senha da conta, é o dono do e-mail
-- e não de quem a criou: a conta é apagada, e o site a cria de novo com a senha
-- certa. Só vale logo depois do código, para uma sessão aberta por ele.
create or replace function public.recomecar_cadastro()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_dois_fatores();
  if not exists (
       select 1
         from jsonb_array_elements(
                case when jsonb_typeof(auth.jwt() -> 'amr') = 'array'
                     then auth.jwt() -> 'amr' else '[]'::jsonb end) as a
        where a ->> 'method' = 'otp')
     or not exists (
       select 1 from auth.users u
        where u.id = auth.uid() and u.email_confirmed_at > now() - interval '5 minutes') then
    raise exception 'Este cadastro já foi concluído. Use "Esqueceu a senha?".';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- A IES não muda para quem está numa turma nem para professor. O nome e o curso
-- também não, depois de aprovado: são os que o administrador conferiu, e o link
-- da turma os mostra. O administrador muda pelo SQL Editor, sem sessão do site.
create or replace function public.travar_ies()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if (new.nome is distinct from old.nome or new.curso is distinct from old.curso)
     and exists (select 1 from public.professores p
                  where p.user_id = new.id and p.situacao = 'liberado') then
    raise exception 'O nome e o curso foram conferidos na aprovação. Para mudar, fale com o administrador.';
  end if;
  if new.ies is distinct from old.ies and (
       exists (select 1 from public.alunos a where a.aluno_id = new.id)
    or exists (select 1 from public.professores p
                where p.user_id = new.id and p.situacao <> 'recusado')) then
    raise exception 'A instituição não pode ser mudada nesta conta.';
  end if;
  return new;
end;
$$;
drop trigger if exists simpaa_travar_ies on public.perfis;
create trigger simpaa_travar_ies
  before update on public.perfis
  for each row execute function public.travar_ies();

-- ---------------------------------------------------------------------
-- 4. O professor: link e alunos
-- ---------------------------------------------------------------------
create or replace function public.meu_convite()
returns table (codigo text, aberto boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_professor();
  return query select c.codigo, c.aberto from public.convites c
                where c.professor_id = auth.uid();
end;
$$;

-- O link antigo para de funcionar na hora; quem já entrou continua
create or replace function public.trocar_convite()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_codigo text;
begin
  perform public.exigir_professor();
  update public.convites c set codigo = default
   where c.professor_id = auth.uid() returning c.codigo into v_codigo;
  return v_codigo;
end;
$$;

create or replace function public.abrir_convite(p_aberto boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_professor();
  update public.convites c set aberto = coalesce(p_aberto, false)
   where c.professor_id = auth.uid();
end;
$$;

-- Sem o e-mail do aluno, e só quem já confirmou o dele
create or replace function public.meus_alunos()
returns table (aluno_id uuid, nome text, semestre smallint, entrou_em timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_professor();
  return query
  select a.aluno_id, p.nome, p.semestre, a.entrou_em
    from public.alunos a
    join public.perfis p on p.id = a.aluno_id
    join auth.users u on u.id = a.aluno_id and u.email_confirmed_at is not null
   where a.professor_id = auth.uid()
   order by p.nome;
end;
$$;

-- Tira da turma. A conta do estudante continua, agora própria.
create or replace function public.remover_aluno(p_aluno uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_professor();
  delete from public.alunos a
   where a.aluno_id = p_aluno and a.professor_id = auth.uid();
  if not found then
    raise exception 'Esse aluno não está na sua turma.';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. O administrador: aprovar professores
-- ---------------------------------------------------------------------
create or replace function public.pedidos_de_professor()
returns table (user_id uuid, nome text, email text, curso text, ies text,
               situacao text, pedido_em timestamptz, decidido_em timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_administrador();
  return query
  select s.user_id, p.nome, u.email::text, p.curso, p.ies,
         s.situacao, s.pedido_em, s.decidido_em
    from public.professores s
    join auth.users u on u.id = s.user_id and u.email_confirmed_at is not null
    join public.perfis p on p.id = s.user_id
   order by (s.situacao = 'pedido') desc, s.pedido_em desc;
end;
$$;

-- p_liberar falso: recusa um pedido, ou tira um professor já aprovado. A turma
-- dele se desfaz, e os alunos ficam com conta própria.
-- p_visto: nome, email, curso e ies que estavam na tela. Para aprovar, precisam
-- ser os de agora: a pessoa pode ter mudado o perfil depois que a lista abriu.
drop function if exists public.decidir_professor(uuid, boolean);
create or replace function public.decidir_professor(p_user uuid, p_liberar boolean, p_visto jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_administrador();
  if p_liberar is null then
    raise exception 'Escolha aprovar ou recusar.';
  end if;
  if p_liberar then
    -- segura o perfil: ele não muda entre a conferência e a aprovação
    perform 1 from public.perfis p where p.id = p_user for update;
    if exists (
      select 1 from public.perfis p join auth.users u on u.id = p.id
       where p.id = p_user
         and (p.nome, u.email::text, p.curso, p.ies) is distinct from
             (p_visto ->> 'nome', p_visto ->> 'email', p_visto ->> 'curso', p_visto ->> 'ies')) then
      raise exception 'Os dados desta pessoa mudaram. Confira de novo antes de aprovar.';
    end if;
  end if;
  update public.professores s
     set situacao = case when p_liberar then 'liberado' else 'recusado' end,
         decidido_em = now(),
         decidido_por = auth.uid()
    from auth.users u
   where s.user_id = p_user and u.id = p_user and u.email_confirmed_at is not null;
  if not found then
    raise exception 'Esse pedido não existe mais.';
  end if;
  if p_liberar then
    -- quem foi recusado pode ter entrado numa turma como estudante
    delete from public.alunos a where a.aluno_id = p_user;
    insert into public.convites (professor_id) values (p_user) on conflict do nothing;
  else
    -- o convite sai primeiro, para ninguém entrar no meio
    delete from public.convites c where c.professor_id = p_user;
    delete from public.alunos a where a.professor_id = p_user;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. Permissões: só para quem entrou, menos ver_convite
-- ---------------------------------------------------------------------
revoke all on function
  public.vincular(uuid, text), public.novo_vinculo(), public.travar_ies()
from public, anon, authenticated;
revoke all on function
  public.sou_administrador(), public.exigir_administrador(), public.exigir_professor(),
  public.meu_vinculo(), public.recomecar_cadastro(), public.entrar_na_turma(text), public.sair_da_turma(),
  public.meu_convite(), public.trocar_convite(), public.abrir_convite(boolean),
  public.meus_alunos(), public.remover_aluno(uuid),
  public.pedidos_de_professor(), public.decidir_professor(uuid, boolean, jsonb),
  public.ver_convite(text)
from public, anon;
grant execute on function
  public.sou_administrador(), public.exigir_administrador(), public.exigir_professor(),
  public.meu_vinculo(), public.recomecar_cadastro(), public.entrar_na_turma(text), public.sair_da_turma(),
  public.meu_convite(), public.trocar_convite(), public.abrir_convite(boolean),
  public.meus_alunos(), public.remover_aluno(uuid),
  public.pedidos_de_professor(), public.decidir_professor(uuid, boolean, jsonb),
  public.ver_convite(text)
to authenticated;
grant execute on function public.ver_convite(text) to anon;

commit;

select 'tabelas fechadas para o site' as item,
       case when not exists (
              select 1 from unnest(array['administradores', 'professores', 'convites', 'alunos']) t,
                            unnest(array['anon', 'authenticated']) r,
                            unnest(array['select', 'insert', 'update', 'delete']) o
               where has_table_privilege(r, 'public.' || t, o))
            then 'OK' else 'FALTA' end as resultado
union all
select 'só professor aprovado tem link',
       case when not exists (
              select 1 from public.professores p full join public.convites c on c.professor_id = p.user_id
               where (p.situacao = 'liberado') is distinct from (c.professor_id is not null))
            then 'OK' else 'FALTA' end;
