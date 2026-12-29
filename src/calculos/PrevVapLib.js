/**
 * Poder calorífico do bagaço, com as fórmulas de Rein (eq. 27.1 e 27.2, p. 711
 * e 712; a 27.1 é a 28.3, p. 768). Foram medidas em bagaço, com erro de 2%.
 *
 * @param {number} umidade_pct
 * @param {number} cinzas_pct % do bagaço úmido (Rein: de 1,8 a 11)
 * @param {number} brix_pct sólidos do caldo que ficaram no bagaço, % do úmido
 */
export function calPoderesCalorificos({
  umidade_pct,
  cinzas_pct = 2,
  brix_pct = 2,
}) {
  if (!(umidade_pct >= 0 && umidade_pct <= 60 && cinzas_pct >= 0 && cinzas_pct <= 15)) {
    throw new Error(
      "Confira o bagaço das caldeiras: umidade de 0 a 60% e cinza de 0 a 15%.",
    );
  }
  const pcsUmido_MJ_kg =
    (196.05 * (100 - umidade_pct - cinzas_pct) - 31.15 * brix_pct) / 1000;
  const pciUmido_MJ_kg =
    (18260 - 207.01 * umidade_pct - 182.6 * cinzas_pct - 31.14 * brix_pct) /
    1000;

  // Os mesmos valores por kg de bagaço seco, sem a água para evaporar
  const umidade = umidade_pct / 100;
  const pcsSeco_kj_kg = (pcsUmido_MJ_kg * 1000) / (1 - umidade);
  const pciSeco_kj_kg =
    ((pciUmido_MJ_kg + 2.442 * umidade) * 1000) / (1 - umidade);

  return {
    pcsSeco_kj_kg,
    pciSeco_kj_kg,
    pcsUmido_MJ_kg,
    pciUmido_MJ_kg,
  };
}

/** efiCaldeira: sobre o PCS, como em calEficienciaCaldeira. */
export function calVaporEletricidade({
  umidade_pct,
  cinzas_pct,
  brix_pct,
  vazBagaco,
  efiCaldeira,
  DELTA_H_MJ_KG,
  efiEletricaCogeracao = 0.24,
  efiEletricaCondensacao = 0.3,
}) {
  const { pcsUmido_MJ_kg } = calPoderesCalorificos({
    umidade_pct,
    cinzas_pct,
    brix_pct,
  });
  const vazBagaco_kg_s = (vazBagaco * 1000) / 3600;
  const energiaCombustivel = vazBagaco_kg_s * pcsUmido_MJ_kg;
  const energiaVapor = energiaCombustivel * (efiCaldeira / 100);
  const vazaoVapor_kg_s = energiaVapor / DELTA_H_MJ_KG;

  const potEletricaCogeracao = energiaVapor * efiEletricaCogeracao;
  const potEletricaCondensacao = energiaVapor * efiEletricaCondensacao;

  const kwhEletricaCogeracao = potEletricaCogeracao * (1000 / vazBagaco);
  const kwhEletricaCondensacao = potEletricaCondensacao * (1000 / vazBagaco);

  return {
    Caldeira: {
      vazaoVapor_kg_s,
      potEletricaCogeracao,
      potEletricaCondensacao,
      kwhEletricaCogeracao,
      kwhEletricaCondensacao,
    },
  };
}

const _P_GRID = [20, 40, 60, 80];
const _T_GRID = [300, 350, 400, 450, 500];
const _H_TABLE = [
  [3024, 3137, 3249, 3358, 3468], // 20 bar
  [2962, 3093, 3215, 3330, 3445], // 40 bar
  [2886, 3043, 3178, 3302, 3418], // 60 bar
  [2787, 2988, 3139, 3272, 3400], // 80 bar
];

function _lerp(a, b, t) {
  return a + t * (b - a);
}

function _localizar(grid, v) {
  if (v <= grid[0]) return [0, 0];
  if (v >= grid[grid.length - 1]) return [grid.length - 2, 1];
  for (let i = 0; i < grid.length - 1; i++) {
    if (v <= grid[i + 1]) return [i, (v - grid[i]) / (grid[i + 1] - grid[i])];
  }
  return [grid.length - 2, 1];
}

