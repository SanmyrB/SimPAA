import { REGRA_DA_SENHA } from "./senha";

export function erroCom(codigo) {
  const e = new Error(codigo);
  e.code = codigo;
  return e;
}

// Um e-mail por minuto para cada conta, ou o limite de e-mails do projeto
export const LIMITE_DE_EMAIL = "over_email_send_rate_limit";

const MENSAGENS = {
  invalid_credentials: "E-mail ou senha incorretos.",
  // O servidor só responde isto depois de conferir a senha
  email_not_confirmed: "Confirme o seu e-mail com o código que enviamos.",
  otp_expired: "Código errado ou vencido. Confira os números ou peça outro código.",
  codigo_do_email_invalido: "Digite só os números do código que chegou no seu e-mail.",
  senha_atual_errada: "A senha está errada.",
  same_password: "A senha nova precisa ser diferente da atual.",
  weak_password: `Senha fraca ou já vazada na internet. Use ${REGRA_DA_SENHA}.`,
  email_address_invalid: "Esse e-mail não é válido.",
  codigo_invalido: "Digite os 6 números do app autenticador.",
  mfa_verification_failed:
    "Código errado ou vencido. Espere o próximo código do app e tente de novo.",
  mfa_challenge_expired:
    "Código errado ou vencido. Espere o próximo código do app e tente de novo.",
  mfa_totp_enroll_not_enabled:
    "A verificação em duas etapas está desligada no servidor.",
  insufficient_aal: "Saia e entre de novo com o código antes de fazer isso.",
  PGRST202: "O banco ainda não tem esta função. Rode os scripts da pasta supabase.",
};

// O registro de erros (services/registroDeErros.js) quer saber dos que nenhuma
// regra abaixo reconhece
let avisarInesperado = () => {};
export const quandoErroInesperado = (avisar) => {
  avisarInesperado = avisar;
};

// Mensagem em português para os erros do login e do banco
export function mensagemDoErro(erro) {
  const codigo = String(erro?.code ?? "");
  if (erro?.status === 429 || codigo.startsWith("over_"))
    return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
  if (codigo.startsWith("current_password")) return MENSAGENS.senha_atual_errada;
  // Regras das funções do banco já vêm em português
  if (codigo === "P0001" || (codigo === "42501" && erro.hint)) return erro.message;
  if (MENSAGENS[codigo]) return MENSAGENS[codigo];
  avisarInesperado(erro);
  return "Não foi possível concluir. Confira a internet e tente de novo.";
}
