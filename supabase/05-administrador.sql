-- =====================================================================
-- 05. CADASTRAR O ADMINISTRADOR
-- 1. Crie a conta no site e confirme o e-mail com o código.
-- 2. No site, ative a verificação em duas etapas em Minha conta.
-- 3. Troque o e-mail abaixo pelo dessa conta e rode no SQL Editor.
--
-- Sem as duas etapas o script para: quem soubesse só a senha poderia ativá-las
-- no próprio celular e virar administrador. Confira no resultado se foi você
-- que ativou, pela data e hora.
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

  if not exists (select 1 from auth.mfa_factors f
                  where f.user_id = v_id and f.status = 'verified') then
    raise exception 'Ative antes a verificação em duas etapas desta conta, no site. Nada foi mudado.';
  end if;

  insert into public.administradores (user_id) values (v_id) on conflict do nothing;
end;
$$;

-- Quem é administrador agora
select u.email,
       case when exists (select 1 from auth.mfa_factors f
                          where f.user_id = u.id and f.status = 'verified')
            then 'OK' else 'FALTA ativar a verificação em duas etapas no site' end as resultado,
       (select to_char(max(f.created_at) at time zone 'America/Campo_Grande', 'DD/MM/YYYY HH24:MI')
          from auth.mfa_factors f
         where f.user_id = u.id and f.status = 'verified') as duas_etapas_ativadas_em
  from public.administradores a join auth.users u on u.id = a.user_id;

-- Para tirar um administrador:
-- delete from public.administradores
--  where user_id = (select id from auth.users where lower(email) = lower('EMAIL'));