function _hSup(P_bar, T_C) {
  const [iP, fP] = _localizar(_P_GRID, P_bar);
  const [iT, fT] = _localizar(_T_GRID, T_C);
  const h00 = _H_TABLE[iP][iT];
  const h01 = _H_TABLE[iP][iT + 1] ?? h00;
  const h10 = _H_TABLE[iP + 1]?.[iT] ?? h00;
  const h11 = _H_TABLE[iP + 1]?.[iT + 1] ?? h10;
  return _lerp(_lerp(h00, h01, fT), _lerp(h10, h11, fT), fP);
}

function _Tsat(P_bar) {
  return 62.9 + 50.8 * Math.log(P_bar);
}

export function calEntalpiasVapor({ P_vapor_bar, T_sup_C, T_agua_alim_C }) {
  const T_sat_C = _Tsat(P_vapor_bar);

  // Entalpia do vapor superaquecido via interpolação bilinear da tabela IAPWS-IF97
  const h_sup_kj_kg = _hSup(P_vapor_bar, T_sup_C);

  // Entalpia da água de alimentação sub-resfriada
  // h_f ≈ 4.187 × T  (válido para T < 150 °C e P < 100 bar)
  const h_agua_alim_kj_kg = 4.187 * T_agua_alim_C;

  const DELTA_H_MJ_KG = (h_sup_kj_kg - h_agua_alim_kj_kg) / 1000;

  return { T_sat_C, h_sup_kj_kg, h_agua_alim_kj_kg, DELTA_H_MJ_KG };
}

// Perdas que quase não dependem dos dados da tela, em % do PCS (Rein, Tabela 27.6)
const PERDAS_FIXAS = {
  perda_umidade_ar_pct: 0.13,
  perda_inqueimados_pct: 2.62, // 2,51 de carbono e 0,11 de CO
  perda_radiacao_pct: 0.47,
  perda_outras_pct: 1,
};

/**
 * Eficiência pelo método indireto de Rein (p. 716 e 717): 100% menos as perdas,
 * todas em % do PCS. A água do bagaço e a que o hidrogênio forma são a maior.
 */
export function calEficienciaCaldeira({
  umidade_pct,
  cinzas_pct = 2,
  brix_pct = 2,
  T_gases_C,
  excesso_ar_pct,
  T_ar_entrada_C = 25,
}) {
  if (!(T_gases_C >= 100 && T_gases_C <= 400 && excesso_ar_pct >= 0 && excesso_ar_pct <= 150)) {
    throw new Error(
      "Confira a combustão das caldeiras: gases de 100 a 400 °C e excesso de ar de 0 a 150%.",
    );
  }
  const PC = calPoderesCalorificos({ umidade_pct, cinzas_pct, brix_pct });
  const pcs_kj_kg = PC.pcsUmido_MJ_kg * 1000;

  // Composição por kg de bagaço úmido (Rein, Tabela 27.1)
  const combustivel = 1 - (umidade_pct + cinzas_pct) / 100;
  const C = 0.4789 * combustivel;
  const H = 0.0592 * combustivel;
  const S = 0.0005 * combustivel;
  const O = 0.4581 * combustivel;

  // Ar e gases, em kg por kg de bagaço (Rein, Tabela 27.4)
  const lambda = 1 + excesso_ar_pct / 100;
  const O2_pct = 21 * (1 - 1 / lambda);
  const ar = (((C * 32) / 12 + H * 8 + S - O) / 0.2315) * lambda;
  const agua = umidade_pct / 100 + 9 * H;
  const gasSeco = combustivel + ar - 9 * H;

  // Calor do gás seco e entalpia da água, em kJ/kg (Rein, Tabela 27.7)
  const x = excesso_ar_pct;
  const k1 = -1.86e-9 * x ** 2 - 5.7e-7 * x + 1.4104e-4;
  const k2 = -1.45e-6 * x ** 2 + 4.3002e-4 * x + 0.9332776;
  const calorGas = (T) => (k1 * T + k2) * T;
  const h_agua_gases = 0.00026 * T_gases_C ** 2 + 1.84762 * T_gases_C + 2498.95;

  const perdas = {
    perda_umidade_pct:
      ((agua * (h_agua_gases - 4.187 * T_ar_entrada_C)) / pcs_kj_kg) * 100,
    perda_gas_seco_pct:
      ((gasSeco * (calorGas(T_gases_C) - calorGas(T_ar_entrada_C))) /
        pcs_kj_kg) *
      100,
    ...PERDAS_FIXAS,
  };
  const efiCaldeira_pct =
    100 - Object.values(perdas).reduce((soma, perda) => soma + perda, 0);

  return {
    efiCaldeira_pct,
    efiCaldeiraPCI_pct:
      (efiCaldeira_pct * PC.pcsUmido_MJ_kg) / PC.pciUmido_MJ_kg,
    ...perdas,
    lambda,
    O2_pct,
  };
}

