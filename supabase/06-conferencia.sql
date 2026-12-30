-- =====================================================================
-- 06. CONFERÊNCIA DE SEGURANÇA
-- Só lê, não muda nada. Rode depois dos outros e sempre que criar uma tabela
-- ou função. Todas as linhas devem sair "OK".
-- =====================================================================
with tabelas as (
  select c.oid, c.relname, c.relrowsecurity
    from pg_class c
   where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
), funcoes as (
  select p.oid, p.prosecdef, p.proconfig
    from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     -- fora as que vêm de extensões
     and not exists (select 1 from pg_depend d
                      where d.classid = 'pg_proc'::regclass
                        and d.objid = p.oid and d.deptype = 'e')
)
select format('tabela %s: RLS ligado', t.relname) as item,
       case when t.relrowsecurity then 'OK' else 'ERRO' end as resultado
  from tabelas t
union all
select format('tabela %s: pede o código de quem ativou as duas etapas', t.relname),
       case when exists (select 1 from pg_policy p
                          where p.polrelid = t.oid and p.polname = 'dois fatores'
                            and not p.polpermissive)
            then 'OK' else 'ERRO' end
  from tabelas t
union all
select format('tabela %s: fechada para quem não entrou', t.relname),
       case when has_table_privilege('anon', t.oid, 'select, insert, update, delete, truncate')
              or has_any_column_privilege('anon', t.oid, 'select, insert, update')
            then 'ERRO' else 'OK' end
  from tabelas t
union all
select format('função %s: fechada para quem não entrou', f.oid::regprocedure),
       case when has_function_privilege('anon', f.oid, 'execute') then 'ERRO' else 'OK' end
  from funcoes f
 -- a tela do link do professor precisa dela antes do cadastro
 where f.oid <> 'public.ver_convite(text)'::regprocedure
union all
select format('função %s: search_path fixo', f.oid::regprocedure),
       case when exists (select 1 from unnest(f.proconfig) x where x like 'search_path=%')
            then 'OK' else 'ERRO' end
  from funcoes f where f.prosecdef
union all
select 'conta nova ganha perfil e vínculo (gatilhos ligados)',
       case when 2 = (select count(*) from pg_trigger
                       where tgrelid = 'auth.users'::regclass and tgenabled <> 'D'
                         and tgname in ('simpaa_novo_usuario', 'simpaa_novo_vinculo'))
            then 'OK' else 'ERRO' end
union all
select 'duas etapas: ligar e desligar pedem a senha (script 08)',
       case when exists (select 1 from pg_trigger
                          where tgrelid = 'auth.mfa_factors'::regclass and tgenabled <> 'D'
                            and tgname = 'simpaa_conferir_fator')
            then 'OK' else 'ERRO' end
union all
select 'há administrador com as duas etapas ativas',
       case when exists (select 1 from public.administradores a
                           join auth.mfa_factors f on f.user_id = a.user_id
                          where f.status = 'verified')
            then 'OK' else 'FALTA (script 05 e Minha conta no site)' end
order by resultado, item;
