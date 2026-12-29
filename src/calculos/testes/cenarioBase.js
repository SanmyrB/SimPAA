export { FORMULARIO, SAFRA_FAIXAS, SAFRA_FIXOS } from "../cenarioBase.js";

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
