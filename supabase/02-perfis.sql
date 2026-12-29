-- =====================================================================
-- 02. PERFIL DE CADA PESSOA
-- Rode depois do 01. Pode rodar de novo sem estragar.
--
-- E-mail e senha ficam no login do Supabase (auth.users), que o site não lê.
-- Aqui ficam nome, instituição (IES), curso e semestre. Cada pessoa vê e muda
-- só o próprio perfil. Quem é professor ou está numa turma fica no script 03.
-- =====================================================================
begin;

create table if not exists public.perfis (
  id        uuid primary key references auth.users (id) on delete cascade,
  nome      text not null check (char_length(btrim(nome)) between 1 and 80),
  criado_em timestamptz not null default now()
);
-- À parte, para entrarem também num banco com a primeira versão deste script
alter table public.perfis
  add column if not exists ies      text check (char_length(btrim(ies)) between 1 and 80),
  add column if not exists curso    text check (char_length(btrim(curso)) between 1 and 80),
  add column if not exists semestre smallint check (semestre between 1 and 12);

select public.fechar_tabela('perfis');
grant select on public.perfis to authenticated;
grant update (nome, ies, curso, semestre) on public.perfis to authenticated;

drop policy if exists "ver o próprio perfil" on public.perfis;
create policy "ver o próprio perfil" on public.perfis
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "mudar o próprio perfil" on public.perfis;
create policy "mudar o próprio perfil" on public.perfis
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- O cadastro vem do navegador: corta em 80 letras, e vazio vira nulo
create or replace function public.texto_curto(p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$ select nullif(btrim(left(btrim(p_texto), 80)), ''); $$;

-- Conta nova ganha o perfil sozinha, com os dados do cadastro
create or replace function public.novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.perfis (id, nome, ies, curso, semestre)
  values (new.id,
    coalesce(public.texto_curto(v ->> 'nome'),
             public.texto_curto(split_part(new.email, '@', 1)), 'Sem nome'),
    public.texto_curto(v ->> 'ies'),
    public.texto_curto(v ->> 'curso'),
    case when (v ->> 'semestre') ~ '^([1-9]|1[0-2])$' then (v ->> 'semestre')::smallint end)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.novo_usuario(), public.texto_curto(text)
  from public, anon, authenticated;

drop trigger if exists simpaa_novo_usuario on auth.users;
create trigger simpaa_novo_usuario
  after insert on auth.users
  for each row execute function public.novo_usuario();

-- Quem já tinha conta antes deste script
insert into public.perfis (id, nome)
select u.id, coalesce(public.texto_curto(u.raw_user_meta_data ->> 'nome'),
                      public.texto_curto(split_part(u.email, '@', 1)), 'Sem nome')
  from auth.users u
on conflict (id) do nothing;

commit;

select 'toda conta tem perfil' as item,
       case when not exists (select 1 from auth.users u
                              where not exists (select 1 from public.perfis p where p.id = u.id))
            then 'OK' else 'FALTA' end as resultado
union all
select 'só nome, IES, curso e semestre podem ser mudados',
       case when has_column_privilege('authenticated', 'public.perfis', 'nome', 'update')
             and not has_column_privilege('authenticated', 'public.perfis', 'id', 'update')
             and not has_column_privilege('authenticated', 'public.perfis', 'criado_em', 'update')
             and not has_table_privilege('authenticated', 'public.perfis', 'insert')
             and not has_table_privilege('authenticated', 'public.perfis', 'delete')
             and not has_table_privilege('anon', 'public.perfis', 'select')
            then 'OK' else 'FALTA' end;
