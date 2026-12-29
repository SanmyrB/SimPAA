export { FORMULARIO, SAFRA_FAIXAS, SAFRA_FIXOS } from "../cenarioBase.js";
export { sorteioFixo } from "../safra.js";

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
