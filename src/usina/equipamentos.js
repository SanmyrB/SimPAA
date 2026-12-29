// O que cada equipamento mostra. As telas são montadas a partir daqui, com o
// resultado de simularUsina em "r".
//   mostra:   [nome, unidade, valor, casas decimais (2 se não vier)]
//   graficos: linhas e barras ao longo do processo, ou "perdas" (uma barra dividida)
//   largo:    ocupa a linha toda, por ter mais números que os vizinhos
//   aviso:    texto quando algo não fecha
//   rede:     desenha a distribuição de vapor entre os evaporadores
//   tudo:     o que entra em "Ver todos os valores"
import { numero } from "../utils/numero.js";

const fim = (lista) => lista?.at(-1);
const C = {
  temperatura: "237,60,19",
  vazao: "54,162,235",
  brix: "255,190,60",
  vapor: "160,166,176",
  perda: "255,99,132",
};
const ativos = (r) => r.sistemaVapor?.sequenciaAtiva ?? [];
const comEntrada = (r) => ["Inicial", ...ativos(r)];
const linha = (titulo, cor, un, f, rot) => ({
  titulo,
  cor: C[cor],
  un,
  tipo: "line",
  f,
  rot,
});
const barra = (titulo, cor, un, f, rot, casas = 1) => ({
  titulo,
  cor: C[cor],
  un,
  tipo: "bar",
  f,
  rot,
  casas,
});

const caldeira = (n) => ({
  id: "cald" + n,
  nome: "Caldeira " + n,
  desenho: "caldeira",
  faz: "Queima o bagaço, gera o vapor do processo e move as turbinas.",
  mostra: [
    [
      "Eficiência sobre o PCS",
      "%",
      (r) => r["cald" + n].Eficiencia.efiCaldeira_pct,
      1,
    ],
    [
      "Eficiência sobre o PCI",
      "%",
      (r) => r["cald" + n].Eficiencia.efiCaldeiraPCI_pct,
      1,
    ],
    [
      "Vapor para o processo",
      "kg/s",
      (r) => r["cald" + n].Caldeira.vazaoVaporProcesso_kg_s,
    ],
    [
      "Vapor para o processo",
      "t/h",
      (r) => r["cald" + n].Caldeira.vazaoVaporProcesso_kg_s * 3.6,
      1,
    ],
    [
      "Água de alimentação",
      "kg/s",
      (r) => r["cald" + n].Caldeira.vazaoAguaAlimentacao_kg_s,
    ],
    [
      "Potência em cogeração",
      "MW",
      (r) => r["cald" + n].Caldeira.potEletricaCogeracao,
    ],
    [
      "Potência em condensação",
      "MW",
      (r) => r["cald" + n].Caldeira.potEletricaCondensacao,
    ],
  ],
  graficos: [
    {
      titulo: "Para onde vai o calor do bagaço",
      tipo: "perdas",
      f: (r) => {
        const s = r["cald" + n].Eficiencia;
        return [
          ["Vapor", s.efiCaldeira_pct, "#1f3a56"],
          [
            "Água evaporada do bagaço e da queima",
            s.perda_umidade_pct,
            "#6f8fae",
          ],
          ["Gases secos da chaminé", s.perda_gas_seco_pct, "#e8912d"],
          ["Bagaço não queimado", s.perda_inqueimados_pct, "#4b5563"],
          [
            "Paredes e outras",
            s.perda_radiacao_pct + s.perda_outras_pct + s.perda_umidade_ar_pct,
            "#cbd2da",
          ],
        ];
      },
    },
  ],
  tudo: (r) => ({
    ...r["cald" + n].Entalpias,
    ...r["cald" + n].Eficiencia,
    ...r["cald" + n].Caldeira,
    T_agua_alim_real_C: r["cald" + n].T_agua_alim_real_C,
  }),
});

