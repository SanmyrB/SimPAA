import { CALDEIRAS_PADRAO } from "./safra.js";
import { AQUECIMENTO_PADRAO } from "./simulacao.js";

// O cenário base do TCC: os valores com que as telas abrem preenchidas.
export const FORMULARIO = {
  ...AQUECIMENTO_PADRAO,
  toneladaCana: 15000,
  umidadeBagaço: 52.2,
  fibraCana: 12.29,
  extracaoMoenda: 96,
  embebicaoFibra: 250, // % da fibra
  disponibilidadeIndustrial: 100,
  disponibilidadeAgricola: 100,
  disponibilidadeClimatica: 100,
  brixCaldoPrimario: 17.08,
  polCaldoPrimario: 14.21,
  temperaturaCaldoPrimario: 27,
  modoEntradaFabrica: "mix",
  vazaoCaldoPrimario: 350,
  mixFabrica: 52,
  polCaldo: 16.11,
  brixLodo: 8,
  polFiltrado: 6.2,
  pressaoVapor: 1.5,
  polXarope: 53.3,
  brixXarope: 65,
  seqEvaporador1: "VE",
  seqEvaporador2: "V1",
  seqEvaporador3: "V2",
  seqEvaporador4: "V3",
  seqEvaporador5: "V4",
  seqEvaporador6: "Parado",
  brixMelF: 68.54,
  purezMelF: 53.35,
  retenDecant: 17,
  etanolVinhaca: 0.058, // °INPM
  etanolFlegmaca: 0.058, // °INPM
};

export const SAFRA_FIXOS = {
  ...AQUECIMENTO_PADRAO,
  extracaoMoenda: 96,
  embebicaoFibra: 250, // % da fibra
  temperaturaCaldo: 27,
  pressaoVapor: 1.5,
  brixXarope: 65,
  ...CALDEIRAS_PADRAO,
  etanolVinhaca: 0.058, // °INPM
  etanolFlegmaca: 0.058, // °INPM
  seqEvap1: "VE",
  seqEvap2: "V1",
  seqEvap3: "V2",
  seqEvap4: "V3",
  seqEvap5: "V4",
  seqEvap6: "Parado",
};

export const SAFRA_FAIXAS = {
  umidadeBagaco: { min: 50, max: 55 },
  fibraCana: { min: 12, max: 14.5 },
  disponibilidadeGeral: { min: 80, max: 100 },
  brixCaldoPrimario: { min: 14.25, max: 20 },
  polCaldoPrimario: { min: 11.25, max: 17 },
  brixLodo: { min: 7.2, max: 10.5 },
  polFiltrado: { min: 2.5, max: 9.5 },
  brixMelFinal: { min: 65.21, max: 75 },
  purezMelFinal: { min: 53, max: 64.83 },
  vazBagCal1: { min: 30, max: 45 },
  vazBagCal2: { min: 30, max: 45 },
};

/** Os dados com que o Planejamento de Safra abre. */
export const SAFRA_BASE = {
  meta: 2000000, // t de cana
  sorteio: 1,
  fixos: SAFRA_FIXOS,
  faixas: SAFRA_FAIXAS,
};

/** Um formulário só para a usina inteira: o do açúcar e do etanol, mais as caldeiras. */
export const USINA_BASE = {
  ...FORMULARIO,
  cinzaBagaco: 2,
  vazBagacoCald3: 46.35,
  excessoArCald3: 40,
  retornoCondensadoCald3: 75,
  tempAguaAlimCald3: 105,
  pressaoVaporCald3: 22,
  tempSupCald3: 307,
  tempGasesCald3: 250,
  purgaCald3: 5,
  vazBagacoCald4: 75.7,
  excessoArCald4: 30,
  retornoCondensadoCald4: 75,
  tempAguaAlimCald4: 105,
  pressaoVaporCald4: 42,
  tempSupCald4: 400,
  tempGasesCald4: 180,
  purgaCald4: 3,
};
