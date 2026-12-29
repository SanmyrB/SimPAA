// O que vai para o registro de erros (supabase/07-registro-de-erros.sql). Só
// limpa e resume: quem envia é services/registroDeErros.js.

// Commit publicado (vite.config.js); "local" fora da Vercel
export const VERSAO_DO_SITE = import.meta.env.VITE_VERSAO ?? "local";

// Não são falha do site, ou ele já resolve sozinho
const RUIDO = [
  /ResizeObserver loop/i,
  /^Script error\.?$/i,
  /failed to fetch|networkerror|load failed/i, // sem internet
  /dynamically imported module|importing a module script|unable to preload css/i, // main.jsx recarrega
  /jwt expired|invalid jwt|refresh token|auth session missing/i, // sessão vencida
];
const EXTENSAO = /(chrome|moz|safari(-web)?)-extension:\/\//i;

export const limparTexto = (texto) =>
  String(texto ?? "")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[e-mail]")
    .replace(/\b[0-9a-f]{8}-?([0-9a-f]{4}-?){3}[0-9a-f]{12}\b/gi, "[código]")
    .replace(/\bey[\w-]{10,}\.[\w-]{10,}\.[\w-]{5,}/g, "[sessão]")
    .replace(/([?&#](?:code|token|access_token|refresh_token)=)[^&\s#)]+/gi, "$1[código]");

const NAVEGADORES = [
  [/Edg(?:A|iOS)?\/(\d+)/, "Edge"],
  [/OPR\/(\d+)/, "Opera"],
  [/SamsungBrowser\/(\d+)/, "Samsung Internet"],
  [/(?:Firefox|FxiOS)\/(\d+)/, "Firefox"],
  [/(?:Chrome|CriOS)\/(\d+)/, "Chrome"],
  [/Version\/(\d+).*Safari/, "Safari"],
];
const SISTEMAS = [
  [/Windows/, "Windows"],
  [/Android/, "Android"],
  [/iPhone|iPad/, "iOS"],
  [/Mac OS X/, "macOS"],
  [/Linux/, "Linux"],
];

/** "Mozilla/5.0 (Windows NT 10.0...) Chrome/131..." vira "Chrome 131 no Windows" */
export function descreverNavegador(agente = "") {
  const nav = NAVEGADORES.find(([r]) => r.test(agente));
  const so = SISTEMAS.find(([r]) => r.test(agente));
  const nome = nav ? `${nav[1]} ${agente.match(nav[0])[1]}` : "Navegador desconhecido";
  return so ? `${nome} no ${so[1]}` : nome;
}

/** Os dados de registrar_erro, ou null quando não vale registrar. */
export function montarRegistro(erro, { pagina, agente, site = "", componentes = "" }) {
  const texto = typeof erro === "string" ? erro : erro?.message || "Erro sem mensagem";
  const pilha = String(erro?.stack ?? "");
  if (erro?.name === "AbortError" || EXTENSAO.test(pilha)) return null;
  if (RUIDO.some((r) => r.test(texto))) return null;
  const codigo = erro?.code ? `[${erro.code}] ` : "";
  return {
    mensagem: limparTexto(codigo + texto).slice(0, 500),
    pilha: limparTexto((pilha + componentes).replaceAll(site || "\0", "")).slice(0, 4000) || null,
    pagina: limparTexto(pagina).slice(0, 200),
    navegador: descreverNavegador(agente),
    versao: VERSAO_DO_SITE,
  };
}
