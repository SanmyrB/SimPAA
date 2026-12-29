// Os dados de entrada da usina inteira. O formulário, a conferência, a
// sensibilidade e a exportação são montados a partir daqui.
//   campos:  [campo, nome, unidade]
//   colunas: quantos campos por linha
//   metade:  divide a linha com o grupo ao lado
//   vapores: começo do nome dos seis campos de vapor dos evaporadores
import { EVAPORADORES_NOMES } from "../calculos/simulacao.js";

export const VAPORES = ["VE", "V1", "V2", "V3", "V4", "Parado"];
export const FLUIDOS = [
  ["vinhaca", "Vinhaça"],
  ["condensado", "Condensado"],
];

const caldeira = (n) => ({
  id: `cald${n}`,
  nome: `Caldeira ${n}`,
  colunas: 2,
  metade: true,
  campos: [
    [`vazBagacoCald${n}`, "Bagaço queimado", "t/h"],
    [`excessoArCald${n}`, "Excesso de ar", "%"],
    [`retornoCondensadoCald${n}`, "Retorno de condensado", "%"],
    [`tempAguaAlimCald${n}`, "Água de alimentação", "°C"],
    [`pressaoVaporCald${n}`, "Pressão do vapor", "bar"],
    [`tempSupCald${n}`, "Vapor superaquecido", "°C"],
    [`tempGasesCald${n}`, "Gases da chaminé", "°C"],
    [`purgaCald${n}`, "Purga", "%"],
  ],
});

export const GRUPOS = [
  {
    id: "cana",
    nome: "Entrada de cana",
    dica: "Na usina, mais embebição extrai mais açúcar. Aqui ela só dilui o caldo: ao mudar uma, mude também a extração.",
    colunas: 3,
    campos: [
      ["toneladaCana", "Cana do dia", "t"],
      ["umidadeBagaço", "Umidade do bagaço", "%"],
      ["fibraCana", "Fibra da cana", "%"],
      ["extracaoMoenda", "Extração da moenda", "%"],
      ["embebicaoFibra", "Água de embebição", "% fibra"],
      ["cinzaBagaco", "Cinza do bagaço", "%"],
    ],
  },
  {
    id: "caldo",
    nome: "Caldo primário",
    colunas: 3,
    campos: [
      ["brixCaldoPrimario", "Brix", "°"],
      ["polCaldoPrimario", "Pol", "°"],
      ["temperaturaCaldoPrimario", "Temperatura", "°C"],
    ],
  },
  {
    id: "disponibilidade",
    nome: "Disponibilidade",
    colunas: 3,
    metade: true,
    campos: [
      ["disponibilidadeIndustrial", "Industrial", "%"],
      ["disponibilidadeAgricola", "Agrícola", "%"],
      ["disponibilidadeClimatica", "Climática", "%"],
    ],
  },
  {
    // Vale um dos dois campos, conforme modoEntradaFabrica
    id: "mix",
    nome: "Caldo para a fábrica de açúcar",
    colunas: 2,
    metade: true,
    campos: [
      ["mixFabrica", "Mix para o açúcar", "%"],
      ["vazaoCaldoPrimario", "Caldo misto para a fábrica", "m³/h"],
    ],
  },
  {
    id: "aquecimento",
    nome: "Aquecimento do caldo",
    colunas: 5,
    campos: [
      ["tempRegeneradores", "Saída dos regeneradores", "°C"],
      ["numRegeneradores", "Regeneradores em uso", ""],
      ["tempFluidoQuente", "Vinhaça ou condensado", "°C"],
      ["tempTrocador", "Saída dos trocadores", "°C"],
    ],
  },
  {
    id: "decantador",
    nome: "Decantador",
    colunas: 3,
    campos: [
      ["retenDecant", "Retenção", "%"],
      ["brixLodo", "Brix do lodo", "°"],
      ["polFiltrado", "Pol do filtrado", "°"],
    ],
  },
  {
    id: "evaporadores",
    nome: "Evaporadores",
    colunas: 3,
    vapores: "seqEvaporador",
    campos: [
      ["pressaoVapor", "Pressão do vapor de escape", "kgf/cm²"],
      ["polXarope", "Pol do xarope", "°"],
      ["brixXarope", "Brix do xarope", "°"],
    ],
  },
  {
    id: "cozedores",
    nome: "Cozedores",
    colunas: 2,
    metade: true,
    campos: [
      ["brixMelF", "Brix do mel final", "°"],
      ["purezMelF", "Pureza do mel final", "%"],
    ],
  },
  {
    id: "destilacao",
    nome: "Destilação",
    colunas: 2,
    metade: true,
    campos: [
      ["etanolVinhaca", "Etanol na vinhaça", "°INPM"],
      ["etanolFlegmaca", "Etanol na flegmaça", "°INPM"],
    ],
  },
  caldeira(3),
  caldeira(4),
];

// A Oscilação de Mix varia o mix sozinha e não calcula as caldeiras, nem a cinza
export const GRUPOS_DO_MIX = GRUPOS.filter(
  ({ id }) => !["mix", "cald3", "cald4"].includes(id),
).map((grupo) =>
  grupo.id === "cana"
    ? { ...grupo, colunas: 5, campos: grupo.campos.filter(([c]) => c !== "cinzaBagaco") }
    : grupo.id === "disponibilidade"
      ? { ...grupo, metade: false } // sem o mix, fica sozinha na linha
      : grupo,
);

/** Campos de um grupo que valem para esses dados. */
export const camposAtivos = (grupo, dados) =>
  grupo.id === "mix"
    ? [grupo.campos[dados.modoEntradaFabrica === "mix" ? 0 : 1]]
    : grupo.campos;

/** Para o primeiro campo vazio ou fora do limite. O erro leva o nome dele em `campo`,
 * com `dentroDe` na frente quando os dados são parte de outros. */
export function conferir(dados, grupos = GRUPOS, dentroDe = "") {
  for (const grupo of grupos) {
    for (const [campo, nome, unidade] of camposAtivos(grupo, dados)) {
      const valor = parseFloat(dados[campo]);
      const rotulo = `${nome} (${grupo.nome.toLowerCase()})`;
      let erro;
      if (!Number.isFinite(valor)) erro = `Preencha o campo ${rotulo}.`;
      else if (valor < 0) erro = `O campo ${rotulo} não pode ser negativo.`;
      else if (unidade === "%" && valor > 100)
        erro = `O campo ${rotulo} vai de 0% a 100%.`;
      if (erro) throw Object.assign(new Error(erro), { campo: dentroDe ? `${dentroDe}.${campo}` : campo });
    }
  }
}

/** Dados de entrada por grupo: [grupo, [[nome, valor, unidade], ...]] */
export const listarEntradas = (dados, grupos = GRUPOS) =>
  grupos.map((grupo) => {
    const linhas = camposAtivos(grupo, dados).map(([campo, nome, unidade]) => [
      nome,
      parseFloat(dados[campo]),
      unidade,
    ]);
    if (grupo.id === "aquecimento") {
      const fluido = FLUIDOS.find(([v]) => v === dados.fluidoRegeneradores);
      linhas.unshift(["Fluido quente dos regeneradores", fluido[1], ""]);
    }
    if (grupo.vapores) {
      EVAPORADORES_NOMES.forEach((nome, i) =>
        linhas.push([`Vapor do ${nome}`, dados[`${grupo.vapores}${i + 1}`], ""]),
      );
    }
    return [grupo.nome, linhas];
  });
