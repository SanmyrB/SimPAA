-- =====================================================================
-- 01. BASE DE SEGURANÇA E VERIFICAÇÃO EM DUAS ETAPAS
-- Rode no SQL Editor do Supabase. Pode rodar de novo sem estragar.
--
-- 1. Tudo o que for criado daqui para a frente nasce fechado para o site.
-- 2. A verificação em duas etapas é opcional, mas quem ativou não lê nem
--    grava nada antes de digitar o código. A tela sozinha não basta: quem
--    tivesse só a senha poderia chamar o Supabase direto.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Objetos novos nascem fechados. Cada script abre só o necessário.
-- ---------------------------------------------------------------------
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

-- ---------------------------------------------------------------------
-- 2. A sessão cumpre a regra?
--    Sim se já passou pelo código (aal2) ou se a pessoa não tem app
--    autenticador confirmado.
-- ---------------------------------------------------------------------
create or replace function public.dois_fatores_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f
                      where f.user_id = auth.uid() and f.status = 'verified');
$$;

create or replace function public.exigir_dois_fatores()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta de novo.' using errcode = '42501';
  end if;
  if not public.dois_fatores_ok() then
    raise exception 'Confirme o código do app autenticador.'
      using errcode = '42501', hint = 'dois_fatores';
  end if;
end;
$$;

revoke all on function public.dois_fatores_ok(), public.exigir_dois_fatores()
  from public, anon;
grant execute on function public.dois_fatores_ok(), public.exigir_dois_fatores()
  to authenticated;

-- ---------------------------------------------------------------------
-- 3. Fecha uma tabela: liga o RLS, tira todas as permissões do site e põe a
--    regra RESTRITIVA "dois fatores", que vale JUNTO com as outras regras.
--    Os próximos scripts usam esta função. O site não consegue chamá-la.
-- ---------------------------------------------------------------------
create or replace function public.fechar_tabela(p_tabela text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  execute format('alter table public.%I enable row level security', p_tabela);
  execute format('revoke all on public.%I from public, anon, authenticated', p_tabela);
  execute format('drop policy if exists "dois fatores" on public.%I', p_tabela);
  execute format(
    'create policy "dois fatores" on public.%I as restrictive for all to authenticated '
    'using ((select public.dois_fatores_ok())) '
    'with check ((select public.dois_fatores_ok()))', p_tabela);
end;
$$;
revoke all on function public.fechar_tabela(text) from public, anon, authenticated;

-- O Supabase cria esta função quando o projeto nasce com "automatic RLS". Ela
-- liga o RLS em cada tabela nova, e continua ligando depois de fechada.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;

commit;

select 'funções das duas etapas criadas' as item,
       case when to_regprocedure('public.dois_fatores_ok()') is not null
             and to_regprocedure('public.exigir_dois_fatores()') is not null
             and not has_function_privilege('anon', 'public.dois_fatores_ok()', 'execute')
            then 'OK' else 'FALTA' end as resultado;
