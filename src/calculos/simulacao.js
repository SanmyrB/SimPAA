// Sequência de cálculo da usina, usada por todas as telas.
// Cada tela monta as entradas (já em número); a ordem das etapas fica só aqui.
import * as PrevLib from "./PrevAcucarLib.js";
import * as PrevDestLib from "./PrevDestLib.js";

export const EVAPORADORES_NOMES = [
  "Pré 3500",
  "Pré 3000",
  "Pré 2000",
  "Caixa 4",
  "Caixa 5",
  "Caixa 6",
];

export const LISTA_EVAPORADORES = [3500, 2500, 2000, 2000, 1000, 1000];

// Parâmetros fixos do processo
const EXTRACAO_PRIMEIRO_TERNO = 0.7;
const EMBEBICAO_MAXIMA = 500; // % da fibra; acima disso é erro de digitação
const TEMP_BALAO_FLASH = 99; // ºC
const QUEDA_PRESSAO_EFEITO = 0.2; // kgf/cm², do escape ao vapor do 1º efeito
const SOLIDOS_SUSPENSOS_LODO = 50; // kg/m³
const FRACAO_SOLIDOS_TORTA = 0.3;
// Etanol no topo e na corrente intermediária de cada coluna, em fração mássica
// (TCC, Tabela 9). O do fundo, a vinhaça e a flegmaça, vem da tela.
const COLUNA_AA1 = { fracEtTopo: 0.92, fracEtLiq: 0.07 };
const COLUNA_B = { fracEtTopo: 0.932, fracEtLiq: 0.058 }; // topo: AEHC a 93,2 ºINPM
const OLEO_FUSEL = 0.0125; // ton por ton de etanol; Rein (p. 841) dá de 10 a 15 kg/t

// tiposVapor: o vapor de cada evaporador, na ordem de EVAPORADORES_NOMES.
// V1 é o vapor do primeiro evaporador ativo, V2 o do segundo, e assim por diante;
// por isso cada um só pode receber VE ou o vapor de um evaporador anterior.
const montarSistemaVapor = (tiposVapor) => {
  const parado = tiposVapor.indexOf("Parado");
  const distribuicaoVapor = {};
  const opcoes = ["VE"];
  EVAPORADORES_NOMES.forEach((nome, i) => {
    const tipo = tiposVapor[i];
    if (tipo === "Parado") return;
    if (!opcoes.includes(tipo)) {
      throw new Error(
        `${nome} não pode receber ${tipo}, que não vem de um evaporador anterior. Opções: ${opcoes.join(", ")}.`,
      );
    }
    distribuicaoVapor[nome] = tipo;
    opcoes.push(`V${opcoes.length}`);
  });
  if (opcoes.length === 1) {
    throw new Error(
      "Todos os evaporadores estão parados. Pelo menos um deve estar ativo.",
    );
  }
  return {
    evaporadorParado: parado === -1 ? null : EVAPORADORES_NOMES[parado],
    distribuicaoVapor,
  };
};

const ultimo = (lista, padrao) =>
  lista?.length > 0 ? lista[lista.length - 1] : padrao;

