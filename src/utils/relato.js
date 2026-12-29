// Mensagem de "Problema ou sugestão" (components/RelatarProblema.jsx). O site
// não envia nada sozinho: só monta o e-mail, e a pessoa confere e envia.
export const TIPOS_DE_RELATO = ["Problema", "Sugestão"];

export function montarRelato({ para, tipo, texto, tela, navegador, versao, erro, agora = new Date() }) {
  const assunto = `SimPAA: ${tipo.toLowerCase()}`;
  const corpo = [
    texto.trim(),
    "",
    "---",
    `Tela: ${tela}`,
    `Data: ${agora.toLocaleString("pt-BR")}`,
    `Navegador: ${navegador}`,
    `Versão do site: ${versao}`,
    ...(erro ? [`Último erro registrado: ${erro}`] : []),
  ].join("\r\n");
  const q = encodeURIComponent;
  return {
    copia: `Para: ${para}\r\nAssunto: ${assunto}\r\n\r\n${corpo}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${q(para)}&su=${q(assunto)}&body=${q(corpo)}`,
    programa: `mailto:${para}?subject=${q(assunto)}&body=${q(corpo)}`,
  };
}
