import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
// Só a chave PUBLICÁVEL (sb_publishable_...): tudo que começa com VITE_ vai
// para o navegador. A secreta passaria por cima de todas as regras do banco.
const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const configurado = Boolean(url && chave) && !chave.startsWith("sb_secret_");

// PKCE: o link do e-mail só vira sessão no navegador que fez o pedido. Assim,
// um link mandado por outra pessoa não abre a conta dela aqui.
export const supabase = configurado
  ? createClient(url, chave, { auth: { flowType: "pkce" } })
  : null;

// Um segundo cliente, que esquece a sessão ao terminar: serve para conferir o
// código do cadastro sem abrir a conta na tela antes da hora.
export const clientePassageiro = () =>
  createClient(url, chave, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: "simpaa-confirmacao",
    },
  });

// O link de "Esqueceu a senha?" vira sessão antes de a tela começar a ouvir os
// eventos: este ouvinte é registrado na hora, para o aviso não se perder.
export let veioDoLinkDeSenha = false;
supabase?.auth.onAuthStateChange((evento) => {
  if (evento === "PASSWORD_RECOVERY") veioDoLinkDeSenha = true;
});
