// O link da turma leva o código depois do "#", que o navegador não envia ao
// servidor: ele não fica em registro de acesso.
export const linkDoConvite = (codigo) =>
  `${window.location.origin}/convite#${codigo}`;

// Aceita o link inteiro ou só o código; vazio se não for nenhum dos dois
export const codigoDoLink = (texto) =>
  String(texto ?? "").trim().match(/(?:^|#)([0-9a-f]{32})$/)?.[1] ?? "";
