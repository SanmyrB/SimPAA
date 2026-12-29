import { supabase } from "./supabase";
import { quandoErroInesperado } from "../utils/erros";
import { montarRegistro } from "../utils/registroDeErros";

// Avisa o banco quando algo quebra (supabase/07-registro-de-erros.sql). Nunca
// atrapalha a tela: se não der para avisar, segue sem avisar.
const enviados = new Map(); // mensagem e página -> promessa com o número
let ultimo = null;

/** Número do último erro registrado nesta aba, para "Problema ou sugestão". */
export const ultimoErro = () => ultimo;

async function enviar(r) {
  try {
    const { data: sessao } = await supabase.auth.getSession();
    if (!sessao.session) return null; // só quem entrou
    const { data, error } = await supabase.rpc("registrar_erro", {
      p_mensagem: r.mensagem,
      p_pilha: r.pilha,
      p_pagina: r.pagina,
      p_navegador: r.navegador,
      p_versao: r.versao,
    });
    if (error || !data) return null;
    ultimo = data;
    return data;
  } catch {
    return null;
  }
}

/** Devolve uma promessa com o número do erro, ou null. */
export async function registrarErro(erro, componentes) {
  const registro = montarRegistro(erro, {
    pagina: location.pathname,
    agente: navigator.userAgent,
    site: location.origin,
    componentes,
  });
  if (!registro || !supabase || import.meta.env.DEV) return null;
  // O mesmo erro na mesma página vai uma vez por visita
  const chave = registro.mensagem + registro.pagina;
  if (!enviados.has(chave)) enviados.set(chave, enviar(registro));
  return enviados.get(chave);
}

/** Ligado uma vez, em main.jsx: o que quebra fora do desenho das telas. */
export function ligarRegistroDeErros() {
  addEventListener("error", (e) => registrarErro(e.error ?? e.message));
  addEventListener("unhandledrejection", (e) => registrarErro(e.reason));
  quandoErroInesperado(registrarErro);
}