export const EQUIPAMENTOS = [
  {
    id: "extracao",
    largo: true,
    nome: "Extração",
    desenho: "moenda",
    faz: "Separa o caldo da fibra. Aqui a água de embebição só dilui o caldo, porque a extração é digitada. Na usina, ela também leva mais açúcar.",
    mostra: [
      [
        "Caldo misto",
        (r) => `m³/h a ${numero(r.extracao?.["Brix do Caldo Misto (º)"])} °Bx`,
        (r) => r.extracao?.["Vazão de Caldo Misto (m³/h)"],
      ],
      [
        "Caldo misto para a destilaria",
        "m³/h",
        (r) =>
          r.extracao?.["Vazão de Caldo Misto (m³/h)"] -
          (r.extracao?.["Vazão de Caldo para a Fábrica (m³/h)"] ?? 0),
      ],
      ["Bagaço disponível", "t/h", (r) => r.bagaco],
      [
        "Disponibilidade",
        "horas no dia",
        (r) => r.extracao?.["Disponibilidade Geral (h)"],
        1,
      ],
      [
        "Água de embebição",
        (r) => `t/h, ${r.extracao?.["Embebição (%)"]}% da fibra`,
        (r) => r.extracao?.["Vazão de Água de Embebição (ton/h)"],
      ],
      ["Mix para o açúcar", "%", (r) => r.extracao?.["Mix p/ Açúcar (%)"], 1],
      ["Sobra de bagaço", "t/h", (r) => r.bagaco - r.bagacoQueimado],
    ],
    tudo: (r) => r.extracao,
  },
  {
    id: "regeneradores",
    largo: true,
    nome: "Regeneradores",
    faz: "Aquecem o caldo com o calor da vinhaça ou do condensado, sem gastar vapor.",
    mostra: [
      [
        "Velocidade por unidade",
        "m/s",
        (r) => r.regeneradores?.["Velocidade por Unidade (m/s)"],
      ],
      [
        "Temperatura de saída",
        "°C",
        (r) => fim(r.regeneradores?.["Lista de Temperaturas (ºC)"]),
        1,
      ],
      [
        "Fluido quente disponível",
        (r) =>
          `t/h, sai a ${numero(r.regeneradores?.["Temperatura de Saída do Fluido Quente (ºC)"], 1)} °C`,
        (r) => r.regeneradores?.["Vazão do Fluido Quente (ton/h)"],
        1,
      ],
      [
        "Área necessária",
        (r) =>
          `m², ${numero(r.regeneradores?.["Área por Regenerador (m²)"], 1)} por regenerador`,
        (r) => r.regeneradores?.["Área Necessária (m²)"],
        1,
      ],
    ],
    aviso: (r) =>
      r.regeneradores &&
      fim(r.regeneradores?.["Lista de Temperaturas (ºC)"]) <
        r.regeneradores?.["Temperatura Pedida (ºC)"] &&
      `O fluido quente não tem calor para levar o caldo a ${numero(r.regeneradores?.["Temperatura Pedida (ºC)"], 0)} °C. Os trocadores completam com vapor.`,
    tudo: (r) => r.regeneradores,
  },
  {
    id: "sulfitacao",
    nome: "Sulfitação",
    faz: "O enxofre queimado clareia o caldo.",
    mostra: [
      ["Enxofre", "kg/h", (r) => r.sulfitacao?.["Vazão de Enxofre (kg/h)"]],
      ["Oxigênio", "kg/h", (r) => r.sulfitacao?.["Vazão de Oxigênio (kg/h)"]],
    ],
    tudo: (r) => r.sulfitacao,
  },
  {
    id: "caleacao",
    nome: "Caleação",
    faz: "O leite de cal corrige a acidez e junta as impurezas.",
    mostra: [
      ["Cal", "kg/h", (r) => r.caleacao?.["Vazão de Cal (kg/h)"]],
      ["Água", "kg/h", (r) => r.caleacao?.["Vazão de Água (kg/h)"]],
    ],
    tudo: (r) => r.caleacao,
  },
  {
    id: "trocadores",
    nome: "Trocadores de calor",
    faz: "O vapor do primeiro efeito leva o caldo à temperatura pedida.",
    mostra: [
      ["Velocidade do caldo", "m/s", (r) => r.trocadores?.["Velocidade (m/s)"]],
      [
        "Temperatura de saída",
        "°C",
        (r) => fim(r.trocadores?.["Lista de Temperaturas (ºC)"]),
        1,
      ],
      [
        "Demanda de vapor",
        (r) =>
          `t/h, a ${numero(r.trocadores?.["Temperatura do Vapor (ºC)"], 1)} °C`,
        (r) => r.trocadores?.["Consumo de vapor (t/h)"],
      ],
      [
        "Trocadores em uso",
        (r) =>
          `de ${r.trocadores?.["Trocadores Instalados"]}, área de ${numero(r.trocadores?.["Área Necessária (m²)"], 1)} m²`,
        (r) => r.trocadores?.["Trocadores em Uso"],
        0,
      ],
    ],
    graficos: [
      linha(
        "Temperaturas no trocador de calor",
        "temperatura",
        "°C",
        (r) => r.trocadores?.["Lista de Temperaturas (ºC)"],
        (r) =>
          r.trocadores?.["Lista de Temperaturas (ºC)"]?.map((_, i) =>
            i ? "TC 0" + i : "Inicial",
          ),
      ),
      barra(
        "Perdas de carga acumuladas",
        "perda",
        "kgf/cm²",
        (r) =>
          r.trocadores?.["Lista de Perdas Acumuladas (kgf/cm²)"]?.map(Number),
        (r) =>
          r.trocadores?.["Lista de Perdas Acumuladas (kgf/cm²)"]?.map((_, i) =>
            i ? "TC 0" + i : "Inicial",
          ),
        4,
      ),
    ],
    tudo: (r) => r.trocadores,
  },
  {
    id: "flash",
    nome: "Balão flash",
    faz: "O caldo ferve de repente e solta o ar antes de decantar.",
    mostra: [
      [
        "Brix do caldo",
        "°Bx",
        (r) => r.flash?.["Brix de Saída do Balão Flash (º)"],
      ],
      [
        "Vazão do caldo",
        "m³/h",
        (r) => r.flash?.["Vazão de Saída do Balão Flash (m³/h)"],
      ],
    ],
    tudo: (r) => r.flash,
  },
  {
    id: "rotativo",
    nome: "Filtro rotativo",
    desenho: "filtro",
    faz: "Retira do caldo os sólidos que vieram com a cana.",
    mostra: [
      [
        "Vazão do caldo",
        "m³/h",
        (r) => r.rotativo?.["Vazão de Saída do Filtro Rotativo (m³/h)"],
      ],
      [
        "Brix do caldo",
        "°Bx",
        (r) => r.rotativo?.["Brix de Saída do Filtro Rotativo (º)"],
      ],
    ],
    tudo: (r) => r.rotativo,
  },
  {
    id: "decantador",
    nome: "Decantador",
    faz: "As impurezas descem como lodo e o caldo sai limpo por cima.",
    mostra: [
      [
        "Brix do caldo",
        "°Bx",
        (r) => r.decantador?.["Brix do Caldo na Saída do Decantador (º)"],
      ],
      [
        "Caldo limpo",
        "m³/h",
        (r) => r.decantador?.["Vazão de Caldo na Saída do Decantador (m³/h)"],
      ],
      ["Lodo", "t/h", (r) => r.decantador?.["Vazão de Lodo (ton/h)"]],
    ],
    tudo: (r) => r.decantador,
  },
  {
    id: "prensa",
    nome: "Filtro prensa",
    faz: "Recupera o caldo que ficou no lodo. A torta vai para o campo.",
    mostra: [
      ["Brix do filtrado", "°Bx", (r) => r.prensa?.["Brix do Filtrado (º)"]],
      ["Torta", "t/h", (r) => r.prensa?.["Massa da Torta (ton/h)"]],
      ["Filtrado", "m³/h", (r) => r.prensa?.["Vazão de Filtrado (m³/h)"]],
    ],
    tudo: (r) => r.prensa,
  },
  {
    id: "peneira",
    nome: "Peneira rotativa",
    faz: "Segura o bagacinho que ainda segue com o caldo, antes da evaporação.",
    mostra: [
      [
        "Vazão do caldo",
        "m³/h",
        (r) =>
          r.peneira?.["Vazão de Caldo na Saída da Peneira Rotativa (m³/h)"],
      ],
      [
        "Brix do caldo",
        "°Bx",
        (r) => r.peneira?.["Brix de Saída da Peneira Rotativa (º)"],
      ],
    ],
    tudo: (r) => r.peneira,
  },
  {
    id: "evaporadores",
    nome: "Evaporadores",
    faz: "Cada efeito usa o vapor do anterior para tirar água do caldo até virar xarope.",
    mostra: [
      [
        "Xarope",
        "t/h",
        (r) => fim(r.evaporadores?.["Vazão de Caldo em Cada Efeito (kg/h)"]),
      ],
      ["Brix do xarope", "°Bx", (r) => r.evaporadores?.["Brix Final (º)"]],
      [
        "Injeção de vapor VE",
        "t/h",
        (r) => r.evaporadores?.["Injeção de Vapor VE (ton/h)"],
      ],
      [
        "Água tirada por t de VE",
        "t",
        (r) =>
          (r.evaporadores?.["Vazão de Caldo em Cada Efeito (kg/h)"]?.[0] -
            fim(r.evaporadores?.["Vazão de Caldo em Cada Efeito (kg/h)"])) /
          r.vaporVE,
      ],
    ],
    rede: true,
    graficos: [
      linha(
        "Evolução do brix",
        "brix",
        "°Bx",
        (r) => r.evaporadores?.["Brix Efeitos (º)"],
        comEntrada,
      ),
      linha(
        "Temperaturas nos evaporadores",
        "temperatura",
        "°C",
        (r) => r.evaporadores?.["Lista de Temperatura em cada Efeito (ºC)"],
        comEntrada,
      ),
      linha(
        "Vazão de caldo",
        "vazao",
        "t/h",
        (r) => r.evaporadores?.["Vazão de Caldo em Cada Efeito (kg/h)"],
        comEntrada,
      ),
      barra(
        "Entrada de vapor em cada efeito",
        "vapor",
        "t/h",
        (r) => r.evaporadores?.["Lista Vapor Entrada por Efeito (kg/h)"],
        ativos,
      ),
      barra(
        "Sangria por evaporador",
        "perda",
        "t/h",
        (r) => r.evaporadores?.["Lista de Sangrias em cada efeito (kg/h)"],
        ativos,
      ),
      barra(
        "Taxa de evaporação",
        "vazao",
        "kg/m²h",
        (r) => r.evaporadores?.["Taxa de Evaporação (kg/m²h)"],
        ativos,
        2,
      ),
    ],
    tudo: (r) => r.evaporadores,
  },
  {
    id: "cozedores",
    nome: "Cozedores",
    faz: "O xarope vira cristal de açúcar. O que não cristaliza sai como mel.",
    mostra: [
      ["Açúcar", "t/h", (r) => r.cozedores?.["Vazão de Açúcar Final"]],
      ["Sacas de 50 kg", "por dia", (r) => r.sacas, 0],
      ["Recuperação SJM", "%", (r) => Number(r.cozedores?.["SJM (%)"])],
      ["Mel final", "t/h", (r) => r.cozedores?.["Vazão de Mel Final"]],
    ],
    tudo: (r) => r.cozedores,
  },

  {
    id: "poder",
    nome: "Poder calorífico do bagaço",
    desenho: "bagaco",
    faz: "Quanto mais úmido o bagaço, menos calor sobra para o vapor.",
    mostra: [
      ["PCI úmido", "MJ/kg", (r) => r.poderCalorifico.pciUmido_MJ_kg],
      ["PCS seco", "kJ/kg", (r) => r.poderCalorifico.pcsSeco_kj_kg, 0],
      ["PCS úmido", "MJ/kg", (r) => r.poderCalorifico.pcsUmido_MJ_kg],
      ["PCI seco", "kJ/kg", (r) => r.poderCalorifico.pciSeco_kj_kg, 0],
    ],
    tudo: (r) => r.poderCalorifico,
  },
  caldeira(3),
  caldeira(4),
  {
    id: "balanco",
    nome: "Balanço de vapor da usina",
    desenho: "evaporadores",
    faz: "Compara o vapor das caldeiras com o que a fábrica de açúcar pede. A destilaria ainda não tem o consumo de vapor calculado.",
    mostra: [
      ["Vapor das caldeiras", "t/h", (r) => r.vapor, 1],
      ["Vapor VE da fábrica", "t/h", (r) => r.vaporVE, 1],
      ["Sobra para o resto da usina", "t/h", (r) => r.vapor - r.vaporVE, 1],
      [
        "Bagaço queimado",
        "% do que sai da moenda",
        (r) => (r.bagacoQueimado / r.bagaco) * 100,
        1,
      ],
    ],
    aviso: (r) =>
      r.bagacoQueimado > r.bagaco
        ? "As caldeiras queimam mais bagaço do que a moenda entrega."
        : r.vapor < r.vaporVE &&
          "As caldeiras não geram o vapor que a fábrica pede.",
    graficos: [
      {
        titulo: "Vapor gerado e consumido",
        tipo: "bar",
        un: "t/h",
        cor: "31,58,86",
        casas: 1,
        rot: () => ["Caldeira 3", "Caldeira 4", "Consumo VE"],
        f: (r) => [
          r.cald3.Caldeira.vazaoVaporProcesso_kg_s * 3.6,
          r.cald4.Caldeira.vazaoVaporProcesso_kg_s * 3.6,
          r.vaporVE,
        ],
        cores: ["#f97316", "#fb9a4b", "#ef4444"],
      },
    ],
  },

  {
    id: "mistura",
    nome: "Tanque de mistura",
    faz: "Junta caldo, mel e filtrado no mosto que vai fermentar.",
    mostra: [
      ["Mel final", "t/h", (r) => r.cozedores?.["Vazão de Mel Final"] ?? 0],
      ["Filtrado", "t/h", (r) => r.prensa?.["Vazão de Filtrado (ton/h)"] ?? 0],
      ["Mosto", "m³/h", (r) => r.mistura?.["Vazão do Mosto (m³/h)"]],
      ["Brix do mosto", "°Bx", (r) => r.mistura?.["ºBrix do Mosto"]],
      ["Pureza do mosto", "%", (r) => r.mistura?.["Pureza do Mosto (%)"]],
    ],
    tudo: (r) => r.mistura,
  },
  {
    id: "fermentacao",
    nome: "Fermentação",
    desenho: "dornas",
    faz: "A levedura transforma o açúcar em etanol e gás carbônico.",
    mostra: [
      [
        "Vinho fermentado",
        "m³/h",
        (r) => r.fermentacao?.["Vazão do Vinho Fermentado (m³/h)"],
      ],
      [
        "Densidade do vinho",
        "kg/m³",
        (r) => r.fermentacao?.["Densidade do Vinho (kg/m³)"],
        1,
      ],
      [
        "Etanol gerado",
        "m³/h",
        (r) => r.fermentacao?.["Vazão de Etanol Disponível (m³/h)"],
      ],
      ["Teor do vinho", "°GL", (r) => r.fermentacao?.["GL do Vinho (% v/v)"]],
      [
        "Gás carbônico",
        "m³/h",
        (r) => r.fermentacao?.["Vazão de CO2 Desprendido (m³/h)"],
        0,
      ],
    ],
    tudo: (r) => r.fermentacao,
  },
  {
    id: "aa1",
    nome: "Coluna AA1",
    desenho: "colunaA",
    faz: "Separa o etanol do vinho. Pelo fundo sai a vinhaça.",
    mostra: [
      ["Topo (S1)", "t/h", (r) => r.colunaAA1?.["S1 (ton/h)"]],
      ["Líquido (S2)", "t/h", (r) => r.colunaAA1?.["S2 (ton/h)"]],
      [
        "Etanol perdido no fundo",
        "m³/h",
        (r) => r.colunaAA1?.["Etanol perdido (m³/h)"],
      ],
      ["Vinhaça (S3)", "t/h", (r) => r.colunaAA1?.["S3 (ton/h)"], 1],
    ],
    tudo: (r) => r.colunaAA1,
  },
  {
    id: "colB",
    nome: "Coluna B",
    desenho: "colunas",
    faz: "Concentra o etanol até o teor do hidratado.",
    mostra: [
      [
        "Topo, etanol hidratado",
        "m³/h",
        (r) => r.colunaB?.["Vazão de AEHC (m³/h)"],
      ],
      ["Etanol perdido", "m³/h", (r) => r.colunaB?.["Etanol perdido (m³/h)"]],
      ["Produção de etanol", "m³/dia", (r) => r.etanol],
      [
        "Eficiência da destilaria",
        "% do etanol do vinho",
        (r) => r.destilaria["Eficiência da Destilaria (%)"],
      ],
    ],
    tudo: (r) => r.colunaB,
  },
];

