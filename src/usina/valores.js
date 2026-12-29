// Os valores que saem dos cálculos, com o nome e o formato de mostrar.

// Estas listas saem do cálculo em t/h, com o nome antigo em kg/h
const EM_TON =
  /^(Lista Consumo por Efeito|Lista Vapor Entrada por Efeito|Lista de Vapores Gerados|Vazão de Caldo em Cada Efeito|Lista de Sangrias em cada efeito) \(kg\/h\)$/;
const nomeDe = (chave) =>
  EM_TON.test(chave) ? chave.replace("kg/h", "t/h") : chave.replaceAll("_", " ");

// Parte dos cálculos devolve número como texto ("0.0658")
const ler = (v) => (typeof v === "string" && v.trim() && Number.isFinite(Number(v)) ? Number(v) : v);

/** Tudo que um equipamento calculou: [[nome, valor ou lista], ...] */
export const listarValores = (valores = {}) =>
  Object.entries(valores)
    .filter(([, v]) => v != null && v !== "" && (typeof v !== "object" || Array.isArray(v)))
    .map(([chave, v]) => [nomeDe(chave), Array.isArray(v) ? v.map(ler) : ler(v)]);
