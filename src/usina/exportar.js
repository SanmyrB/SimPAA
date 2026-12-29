// O que vai para o Excel e para o JSON: a simulação inteira.
import { EVAPORADORES_NOMES } from "../calculos/simulacao.js";
import { EQUIPAMENTOS, INDICES, RESUMO } from "./equipamentos.js";
import { GRUPOS_DO_MIX, listarEntradas } from "./formulario.js";
import { LIMITES, VERSAO_DO_CALCULO } from "./limites.js";
import { FAIXAS, GRUPO_DA_META, GRUPOS_DA_SAFRA, TOTAIS } from "./safra.js";
import { listarValores } from "./valores.js";

const ler = (itens, r) =>
  itens.map(([nome, unidade, valor]) => [
    nome,
    valor(r),
    typeof unidade === "function" ? unidade(r) : unidade,
  ]);

const abaDeEntradas = (dados, grupos) => [
  "Entradas",
  [
    ["Grupo", "Dado", "Valor", "Unidade"],
    ...listarEntradas(dados, grupos).flatMap(([grupo, l]) => l.map((x) => [grupo, ...x])),
  ],
];

const abaSobre = (tela) => [
  "Sobre",
  [
    ["Assunto", "Texto"],
    ["Versão do cálculo", VERSAO_DO_CALCULO],
    ...LIMITES[tela].map((texto) => ["Não considera", texto]),
  ],
];

/** Evaporadores efeito por efeito: [títulos, linhas] */
function efeitos({ evaporadores: e, sistemaVapor: s }) {
  const titulos = [
    "Evaporador",
    "Recebe",
    "Vapor que entra (t/h)",
    "Vapor que sai (t/h)",
    "Sangria (t/h)",
    "Caldo que entra (t/h)",
    "Caldo que sai (t/h)",
    "Brix na saída (°Bx)",
    "Temperatura (°C)",
    "Taxa de evaporação (kg/m²h)",
  ];
  const linhas = EVAPORADORES_NOMES.map((nome) => {
    const i = s?.sequenciaAtiva.indexOf(nome) ?? -1;
    if (i < 0) return [nome, "Parado"];
    const caldo = e["Vazão de Caldo em Cada Efeito (kg/h)"]; // em t/h, como as outras
    return [
      nome,
      s.distribuicaoVapor[nome],
      e["Lista Vapor Entrada por Efeito (kg/h)"][i],
      e["Lista de Vapores Gerados (kg/h)"][i],
      e["Lista de Sangrias em cada efeito (kg/h)"][i],
      caldo[i],
      caldo[i + 1],
      e["Brix Efeitos (º)"][i + 1],
      e["Lista de Temperatura em cada Efeito (ºC)"][i + 1],
      e["Taxa de Evaporação (kg/m²h)"][i],
    ];
  });
  return [titulos, linhas];
}

/** Abas da planilha: [[nome, [títulos, linha, linha...]], ...] */
export function abasDaUsina(dados, r) {
  const equipamentos = EQUIPAMENTOS.flatMap((q) =>
    ler(q.mostra, r).map((linha) => [q.nome, ...linha]),
  );
  const valores = EQUIPAMENTOS.flatMap((q) =>
    listarValores(q.tudo?.(r)).flatMap(([nome, v]) =>
      Array.isArray(v)
        ? v.map((x, i) => [q.nome, nome, i + 1, x])
        : [[q.nome, nome, null, v]],
    ),
  );
  const [titulos, linhas] = efeitos(r);
  return [
    ["Resumo", [["Resultado", "Valor", "Unidade"], ...ler([...RESUMO, ...INDICES], r)]],
    abaDeEntradas(dados),
    ["Resultados", [["Equipamento", "Resultado", "Valor", "Unidade"], ...equipamentos]],
    ["Evaporadores", [titulos, ...linhas]],
    ["Todos os valores", [["Equipamento", "Valor calculado", "Etapa", "Valor"], ...valores]],
    abaSobre("usina"),
  ];
}

const emObjeto = (linhas) =>
  Object.fromEntries(
    linhas.map(([nome, valor, unidade]) => [
      unidade ? `${nome} (${unidade})` : nome,
      valor ?? null,
    ]),
  );

const entradasEmObjeto = (dados, grupos) =>
  Object.fromEntries(
    listarEntradas(dados, grupos).map(([grupo, l]) => [grupo, emObjeto(l)]),
  );

const capa = (simulacao, tela) => ({
  sistema: "SimPAA - Simulador de Produção de Açúcar e Álcool",
  simulacao,
  geradoEm: new Date().toISOString(),
  versaoDoCalculo: VERSAO_DO_CALCULO,
  limites: LIMITES[tela],
});

