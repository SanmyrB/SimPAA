-- =====================================================================
-- 08. LIGAR E DESLIGAR AS DUAS ETAPAS PEDE A SENHA
-- Rode depois do 07. Pode rodar de novo sem estragar. Depois, rode o 06.
--
-- O site já pede a senha, mas só na tela. Quem achasse uma conta aberta num
-- computador compartilhado poderia falar direto com o login do Supabase e
-- ligar as duas etapas no próprio celular. Agora o banco confere: a pessoa
-- precisa ter entrado com a senha nos últimos 2 minutos, o que o site faz.
--
-- Não vale para o SQL Editor. Celular perdido: veja o LEIA-ME.
-- =====================================================================
begin;

-- Se o projeto não deixar ler as sessões, para aqui e nada muda
do $$
begin
  perform 1 from auth.mfa_amr_claims c join auth.sessions s on s.id = c.session_id limit 1;
end;
$$;

create or replace function public.conferir_fator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
begin
  if session_user <> 'supabase_auth_admin'
     -- ativação que não chegou ao fim
     or (tg_op = 'DELETE' and old.status::text <> 'verified')
     -- a conta inteira está sendo apagada
     or not exists (select 1 from auth.users u where u.id = v_user)
     or exists (select 1 from auth.mfa_amr_claims c
                  join auth.sessions s on s.id = c.session_id
                 where s.user_id = v_user and c.authentication_method = 'password'
                   and c.updated_at > now() - interval '2 minutes') then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  raise exception 'Confirme a senha antes de mudar a verificação em duas etapas.';
end;
$$;
revoke all on function public.conferir_fator() from public, anon, authenticated;

drop trigger if exists simpaa_conferir_fator on auth.mfa_factors;
create trigger simpaa_conferir_fator
  before insert or delete on auth.mfa_factors
  for each row execute function public.conferir_fator();

commit;

select 'ligar e desligar as duas etapas pede a senha' as item,
       case when exists (select 1 from pg_trigger
                          where tgrelid = 'auth.mfa_factors'::regclass and tgenabled <> 'D'
                            and tgname = 'simpaa_conferir_fator')
            then 'OK' else 'FALTA' end as resultado;