/** Moenda. A parcela da fábrica vem de `mix` (%) ou de `vazCaldoFab` (m³/h). */
export function simularExtracao(e) {
  if (!(e.toneladaCana > 0)) {
    throw new Error("A cana moída precisa ser maior que zero.");
  }
  if (!(e.extracaoMoenda > 0 && e.extracaoMoenda <= 100)) {
    throw new Error("A extração da moenda precisa ser maior que 0% e até 100%.");
  }
  if (!(e.embebicaoFibra >= 0 && e.embebicaoFibra <= EMBEBICAO_MAXIMA)) {
    throw new Error(`A água de embebição vai de 0% a ${EMBEBICAO_MAXIMA}% da fibra.`);
  }
  const Extracao = PrevLib.calcularMoenda({
    ton_cana_dia: e.toneladaCana,
    disponi_agric: e.disponibilidadeAgricola,
    disponi_clim: e.disponibilidadeClimatica,
    disponi_indust: e.disponibilidadeIndustrial,
    extra_terno: EXTRACAO_PRIMEIRO_TERNO,
    extracao: e.extracaoMoenda,
    umid_bag: e.umidadeBagaco,
    brix_prim: e.brixCaldo,
    pol_prim: e.polCaldo,
    fibra_cana: e.fibraCana,
    embebi_fibra: e.embebicaoFibra,
    mix: e.mix,
    vazCaldoFab: e.vazCaldoFab,
  });

  const ext = Extracao.Extração;
  const brixMisto = ext["Brix do Caldo Misto (º)"];
  // A embebição só dilui: o caldo misto não pode sair com mais Brix que o primário
  if (
    !(e.umidadeBagaco >= 0) ||
    !(ext["Vazão de Bagaço (ton/h)"] > 0) ||
    !(brixMisto > 0 && brixMisto <= e.brixCaldo)
  ) {
    throw new Error(
      "O bagaço e o caldo não fecham com esses dados. Confira a umidade do bagaço, a fibra da cana, a embebição e o Brix do caldo.",
    );
  }
  if (ext["Mix p/ Açúcar (%)"] < 0 || ext["Mix p/ Açúcar (%)"] > 100) {
    const maximo = ext["Vazão de Caldo Misto (m³/h)"].toLocaleString("pt-BR");
    throw new Error(
      `O caldo para a fábrica deve ficar entre 0 e ${maximo} m³/h (mix de 0% a 100%).`,
    );
  }
  return Extracao;
}

const validarAquecimento = (e, tempVegetal) => {
  if (!["vinhaca", "condensado"].includes(e.fluidoRegeneradores)) {
    throw new Error("Escolha vinhaça ou condensado para os regeneradores.");
  }
  if (!(Number.isInteger(e.numRegeneradores) && e.numRegeneradores > 0)) {
    throw new Error("A quantidade de regeneradores precisa ser 1 ou mais.");
  }
  if (
    !(
      e.temperaturaCaldo <= e.tempRegeneradores &&
      e.tempRegeneradores < e.tempTrocador
    )
  ) {
    throw new Error(
      "As temperaturas do caldo precisam subir: entrada, regeneradores e trocadores de calor.",
    );
  }
  if (!(e.tempFluidoQuente > e.tempRegeneradores)) {
    throw new Error(
      "A vinhaça ou o condensado precisa estar mais quente que o caldo que sai dos regeneradores.",
    );
  }
  if (!(tempVegetal > e.tempTrocador)) {
    throw new Error(
      `O vapor do 1º efeito sai a ${Math.round(tempVegetal)} ºC e não leva o caldo a ${e.tempTrocador} ºC. Aumente a pressão do vapor de escape ou diminua a temperatura do caldo.`,
    );
  }
};

// Condensado do vapor que sai de cada efeito. O do último vai para o
// condensador barométrico, e o do escape volta para a caldeira.
const vazaoCondensado = (evap) => {
  const caldo = evap["Vazão de Caldo em Cada Efeito (kg/h)"]; // em t/h
  return caldo[0] - caldo[caldo.length - 2];
};

// A tela de açúcar não pede os teores da destilaria: usa os do cenário base,
// que quase não mudam a massa de vinhaça
const vazaoVinhaca = (e, Extracao, fabrica) =>
  simularDestilaria(
    { etanolVinhaca: 0.058, etanolFlegmaca: 0.058, ...e },
    Extracao,
    fabrica,
  ).ColunaAA1["Coluna AA1"]["S3 (ton/h)"];

/**
 * Fábrica de açúcar: do caldo que sai da moenda até as sacas e o mel final.
 * Sem caldo (mix 0%), ela não roda, e o resultado vem vazio.
 */
