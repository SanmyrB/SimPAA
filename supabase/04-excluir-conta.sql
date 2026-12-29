-- =====================================================================
-- 04. APAGAR A PRÓPRIA CONTA (LGPD, art. 18, VI)
-- Rode depois do 03. Pode rodar de novo sem estragar.
--
-- Só vale nos 2 minutos depois de a pessoa digitar a senha: o site entra de
-- novo com ela e chama esta função. Quem tiver só uma sessão aberta não
-- apaga a conta de ninguém, e a senha nunca passa pelo banco.
-- Perfil, pedido de professor, link e vínculo com a turma são apagados junto.
-- Se for um professor, os alunos dele ficam com conta própria.
-- =====================================================================
begin;

create or replace function public.apagar_minha_conta()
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
     where a ->> 'method' = 'password'
       and case when (a ->> 'timestamp') ~ '^\d+$'
                then to_timestamp((a ->> 'timestamp')::bigint) > now() - interval '2 minutes'
                else false end
  ) then
    raise exception 'Por segurança, confirme a sua senha de novo.';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.apagar_minha_conta() from public, anon;
grant execute on function public.apagar_minha_conta() to authenticated;

commit;

select 'nenhuma tabela trava o apagar da conta' as item,
       case when not exists (
              select 1 from pg_constraint c join pg_class t on t.oid = c.conrelid
               where c.contype = 'f' and c.confrelid = 'auth.users'::regclass
                 and c.confdeltype in ('a', 'r')
                 and t.relnamespace = 'public'::regnamespace)
            then 'OK' else 'FALTA' end as resultado;
