// Termos de Uso, Política de Privacidade (LGPD) e a janela "Quem faz".
// O aceite fica no login do Supabase (user_metadata): no cadastro, junto com a
// conta; para quem já tinha conta, na tela AceiteDosTermos.jsx.

// Ao mudar algo importante nos textos, troque a data: todo mundo aceita de novo.
export const VERSAO_DOS_TERMOS = "2026-12-29.2"; // a 2ª do dia

export const dataDaVersao = () => VERSAO_DOS_TERMOS.slice(0, 10).split("-").reverse().join("/");

export const AUTOR = "Sanmyr B. M. Albuquerque";

// Vem do .env, para o endereço não ficar no repositório, que é público
export const EMAIL_DE_CONTATO = import.meta.env.VITE_EMAIL_CONTATO ?? "";

// Ao lado do link do TCC, que traz os números antigos (conferido em telas.test.jsx)
export const DO_TCC_PARA_HOJE =
  "No cenário base, o TCC dá 15.084 sacas de açúcar e 672 m³ de etanol por dia. O sistema, depois das correções, dá 11.989 e 684,5. O repositório explica cada diferença.";

export const LINKS_DO_AUTOR = [
  ["LinkedIn", "https://www.linkedin.com/in/sanmyr-bezerra/"],
  ["Código do SimPAA", "https://github.com/SanmyrB/SimPAA"],
  ["Texto do TCC, na UFMS", "https://repositorio.ufms.br/items/67de6282-61a4-4a0e-830f-30c3128aaa00"],
];

export const precisaAceitar = (usuario) =>
  usuario.user_metadata?.termos_versao !== VERSAO_DOS_TERMOS;

/** O que vai para o user_metadata no aceite. */
export const dadosDoAceite = (agora = new Date()) => ({
  termos_versao: VERSAO_DOS_TERMOS,
  termos_aceitos_em: agora.toISOString(),
});