// Peças do fluxograma: o número embaixo do desenho e os equipamentos que ela abre
export const PECAS_DA_USINA = {
  moenda: {
    valor: (r) => `${numero(r.canaPorHora, 0)} t/h de cana`,
    abre: ["extracao"],
  },
  aquecimento: {
    valor: (r) =>
      `${numero(fim(r.trocadores?.["Lista de Temperaturas (ºC)"]), 0)} °C`,
    abre: ["regeneradores", "sulfitacao", "caleacao", "trocadores"],
  },
  decantador: {
    valor: (r) =>
      `${numero(r.decantador?.["Vazão de Caldo na Saída do Decantador (m³/h)"], 0)} m³/h`,
    abre: ["flash", "rotativo", "decantador", "prensa", "peneira"],
  },
  evaporacao: {
    valor: (r) =>
      `${numero(r.evaporadores?.["Brix Final (º)"], 0)} °Bx no xarope`,
    abre: ["evaporadores"],
  },
  cozimento: {
    valor: (r) =>
      `${numero(r.cozedores?.["Vazão de Mel Final"], 1)} t/h de mel`,
    abre: ["cozedores"],
  },
  acucar: {
    valor: (r) => `${numero(r.sacas, 0)} sacas/dia`,
    abre: ["cozedores"],
  },
  caldeira: {
    valor: (r) => `${numero(r.vapor, 0)} t/h de vapor`,
    abre: ["poder", "cald3", "cald4", "balanco"],
  },
  fermentacao: {
    valor: (r) =>
      `${numero(r.fermentacao["GL do Vinho (% v/v)"], 1)} °GL no vinho`,
    abre: ["mistura", "fermentacao"],
  },
  destilacao: {
    valor: (r) =>
      `${numero(r.destilaria["Eficiência da Destilaria (%)"], 1)}% recuperado`,
    abre: ["aa1", "colB"],
  },
  etanol: { valor: (r) => `${numero(r.etanol, 0)} m³/dia`, abre: ["colB"] },
};