export function simularFabrica(e, Extracao) {
  const ext = Extracao.Extração;
  const caldoFab = ext["Vazão de Caldo para a Fábrica (ton/h)"];
  const brixCaldo = ext["Brix do Caldo Misto (º)"];
  if (caldoFab <= 0) return {};

  const Sulfitacao = PrevLib.calcularSulfitacao(caldoFab);

  const Caleacao = PrevLib.calcularBrixPosCaleacao(
    caldoFab,
    brixCaldo,
    ext["Tonelada de Cana por hora"],
  );
  const vazCaleado =
    (Caleacao?.Caleacao?.["Vazão Caldo Saída (kg/h)"] || 0) / 1000;
  const brixCaleado = Caleacao?.Caleacao?.["Brix Saída (°Bx)"] || 0;

  // Os trocadores levam o caldo a `tempTrocador`, com vapor do 1º efeito
  const pressaoEscape = e.pressaoVapor + 1; // manométrica → absoluta
  const tempVegetal = PrevLib.temperaturaDoVapor(
    pressaoEscape - QUEDA_PRESSAO_EFEITO,
  );
  validarAquecimento(e, tempVegetal);

  const Flash = PrevLib.calcularBalaoFlash(
    vazCaleado,
    brixCaleado,
    e.tempTrocador,
    TEMP_BALAO_FLASH,
  );

  const FiltroRotativo = PrevLib.calcularFiltroRotativo(
    Flash?.["Balao Flash"]?.["Vazão de Saída do Balão Flash (ton/h)"] || 0,
    Flash?.["Balao Flash"]?.["Brix de Saída do Balão Flash (º)"] || 0,
  );
  const filtroRot = FiltroRotativo?.["Filtro Rotativo"];

  const Decantador = PrevLib.calcularDecantador(
    filtroRot?.["Vazão de Saída do Filtro Rotativo (ton/h)"] || 0,
    filtroRot?.["Brix de Saída do Filtro Rotativo (º)"] || 0,
    e.retencaoDecantador,
    e.brixLodo,
  );
  const decant = Decantador?.Decantador;

  const FiltroPrensa = PrevLib.calcularFiltroPrensa(
    decant?.["Vazão de Lodo (ton/h)"] || 0,
    SOLIDOS_SUSPENSOS_LODO,
    e.brixLodo,
    FRACAO_SOLIDOS_TORTA,
  );

  const PeneiraRotativa = PrevLib.calcularPeneiraRotativa(
    decant?.["Vazão de Caldo na Saída do Decantador (ton/h)"] || 0,
    decant?.["Brix do Caldo na Saída do Decantador (º)"] || 0,
  );
  const peneira = PeneiraRotativa?.["Peneira Rotativa"];

  const dadosEvaporadores = {
    brix_inicial: peneira?.["Brix de Saída da Peneira Rotativa (º)"] || 0,
    vaz_caldo:
      peneira?.["Vazão de Caldo na Saída da Peneira Rotativa (ton/h)"] || 0,
    temp_inicial: TEMP_BALAO_FLASH,
    press_vapor: pressaoEscape,
    listaEvap: e.listaEvaporadores ?? LISTA_EVAPORADORES,
    alvo_brix_final: [e.brixXarope - 1, e.brixXarope + 1],
    ...montarSistemaVapor(e.tiposVapor),
  };
  // Primeiro sem a sangria: o xarope não depende dela
  const semSangria =
    PrevLib.calcularEvaporadores(dadosEvaporadores).Evaporadores;

  const Cozedores = PrevLib.calcularCozedores(
    ultimo(semSangria["Vazão de Caldo em Cada Efeito (kg/h)"], 0),
    semSangria["Brix Final (º)"],
    e.polXarope,
    e.brixMel,
    e.purezaMel,
    ext["Disponibilidade Geral (h)"],
  );

  const Regeneradores = PrevLib.calcularRegeneradores({
    vaz_entrada: caldoFab,
    brix: brixCaldo,
    temp_entrada: e.temperaturaCaldo,
    temp_alvo: e.tempRegeneradores,
    num_equip: e.numRegeneradores,
    vaz_quente:
      e.fluidoRegeneradores === "condensado"
        ? vazaoCondensado(semSangria)
        : vazaoVinhaca(e, Extracao, { FiltroPrensa, Cozedores }),
    temp_quente: e.tempFluidoQuente,
  });
  const tempRegeneradores = ultimo(
    Regeneradores.Aquecedor["Lista de Temperaturas (ºC)"],
  );

  const TrocadorCalor = PrevLib.calcularTrocadores({
    vaz_entrada: vazCaleado,
    brix: brixCaleado,
    temp_entrada: tempRegeneradores,
    temp_alvo: e.tempTrocador,
    temp_vapor: tempVegetal,
  });

  const Evaporadores = PrevLib.calcularEvaporadores({
    ...dadosEvaporadores,
    sangria: TrocadorCalor.TrocadorCalor["Consumo de vapor (t/h)"],
  });

  return {
    Regeneradores,
    Sulfitacao,
    Caleacao,
    TrocadorCalor,
    Flash,
    FiltroRotativo,
    Decantador,
    FiltroPrensa,
    PeneiraRotativa,
    Evaporadores,
    Cozedores,
    SistemaEvaporadores: Evaporadores.SistemaEvaporadores,
    tempRegeneradores,
    tempTrocador: e.tempTrocador,
  };
}

