// Um Postgres em memória com o mínimo do login do Supabase, para testar os
// scripts desta pasta sem tocar no projeto real.
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

export const SCRIPTS = [
  "01-dois-fatores.sql",
  "02-perfis.sql",
  "03-acessos.sql",
  "04-excluir-conta.sql",
  "07-registro-de-erros.sql",
  "08-senha-nas-duas-etapas.sql",
];
export const ler = (nome) =>
  readFileSync(new URL(`../${nome}`, import.meta.url), "utf8");

// antes: o que já existia no banco quando os scripts rodaram
export async function criarBanco(antes = "") {
  const db = new PGlite();
  // O Supabase abre tudo para anon e authenticated por padrão: os scripts
  // precisam funcionar mesmo assim
  await db.exec(`
    create role anon; create role authenticated; create role supabase_auth_admin login;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(),
      email text unique, raw_user_meta_data jsonb default '{}', email_confirmed_at timestamptz);
    create table auth.mfa_factors (id uuid primary key default gen_random_uuid(),
      user_id uuid references auth.users on delete cascade, status text,
      created_at timestamptz default now());
    create table auth.sessions (id uuid primary key default gen_random_uuid(),
      user_id uuid references auth.users on delete cascade);
    create table auth.mfa_amr_claims (session_id uuid references auth.sessions on delete cascade,
      authentication_method text, updated_at timestamptz default now());
    create function auth.jwt() returns jsonb language sql stable as
      $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as
      $$ select (auth.jwt() ->> 'sub')::uuid $$;
    grant usage on schema public, auth to anon, authenticated, supabase_auth_admin;
    grant all on all tables in schema auth to supabase_auth_admin;
    grant execute on all functions in schema auth to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on sequences to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  await db.exec(antes);
  for (const s of SCRIPTS) await db.exec(ler(s));
  return db;
}

// Roda uma consulta como o servidor de login do Supabase
export async function comoLogin(db, sql, valores = []) {
  await db.exec("set session authorization supabase_auth_admin");
  try {
    return (await db.query(sql, valores)).rows;
  } finally {
    await db.exec("set session authorization postgres");
  }
}

// Roda uma consulta como o site rodaria: com o papel e o token da pessoa
export async function como(db, token, sql, valores = []) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [
      token ? JSON.stringify(token) : "",
    ]);
    await tx.exec(`set local role ${token ? "authenticated" : "anon"}`);
    return (await tx.query(sql, valores)).rows;
  });
}