export const RESUMO = [
  ["Açúcar", "sacas por dia", (r) => r.sacas, 0],
  ["Etanol", "m³ por dia", (r) => r.etanol, 1],
  ["Eletricidade", "MW em cogeração", (r) => r.energia, 1],
  ["Vapor VE", "t/h na fábrica", (r) => r.vaporVE, 1],
];

// Servem para comparar com outras usinas e com a literatura
export const INDICES = [
  ["Açúcar por tonelada de cana", "kg", (r) => (r.sacas * 50) / r.canaDoDia, 1],
  ["Etanol por tonelada de cana", "L", (r) => (r.etanol * 1000) / r.canaDoDia, 1],
  ["Vapor VE por tonelada de cana", "kg", (r) => (r.vaporVE * 1000) / r.canaPorHora, 0],
  ["Eletricidade por tonelada de cana", "kWh", (r) => (r.energia * 1000) / r.canaPorHora, 0],
  ["Vapor que resta para colunas e cozedores", "t/h", (r) => r.vapor - r.vaporVE, 1],
  ["Sobra de bagaço", "t/h", (r) => r.bagaco - r.bagacoQueimado, 1],
];

// Partes da Simulação da Usina: [id, nome, equipamentos]
export const PARTES = [
  ["acucar", "Açúcar", ["extracao", "regeneradores", "sulfitacao", "caleacao", "trocadores", "flash", "rotativo", "decantador", "prensa", "peneira", "evaporadores", "cozedores"]],
  ["alcool", "Álcool", ["extracao", "mistura", "fermentacao", "aa1", "colB"]],
  ["vapor", "Vapor e eletricidade", ["extracao", "poder", "cald3", "cald4", "balanco"]],
];

/** Equipamentos na ordem dos ids. */
export const buscarEquipamentos = (ids) =>
  ids.map((id) => EQUIPAMENTOS.find((q) => q.id === id));

// O que muda de uma usina sorteada para outra: [campo, nome, unidade]
export const SORTEADOS = [
  ["toneladaCana", "Cana do dia", "t"],
  ["fibraCana", "Fibra da cana", "%"],
  ["umidadeBagaço", "Umidade do bagaço", "%"],
  ["extracaoMoenda", "Extração da moenda", "%"],
  ["disponibilidadeIndustrial", "Disponibilidade industrial", "%"],
  ["brixCaldoPrimario", "Brix do caldo primário", "°"],
  ["polCaldoPrimario", "Pol do caldo primário", "°"],
  ["mixFabrica", "Mix para o açúcar", "%"],
  ["polXarope", "Pol do xarope", "°"],
  ["brixLodo", "Brix do lodo", "°"],
  ["brixMelF", "Brix do mel final", "°"],
  ["purezMelF", "Pureza do mel final", "%"],
  ["vazBagacoCald3", "Bagaço na caldeira 3", "t/h"],
  ["vazBagacoCald4", "Bagaço na caldeira 4", "t/h"],
];