export function balancaoVapor({
  vazaoVapor_kg_s,
  purga_pct,
  retorno_condensado_pct = 75,
  T_condensado_C = 90,
  T_makeup_C = 25,
  P_vapor_bar,
}) {
  const purga = purga_pct / 100;
  const retorno = retorno_condensado_pct / 100;

  // Vazões resultantes
  const vazaoPurga_kg_s = vazaoVapor_kg_s * purga;
  const vazaoVaporProcesso_kg_s = vazaoVapor_kg_s * (1 - purga);

  // Temperatura efetiva da água de alimentação
  // = mistura de condensado retornado + água de makeup
  const f_cond = retorno * (1 - purga);
  const T_agua_alim_real_C =
    f_cond * T_condensado_C + (1 - f_cond) * T_makeup_C;

  // Energia perdida com a purga (kW)
  // Purga sai como líquido saturado → h_purga ≈ 4.187 × T_sat
  const h_purga_kj_kg = 4.187 * _Tsat(P_vapor_bar);
  const energia_purga_kW = vazaoPurga_kg_s * h_purga_kj_kg;

  const vazaoAguaAlimentacao_kg_s = vazaoVaporProcesso_kg_s + vazaoPurga_kg_s;
  // se preferir usar o vapor total em vez do "processo":
  // const vazaoAguaAlimentacao_kg_s = vazaoVapor_kg_s + vazaoPurga_kg_s;
  const vazaoReposicao_kg_s =
    (1 - retorno) * vazaoVaporProcesso_kg_s + vazaoPurga_kg_s;

  return {
    vazaoVaporProcesso_kg_s,
    vazaoPurga_kg_s,
    vazaoAguaAlimentacao_kg_s, // ← nova
    vazaoReposicao_kg_s, // ← nova
    T_agua_alim_real_C,
    energia_purga_kW,
  };
}

export function simularCaldeira({
  // Combustível
  umidade_pct,
  cinzas_pct,
  brix_pct,
  vazBagaco,
  // Ciclo a vapor
  P_vapor_bar,
  T_sup_C,
  T_agua_alim_C,
  // Combustão
  T_gases_C,
  excesso_ar_pct,
  // Balanço de vapor
  purga_pct,
  retorno_condensado_pct = 75,
  T_condensado_C = 90,
  T_makeup_C = 25,
  // Geração elétrica
  efiEletricaCogeracao = 0.24,
  efiEletricaCondensacao = 0.3,
}) {
  // 1. Entalpias → DELTA_H calculado internamente
  const Entalpias = calEntalpiasVapor({ P_vapor_bar, T_sup_C, T_agua_alim_C });

  // 2. Eficiência da caldeira, pelas perdas
  const bagaco = { umidade_pct, cinzas_pct, brix_pct };
  const Eficiencia = calEficienciaCaldeira({
    ...bagaco,
    T_gases_C,
    excesso_ar_pct,
  });

  // 3. Vapor e eletricidade com parâmetros calculados
  const { Caldeira: CaldeiraBase } = calVaporEletricidade({
    ...bagaco,
    vazBagaco,
    efiCaldeira: Eficiencia.efiCaldeira_pct,
    DELTA_H_MJ_KG: Entalpias.DELTA_H_MJ_KG,
    efiEletricaCogeracao,
    efiEletricaCondensacao,
  });

  // 4. Balanço de vapor com purga e condensado
  const Balanco = balancaoVapor({
    vazaoVapor_kg_s: CaldeiraBase.vazaoVapor_kg_s,
    purga_pct,
    retorno_condensado_pct,
    T_condensado_C,
    T_makeup_C,
    P_vapor_bar,
  });

  return {
    Entalpias,
    Eficiencia,
    Caldeira: {
      ...CaldeiraBase,
      vazaoVaporProcesso_kg_s: Balanco.vazaoVaporProcesso_kg_s,
      vazaoPurga_kg_s: Balanco.vazaoPurga_kg_s,
      energia_purga_kW: Balanco.energia_purga_kW,
      vazaoAguaAlimentacao_kg_s: Balanco.vazaoAguaAlimentacao_kg_s,
    },
    T_agua_alim_real_C: Balanco.T_agua_alim_real_C,
  };
}