/** Teor digitado (ºINPM) em fração. Tem de ser menor que o da corrente que a coluna esgota. */
const lerFundo = (corrente, inpm, limite) => {
  const fracao = inpm / 100;
  if (!(fracao >= 0 && fracao < limite)) {
    const maximo = (limite * 100).toFixed(2).replace(".", ",");
    throw new Error(
      `O etanol na ${corrente} precisa ser de 0 até menos de ${maximo} ºINPM.`,
    );
  }
  return fracao;
};

/** Destilaria: o caldo que não foi para a fábrica, mais o mel e o filtrado dela. */
export function simularDestilaria(e, Extracao, fabrica) {
  const ext = Extracao.Extração;
  const filtrado = fabrica.FiltroPrensa?.["Filtro Prensa"];

  const TanqueMistura = PrevDestLib.tanqMistura({
    // em m³/h: o tanque de mistura converte para t/h
    mCaldo:
      ext["Vazão de Caldo Misto (m³/h)"] -
      ext["Vazão de Caldo para a Fábrica (m³/h)"],
    bCaldo: ext["Brix do Caldo Misto (º)"],
    polCaldo: ext["Pol do Caldo Misto (º)"],
    mMel: fabrica.Cozedores?.Cozedores?.["Vazão de Mel Final"] || 0,
    bMel: e.brixMel,
    purMel: e.purezaMel,
    mFiltrado: filtrado?.["Vazão de Filtrado (ton/h)"] || 0,
    bFiltrado: filtrado?.["Brix do Filtrado (º)"] || 0,
    polFiltrado: e.polFiltrado,
  });
  const mosto = TanqueMistura["Tanque de Mistura"];

  const Fermentacao = PrevDestLib.calFermentacao({
    mMosto: mosto["Vazão do Mosto (ton/h)"],
    bMosto: mosto["ºBrix do Mosto"],
    purMosto: mosto["Pureza do Mosto (%)"],
  });
  const vinho = Fermentacao.Fermentacao;

  // As colunas trabalham em massa: ton/h e ºINPM, e não m³/h e ºGL
  const vazVinho = vinho["Vazão do Vinho Fermentado (ton/h)"];
  const etVinho = vinho["Vazão de Etanol Disponível (ton/h)"];
  const fracVinho = etVinho / vazVinho;
  const ColunaAA1 = PrevDestLib.colunaMN({
    nome: "Coluna AA1",
    vazIn: vazVinho,
    fracEtIn: fracVinho,
    ...COLUNA_AA1,
    fracEtFundo: lerFundo(
      "vinhaça",
      e.etanolVinhaca,
      Math.min(fracVinho, COLUNA_AA1.fracEtLiq),
    ),
  });

  // A flegma sai da AA1 e entra na B com o mesmo teor
  const { "S1 (ton/h)": S1, "S2 (ton/h)": S2 } = ColunaAA1["Coluna AA1"];
  const vazFlegma = S1 + S2;
  const etFlegma = S1 * COLUNA_AA1.fracEtTopo + S2 * COLUNA_AA1.fracEtLiq;
  const fracFlegma = vazFlegma > 0 ? etFlegma / vazFlegma : 0;

  const ColunaB = PrevDestLib.colunaB({
    vazIn: vazFlegma,
    fracEtIn: fracFlegma,
    ...COLUNA_B,
    fracEtFundo: lerFundo("flegmaça", e.etanolFlegmaca, fracFlegma),
    oleoFusel: OLEO_FUSEL,
    disponiAgric: e.disponibilidadeAgricola,
    disponiClima: e.disponibilidadeClimatica,
    disponiIndust: e.disponibilidadeIndustrial,
  });

  // Eficiência: parte do etanol do vinho que sai como hidratado
  const etAEHC = ColunaB["Coluna B"]["S1 (ton/h)"] * COLUNA_B.fracEtTopo;
  const Destilaria = {
    "Eficiência da Destilaria (%)":
      Math.round((etAEHC / etVinho) * 10000) / 100,
  };

  return { TanqueMistura, Fermentacao, ColunaAA1, ColunaB, Destilaria };
}

