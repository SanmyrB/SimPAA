// O que o Planejamento de Safra pede e mostra.
import { conferir, GRUPOS } from "./formulario.js";

/** Parâmetros sorteados a cada dia: [campo, nome, unidade] */
export const FAIXAS = [
  ["umidadeBagaco", "Umidade do bagaço", "%"],
  ["fibraCana", "Fibra da cana", "%"],
  ["disponibilidadeGeral", "Disponibilidade geral", "%"],
  ["brixCaldoPrimario", "Brix do caldo primário", "°"],
  ["polCaldoPrimario", "Pol do caldo primário", "°"],
  ["brixLodo", "Brix do lodo", "°"],
  ["polFiltrado", "Pol do filtrado", "°"],
  ["brixMelFinal", "Brix do mel final", "°"],
  ["purezMelFinal", "Pureza do mel final", "%"],
  ["vazBagCal1", "Bagaço da caldeira 3", "t/h"],
  ["vazBagCal2", "Bagaço da caldeira 4", "t/h"],
];

/** Como o sorteio segue a safra */
export const PERIODOS = [
  [
    "Início, dias 1 a 30",
    "Umidade do bagaço e fibra: da média ao máximo.",
    "Brix e pol do caldo e disponibilidade: do mínimo à média.",
    "Demais: do mínimo ao máximo.",
  ],
  ["Meio, dias 31 a 165", "Todos os parâmetros: do mínimo ao máximo."],
  [
    "Fim, dias 166 a 210",
    "Umidade do bagaço e fibra: do mínimo à média.",
    "Demais: da média ao máximo.",
  ],
];

export const GRUPO_DA_META = {
  id: "meta",
  nome: "Meta de moagem",
  colunas: 2,
  metade: true,
  dica: "O mesmo número de sorteio repete a mesma safra, em qualquer computador.",
  campos: [
    ["meta", "Cana na safra", "t"],
    ["sorteio", "Número do sorteio", ""],
  ],
};

// Nos dados da safra, as caldeiras 3 e 4 são a 1 e a 2
const caldeira = (n) => ({
  id: `cald${n + 2}`,
  nome: `Caldeira ${n + 2}`,
  colunas: 2,
  metade: true,
  campos: [
    [`pressaoVaporCal${n}`, "Pressão do vapor", "bar"],
    [`tempSupCal${n}`, "Vapor superaquecido", "°C"],
    [`tempGasesCal${n}`, "Gases da chaminé", "°C"],
    [`excessoArCal${n}`, "Excesso de ar", "%"],
  ],
});

const daUsina = (id) => GRUPOS.find((grupo) => grupo.id === id);

/** Parâmetros que não mudam na safra. O primeiro divide a linha com a meta. */
export const GRUPOS_DA_SAFRA = [
  {
    id: "processo",
    nome: "Moenda e caldo",
    dica: "Na usina, mais embebição extrai mais açúcar. Aqui ela só dilui o caldo: ao mudar uma, mude também a extração.",
    colunas: 3,
    metade: true,
    campos: [
      ["extracaoMoenda", "Extração da moenda", "%"],
      ["embebicaoFibra", "Água de embebição", "% fibra"],
      ["temperaturaCaldo", "Temperatura do caldo", "°C"],
    ],
  },
  daUsina("aquecimento"),
  {
    id: "evaporadores",
    nome: "Evaporadores",
    colunas: 2,
    vapores: "seqEvap",
    campos: [
      ["pressaoVapor", "Pressão do vapor de escape", "kgf/cm²"],
      ["brixXarope", "Brix do xarope", "°"],
    ],
  },
  daUsina("destilacao"),
  {
    id: "combustivel",
    nome: "Água e bagaço das caldeiras",
    colunas: 2,
    metade: true,
    campos: [
      ["tempAguaAlim", "Água de alimentação", "°C"],
      ["cinzaBagaco", "Cinza do bagaço", "%"],
    ],
  },
  caldeira(1),
  caldeira(2),
];

/** Colunas da tabela e da exportação: [campo, nome, unidade] */
export const TOTAIS = [
  ["toneladaCana", "Cana", "t"],
  ["sacas", "Açúcar", "sacas"],
  ["alcool", "Etanol", "m³"],
  ["vaporGerado", "Vapor gerado", "t"],
  ["vaporVE", "Vapor VE", "t"],
];

const recusar = (campo, mensagem) => {
  throw Object.assign(new Error(mensagem), { campo });
};

/** Para no primeiro campo vazio ou fora do limite. O erro leva o nome dele em `campo`. */
export function conferirSafra({ fixos, faixas, ...dados }) {
  conferir(dados, [GRUPO_DA_META]);
  if (!(parseFloat(dados.meta) > 0)) recusar("meta", "Informe a cana da safra, em toneladas.");
  if (!Number.isInteger(Number(dados.sorteio)))
    recusar("sorteio", "O número do sorteio é inteiro: 1, 2, 3...");

  for (const [campo, nome, unidade] of FAIXAS) {
    conferir(faixas[campo], [
      { nome, campos: [["min", "Mínimo", unidade], ["max", "Máximo", unidade]] },
    ], campo);
    if (parseFloat(faixas[campo].min) > parseFloat(faixas[campo].max))
      recusar(`${campo}.min`, `Em ${nome.toLowerCase()}, o mínimo está maior que o máximo.`);
  }
  conferir(fixos, GRUPOS_DA_SAFRA);
}
