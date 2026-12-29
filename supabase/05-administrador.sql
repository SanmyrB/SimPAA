-- =====================================================================
-- 05. CADASTRAR O ADMINISTRADOR
-- 1. Crie a conta no site e confirme o e-mail.
-- 2. Troque o e-mail abaixo pelo dessa conta e rode no SQL Editor.
-- 3. No site, ative a verificação em duas etapas em Minha conta.
--
-- Não envie ao GitHub este arquivo com o e-mail preenchido.
-- =====================================================================
do $$
declare
  v_email constant text := 'TROQUE-PELO-SEU-EMAIL';
  v_id uuid;
begin
  select u.id into v_id from auth.users u
   where lower(u.email) = lower(btrim(v_email)) and u.email_confirmed_at is not null;
  if v_id is null then
    raise exception 'Não há conta com e-mail confirmado para "%". Nada foi mudado.', v_email;
  end if;

  insert into public.administradores (user_id) values (v_id) on conflict do nothing;
end;
$$;

-- Quem é administrador agora
select u.email,
       case when exists (select 1 from auth.mfa_factors f
                          where f.user_id = u.id and f.status = 'verified')
            then 'OK' else 'FALTA ativar a verificação em duas etapas no site' end as resultado
  from public.administradores a join auth.users u on u.id = a.user_id;

-- Para tirar um administrador:
-- delete from public.administradores
--  where user_id = (select id from auth.users where lower(email) = lower('EMAIL'));
