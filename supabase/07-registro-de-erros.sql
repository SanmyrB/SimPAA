-- =====================================================================
-- 07. REGISTRO DE ERROS DO SITE
-- Rode depois do 04. Pode rodar de novo sem estragar. Depois, rode o 06.
--
-- Quando uma tela quebra, o navegador manda um resumo técnico para cá, e o
-- administrador fica sabendo antes de alguém reclamar. Para ver:
--   select id, vezes, ultimo_em, pagina, mensagem, versao
--     from public.erros_do_site order by ultimo_em desc limit 50;
--
-- Guarda: a mensagem do erro sem e-mail nem código, a parte do programa, a
-- página, o navegador, a versão do site e de quem era a sessão. Não guarda
-- nada do que a pessoa digitou no simulador.
--
-- O site não lê nem grava a tabela: só chama registrar_erro. O mesmo erro em
-- 24 horas soma em "vezes". Limite por hora: 20 por pessoa e 300 no total.
-- Cada linha sai 90 dias depois da última vez, ou junto com a conta.
-- =====================================================================
begin;

create table if not exists public.erros_do_site (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  mensagem    text not null check (char_length(mensagem) between 1 and 500),
  pilha       text check (char_length(pilha) <= 4000),
  pagina      text check (char_length(pagina) <= 200),
  navegador   text check (char_length(navegador) <= 100),
  versao      text check (char_length(versao) <= 40),
  vezes       integer not null default 1,
  primeiro_em timestamptz not null default now(),
  ultimo_em   timestamptz not null default now()
);
create index if not exists erros_do_site_ultimo_idx on public.erros_do_site (ultimo_em);
create index if not exists erros_do_site_pessoa_idx on public.erros_do_site (user_id, primeiro_em);

select public.fechar_tabela('erros_do_site');
revoke all on sequence public.erros_do_site_id_seq from public, anon, authenticated;

-- Devolve o número do erro, ou nada quando passa do limite. Não pede o código
-- das duas etapas: um erro na própria tela do código também precisa chegar.
create or replace function public.registrar_erro(
  p_mensagem text, p_pilha text, p_pagina text, p_navegador text, p_versao text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eu       uuid := auth.uid();
  v_mensagem text := left(coalesce(nullif(btrim(p_mensagem), ''), 'Erro sem mensagem'), 500);
  v_pagina   text := left(p_pagina, 200);
  v_versao   text := left(p_versao, 40);
  v_id       bigint;
begin
  if v_eu is null then
    return null;
  end if;
  delete from public.erros_do_site where ultimo_em < now() - interval '90 days';

  update public.erros_do_site e
     set vezes = e.vezes + 1, ultimo_em = now()
   where e.id = (select x.id from public.erros_do_site x
                  where x.user_id = v_eu and x.mensagem = v_mensagem
                    and x.pagina is not distinct from v_pagina
                    and x.versao is not distinct from v_versao
                    and x.ultimo_em > now() - interval '24 hours'
                  order by x.ultimo_em desc limit 1)
  returning e.id into v_id;
  if v_id is not null then
    return v_id;
  end if;

  if (select count(*) from public.erros_do_site x
       where x.user_id = v_eu and x.primeiro_em > now() - interval '1 hour') >= 20
     or (select count(*) from public.erros_do_site x
          where x.primeiro_em > now() - interval '1 hour') >= 300 then
    return null;
  end if;

  insert into public.erros_do_site (user_id, mensagem, pilha, pagina, navegador, versao)
  values (v_eu, v_mensagem, left(p_pilha, 4000), v_pagina, left(p_navegador, 100), v_versao)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.registrar_erro(text, text, text, text, text) from public, anon;
grant execute on function public.registrar_erro(text, text, text, text, text) to authenticated;

commit;

select 'erros: fechados para o site' as item,
       case when not exists (
              select 1 from unnest(array['anon', 'authenticated']) r,
                            unnest(array['select', 'insert', 'update', 'delete']) o
               where has_table_privilege(r, 'public.erros_do_site', o))
            then 'OK' else 'FALTA' end as resultado
union all
select 'quem entrou consegue avisar de um erro',
       case when has_function_privilege('authenticated',
              'public.registrar_erro(text, text, text, text, text)', 'execute')
             and not has_function_privilege('anon',
              'public.registrar_erro(text, text, text, text, text)', 'execute')
            then 'OK' else 'FALTA' end;