export function objetoDaUsina(dados, r) {
  const [titulos, linhas] = efeitos(r);
  return {
    ...capa("Usina completa", "usina"),
    entradas: entradasEmObjeto(dados),
    totais: emObjeto(ler(RESUMO, r)),
    indices: emObjeto(ler(INDICES, r)),
    resultados: Object.fromEntries(
      EQUIPAMENTOS.map((q) => [q.nome, emObjeto(ler(q.mostra, r))]),
    ),
    evaporadores: linhas.map((l) =>
      Object.fromEntries(titulos.map((t, i) => [t, l[i] ?? null])),
    ),
    todosOsValores: Object.fromEntries(
      EQUIPAMENTOS.map((q) => [q.nome, Object.fromEntries(listarValores(q.tudo?.(r)))]),
    ),
  };
}

// ---------- Oscilação de Mix ----------
const tabelaDoMix = (pontos, receitas) => [
  [
    "Mix para o açúcar (%)",
    "Açúcar (sacas/dia)",
    "Etanol (m³/dia)",
    "Mel final (t/h)",
    "Vapor VE (t/h)",
    ...(receitas ? ["Receita (R$/dia)"] : []),
  ],
  ...pontos.map((p, i) => [
    p.mix,
    p.sacas,
    p.alcool,
    p.melFinal,
    p.vaporVE,
    ...(receitas ? [receitas[i]] : []),
  ]),
];

export const abasDoMix = (dados, pontos, receitas) => [
  ["Mix", tabelaDoMix(pontos, receitas)],
  abaDeEntradas(dados, GRUPOS_DO_MIX),
  abaSobre("mix"),
];

export function objetoDoMix(dados, pontos, receitas) {
  const [titulos, ...linhas] = tabelaDoMix(pontos, receitas);
  return {
    ...capa("Oscilação de Mix", "mix"),
    entradas: entradasEmObjeto(dados, GRUPOS_DO_MIX),
    pontos: linhas.map((l) => Object.fromEntries(titulos.map((t, i) => [t, l[i]]))),
  };
}

// ---------- Planejamento de Safra ----------
const entradasDaSafra = ({ fixos, ...dados }) => [
  ...listarEntradas(dados, [GRUPO_DA_META]),
  ...listarEntradas(fixos, GRUPOS_DA_SAFRA),
];

const tabelasDaSafra = ({ faixas }, { mensal, totais, todas }) => {
  const nomes = TOTAIS.map(([, nome, unidade]) => `${nome} (${unidade})`);
  const ler = (x) => TOTAIS.map(([campo]) => x[campo]);
  return {
    meses: [
      ["Mês", ...nomes, "Balanço de vapor (t)", "Disponibilidade (%)"],
      ...mensal.map((m) => [
        m.mes,
        ...ler(m),
        m.vaporGerado - m.vaporVE,
        m.disponMediaPct,
      ]),
    ],
    total: ["Total", ...ler(totais), totais.vaporGerado - totais.vaporVE, null],
    safras: [
      ["Safra", ...nomes, "Moagem (t/h)"],
      ...todas.map((t, i) => [i ? i + 1 : "1 (a mostrada)", ...ler(t), t.tch]),
    ],
    faixas: [
      ["Parâmetro", "Mínimo", "Máximo", "Unidade"],
      ...FAIXAS.map(([campo, nome, unidade]) => [
        nome,
        parseFloat(faixas[campo].min),
        parseFloat(faixas[campo].max),
        unidade,
      ]),
    ],
  };
};

export function abasDaSafra(dados, resultado) {
  const t = tabelasDaSafra(dados, resultado);
  return [
    ["Safra", [...t.meses, t.total]],
    ["13 safras", t.safras],
    ["Faixas", t.faixas],
    [
      "Entradas",
      [
        ["Grupo", "Dado", "Valor", "Unidade"],
        ...entradasDaSafra(dados).flatMap(([grupo, l]) => l.map((x) => [grupo, ...x])),
      ],
    ],
    abaSobre("safra"),
  ];
}

export function objetoDaSafra(dados, resultado) {
  const t = tabelasDaSafra(dados, resultado);
  const objetos = ([titulos, ...linhas]) =>
    linhas.map((l) => Object.fromEntries(titulos.map((nome, i) => [nome, l[i]])));
  return {
    ...capa("Planejamento de Safra", "safra"),
    entradas: Object.fromEntries(
      entradasDaSafra(dados).map(([grupo, l]) => [grupo, emObjeto(l)]),
    ),
    faixas: objetos(t.faixas),
    meses: objetos(t.meses),
    safras: objetos(t.safras),
  };
}
