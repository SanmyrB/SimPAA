import { CALDEIRAS_PADRAO } from "../safra.js";
import { AQUECIMENTO_PADRAO } from "../simulacao.js";

// Valores que as telas abrem preenchidas: o cenário base do TCC.
export const FORMULARIO = {
  ...AQUECIMENTO_PADRAO,
  toneladaCana: 15000,
  umidadeBagaço: 52.2,
  fibraCana: 12.29,
  extracaoMoenda: 96,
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
  temperaturaCaldo: 27,
  pressaoVapor: 1.5,
  brixXarope: 65,
  efiCaldeira: 82,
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
  polXarope: { min: 40.31, max: 55.35 },
  brixMelFinal: { min: 65.21, max: 75 },
  purezMelFinal: { min: 53, max: 64.83 },
  vazBagCal1: { min: 30, max: 45 },
  vazBagCal2: { min: 30, max: 45 },
};

export const CALDEIRAS = {
  caldeira1: {
    umidade_pct: 52.2,
    vazBagaco: 46.35,
    P_vapor_bar: 22,
    T_sup_C: 307,
    T_agua_alim_C: 105,
    T_gases_C: 250,
    excesso_ar_pct: 40,
    purga_pct: 5,
    retorno_condensado_pct: 75,
  },
  caldeira2: {
    umidade_pct: 52.2,
    vazBagaco: 75.7,
    P_vapor_bar: 42,
    T_sup_C: 400,
    T_agua_alim_C: 105,
    T_gases_C: 180,
    excesso_ar_pct: 30,
    purga_pct: 3,
    retorno_condensado_pct: 75,
  },
};

/** Sorteio com semente (mulberry32): a mesma semente dá sempre a mesma safra. */
export const sorteioFixo = (semente) => () => {
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