/** O campo da tela chega como texto, e em texto "65" + 1 dá "651". */
export function lerNumero(campo) {
  const valor = parseFloat(campo);
  if (Number.isNaN(valor)) {
    throw new Error("Há um campo vazio nos dados de entrada.");
  }
  return valor;
}

/** Campos do aquecimento do caldo, iguais em todas as telas. */
export const lerAquecimento = (dados) => ({
  tempRegeneradores: lerNumero(dados.tempRegeneradores),
  numRegeneradores: lerNumero(dados.numRegeneradores),
  fluidoRegeneradores: dados.fluidoRegeneradores,
  tempFluidoQuente: lerNumero(dados.tempFluidoQuente),
  tempTrocador: lerNumero(dados.tempTrocador),
});

/** Valores com que as telas abrem o aquecimento do caldo. */
export const AQUECIMENTO_PADRAO = {
  tempRegeneradores: 50, // ºC (Rein, p. 253)
  numRegeneradores: 4, // TCC, p. 93
  fluidoRegeneradores: "vinhaca",
  tempFluidoQuente: 85, // ºC (Rein, p. 253)
  tempTrocador: 105, // ºC (Hugot, p. 513; Rein, p. 251)
};

/** Converte os campos das telas de açúcar, etanol e mix nas entradas acima. */
export function lerFormulario(dados) {
  const n = (campo) => lerNumero(dados[campo]);
  return {
    toneladaCana: n("toneladaCana"),
    disponibilidadeAgricola: n("disponibilidadeAgricola"),
    disponibilidadeClimatica: n("disponibilidadeClimatica"),
    disponibilidadeIndustrial: n("disponibilidadeIndustrial"),
    umidadeBagaco: n("umidadeBagaço"),
    fibraCana: n("fibraCana"),
    extracaoMoenda: n("extracaoMoenda"),
    embebicaoFibra: n("embebicaoFibra"),
    brixCaldo: n("brixCaldoPrimario"),
    polCaldo: n("polCaldoPrimario"),
    ...(dados.modoEntradaFabrica === "mix"
      ? { mix: n("mixFabrica") }
      : { vazCaldoFab: n("vazaoCaldoPrimario") }),
    temperaturaCaldo: n("temperaturaCaldoPrimario"),
    ...lerAquecimento(dados),
    retencaoDecantador: n("retenDecant"),
    brixLodo: n("brixLodo"),
    polFiltrado: n("polFiltrado"),
    pressaoVapor: n("pressaoVapor"),
    tiposVapor: [1, 2, 3, 4, 5, 6].map((i) => dados[`seqEvaporador${i}`]),
    brixXarope: n("brixXarope"),
    polXarope: n("polXarope"),
    brixMel: n("brixMelF"),
    purezaMel: n("purezMelF"),
    // A tela de açúcar não tem a destilaria
    ...("etanolVinhaca" in dados && {
      etanolVinhaca: n("etanolVinhaca"),
      etanolFlegmaca: n("etanolFlegmaca"),
    }),
  };
}

// No cenário base do TCC, a pureza cai 1,2 ponto do caldo primário (83,2%) para
// o xarope (82,0%)
const QUEDA_DE_PUREZA = 1.2;

/** Pol do xarope que sai de um caldo primário com esse Brix e essa Pol. */
export const polDoXarope = (brixCaldo, polCaldo, brixXarope) =>
  (brixXarope * ((polCaldo / brixCaldo) * 100 - QUEDA_DE_PUREZA)) / 100;
