// Regras da verificação em duas etapas. A sessão aberta só com a senha é
// "aal1"; depois do código, "aal2".
export const temDoisFatores = (usuario) =>
  (usuario?.factors ?? []).some(
    (f) => f.factor_type === "totp" && f.status === "verified",
  );

export function nivelDaSessao(sessao) {
  try {
    const parte = sessao.access_token.split(".")[1];
    const json = atob(parte.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json).aal === "aal2" ? "aal2" : "aal1";
  } catch {
    return "aal1";
  }
}

export const precisaDoCodigo = (sessao) =>
  !!sessao && temDoisFatores(sessao.user) && nivelDaSessao(sessao) !== "aal2";

// "123 456" vira "123456"; null se não tiver 6 números
export function limparCodigo(texto) {
  const digitos = String(texto ?? "").replace(/\s/g, "");
  return /^\d{6}$/.test(digitos) ? digitos : null;
}
