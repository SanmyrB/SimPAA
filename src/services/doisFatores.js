import { supabase } from "./supabase";
import { limparCodigo } from "../utils/doisFatores";
import { erroCom } from "../utils/erros";

// Verificação em duas etapas com app autenticador (TOTP do Supabase)

function exigirCodigo(texto) {
  const codigo = limparCodigo(texto);
  if (!codigo) throw erroCom("codigo_invalido");
  return codigo;
}

async function apps() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  const totp = (data.all ?? []).filter((f) => f.factor_type === "totp");
  return {
    confirmados: totp.filter((f) => f.status === "verified"),
    pendentes: totp.filter((f) => f.status !== "verified"),
  };
}

// Entra de novo com a senha. Quem só tem a sessão aberta, num computador em
// que a pessoa esqueceu de sair, não passa daqui.
export async function conferirSenha(email, senha) {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: senha,
  });
  if (!error) return;
  if (error.code === "invalid_credentials") throw erroCom("senha_atual_errada");
  throw error;
}

// Confere o código e passa a sessão para aal2
export async function verificarCodigo(texto) {
  const code = exigirCodigo(texto);
  const { confirmados } = await apps();
  let ultimoErro = erroCom("mfa_factor_not_found");
  for (const f of confirmados) {
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId: f.id,
      code,
    });
    if (!error) return;
    ultimoErro = error;
  }
  throw ultimoErro;
}

// Ativação, passo 1: confere a senha e devolve o QR code
export async function iniciarAtivacao(email, senha) {
  await conferirSenha(email, senha);
  const { pendentes } = await apps();
  for (const f of pendentes) await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `SimPAA ${new Date().toISOString().slice(0, 16)}`,
    issuer: "SimPAA",
  });
  if (error) throw error;
  return { id: data.id, qrCode: data.totp.qr_code, chave: data.totp.secret };
}

// Ativação, passo 2: o primeiro código confirma o app
export async function confirmarAtivacao(factorId, texto) {
  const code = exigirCodigo(texto);
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) throw error;
}

export function desativar(email, senha, texto) {
  exigirCodigo(texto);
  return comConfirmacao(async () => {
    await conferirSenha(email, senha);
    await verificarCodigo(texto);
    const { confirmados } = await apps();
    for (const f of confirmados) {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
      if (error) throw error;
    }
    // A sessão guardada ainda listava o app autenticador
    await supabase.auth.refreshSession();
  });
}

// Trocar a senha, apagar a conta e desativar entram de novo com a senha, e
// esse login nasce sem o código. Enquanto isso, a tela do código não toma o
// lugar de Minha conta.
let confirmando = false;
const ouvintes = new Set();
const mudar = (valor) => {
  confirmando = valor;
  ouvintes.forEach((f) => f());
};
export const estaConfirmando = () => confirmando;
export function assinarConfirmacao(ouvinte) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}
export async function comConfirmacao(acao) {
  mudar(true);
  try {
    return await acao();
  } finally {
    mudar(false);
  }
}
