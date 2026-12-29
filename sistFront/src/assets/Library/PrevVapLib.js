export function calPoderesCalorificos({
  umidade_pct,
  C = 44.6,
  H = 5.8,
  O = 44.5,
  S = 0.1,
  cinzas_pct = 0.6,
}) {
  const pcsSeco_kj_kg = 338 * C + 1442 * (H - O / 8) + 94 * S;
  const pciSeco_kj_kg = pcsSeco_kj_kg - 2442 * 9 * (H / 100);

  const umidade = umidade_pct / 100;
  const cinzas = cinzas_pct / 100;

  const pcsUmido_MJ_kg = (pcsSeco_kj_kg / 1000) * (1 - umidade - cinzas);
  const pciUmido_MJ_kg =
    (pciSeco_kj_kg / 1000) * (1 - umidade - cinzas) - 2.442 * umidade;

  return {
    pcsSeco_kj_kg,
    pciSeco_kj_kg,
    pcsUmido_MJ_kg,
    pciUmido_MJ_kg,
  };
}

export function calVaporEletricidade({
  umidade_pct,
  cinzas_pct = 0.6,
  vazBagaco,
  efiCaldeira,
  DELTA_H_MJ_KG,
  efiEletricaCogeracao = 0.24,
  efiEletricaCondensacao = 0.3,
}) {
  const { pciUmido_MJ_kg } = calPoderesCalorificos({ umidade_pct, cinzas_pct });
  const vazBagaco_kg_s = (vazBagaco * 1000) / 3600;
  const energiaCombustivel = vazBagaco_kg_s * pciUmido_MJ_kg;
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

export function calEficienciaSiegert({
  T_gases_C,
  excesso_ar_pct,
  T_ar_entrada_C = 25,
  perda_inqueimados_pct = 1.5,
  perda_rad_conv_pct = 1.0,
}) {
  const lambda = 1 + excesso_ar_pct / 100;

  const O2_pct = 21 * (1 - 1 / lambda);

  const A2 = 0.68;

  // Perda por gases de exaustão — fórmula de Siegert
  const q_exaustao_pct = ((T_gases_C - T_ar_entrada_C) * A2) / (21 - O2_pct);

  console.log(q_exaustao_pct);

  const efiCaldeira_pct =
    100 - q_exaustao_pct - perda_inqueimados_pct - perda_rad_conv_pct;

  return {
    lambda,
    O2_pct,
    q_exaustao_pct,
    perda_inqueimados_pct,
    perda_rad_conv_pct,
    efiCaldeira_pct,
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
  cinzas_pct = 0.6,
  vazBagaco,
  // Ciclo a vapor
  P_vapor_bar,
  T_sup_C,
  T_agua_alim_C,
  // Combustão (Siegert)
  T_gases_C,
  excesso_ar_pct,
  T_ar_entrada_C = 25,
  perda_inqueimados_pct = 1.5,
  perda_rad_conv_pct = 1.0,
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

  // 2. Eficiência da caldeira calculada por Siegert
  const Siegert = calEficienciaSiegert({
    T_gases_C,
    excesso_ar_pct,
    T_ar_entrada_C,
    perda_inqueimados_pct,
    perda_rad_conv_pct,
  });

  // 3. Vapor e eletricidade com parâmetros calculados
  const { Caldeira: CaldeiraBase } = calVaporEletricidade({
    umidade_pct,
    cinzas_pct,
    vazBagaco,
    efiCaldeira: Siegert.efiCaldeira_pct,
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

  console.log(Balanco.vazaoAguaAlimentacao_kg_s);

  return {
    Entalpias,
    Siegert,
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
