const roundTo = (v, n = 2) => {
  return Math.round((v + Number.EPSILON) * Math.pow(10, n)) / Math.pow(10, n);
};

const isArray = (a) => Array.isArray(a);

const interp1d = (xArr, yArr, x) => {
  const interp = (xi) => {
    if (xi <= xArr[0]) return yArr[0];
    if (xi >= xArr[xArr.length - 1]) return yArr[yArr.length - 1];
    let i = 0;
    while (xArr[i + 1] < xi) i++;
    const x0 = xArr[i],
      x1 = xArr[i + 1];
    const y0 = yArr[i],
      y1 = yArr[i + 1];
    const t = (xi - x0) / (x1 - x0);
    return y0 + t * (y1 - y0);
  };
  if (Array.isArray(x)) return x.map(interp);
  return interp(x);
};

/**
 * Transforma todas as vazões em ton/h dividindo por 1000
 * @param {number[]} lista_original
 * @returns {number[]}
 */
export function dividirListaPorMil(lista_original) {
  if (!isArray(lista_original))
    throw new TypeError("A entrada deve ser uma lista.");
  return lista_original.map((item) => roundTo(item / 1000, 2));
}

/**
 * Arredonda uma lista para 2 casas decimais
 * @param {number[]} lista_original
 * @returns {number[]}
 */
export function arredondaLista(lista_original) {
  if (!isArray(lista_original))
    throw new TypeError("A entrada deve ser uma lista.");
  return lista_original.map((item) => roundTo(item, 2));
}

/**
 * Converte m.c.a para kgf/cm² (multiplica por 0.01)
 * @param {number[]} lista_original
 * @returns {number[]}
 */
export function mcaParaKgf(lista_original) {
  if (!isArray(lista_original))
    throw new TypeError("A entrada deve ser uma lista.");
  return lista_original.map((item) => item * 0.01);
}

/**
 * Converte bar para kgf/cm²
 * @param {number[]} lista_original
 * @returns {number[]}
 */
export function barParaKgf(lista_original) {
  if (!isArray(lista_original))
    throw new TypeError("A entrada deve ser uma lista.");
  return lista_original.map((item) => item * 1.01972);
}

/**
 * Cálculo de moenda (versão JS)
 * Aceita `vazCaldoFab` (m³/h) OU `mix` (%) para definir a parcela de caldo
 * enviada à fábrica de açúcar. Forneça apenas um dos dois.
 */
export function calcularMoenda({
  ton_cana_dia,
  disponi_agric,
  disponi_clim,
  disponi_indust,
  extra_terno = 0.7,
  extracao = 96, // % dos sólidos da cana que vão para o caldo (Rein, p. 154)
  embebi_fibra = 250, // % da fibra (TCC, eq. 4)
  agua_fibra = 25, // % da fibra: água presa a ela, que não é caldo (Rein, p. 44)
  umid_bag,
  brix_prim,
  pol_prim,
  fibra_cana,
  vazCaldoFab,
  mix,
}) {
  const disponi_list = [disponi_clim, disponi_indust, disponi_agric];
  const disponi = Math.min(...disponi_list) / 100;
  const disponi_h = disponi * 24;
  const tch = ton_cana_dia / (24 * disponi);

  const vaz_fibra = tch * (fibra_cana / 100);
  const vaz_embebi = vaz_fibra * (embebi_fibra / 100);

  // O caldo da cana é o que não é fibra nem água presa a ela. Os sólidos que a
  // moenda não extrai ficam no bagaço, com a fibra e a água (Hugot, p. 948 e 950).
  const vaz_caldo_cana = tch - vaz_fibra * (1 + agua_fibra / 100);
  const solidos_bagac =
    vaz_caldo_cana * (brix_prim / 100) * (1 - extracao / 100);
  const vaz_bagac = (vaz_fibra + solidos_bagac) / (1 - umid_bag / 100);

  const vaz_caldo_1 = tch * extra_terno;
  const vaz_caldo_26 = tch + vaz_embebi - vaz_caldo_1 - vaz_bagac;

  const vaz_caldo_misto = vaz_caldo_1 + vaz_caldo_26;
  const purez_prim = (pol_prim / brix_prim) * 100;

  // O Brix e a Pol digitados são do caldo primário, ainda sem água. A moenda
  // extrai parte dos sólidos da cana, e a embebição só dilui o caldo misto.
  const diluicao = (vaz_caldo_cana * (extracao / 100)) / vaz_caldo_misto;
  const brix_misto = brix_prim * diluicao;
  const pol_misto = pol_prim * diluicao;

  const dens_misto =
    0.000028 * Math.pow(brix_misto, 2) + (0.002951 * brix_misto + 1.01037);
  const vaz_caldo_misto_m = vaz_caldo_misto / dens_misto; // t/h ÷ t/m³ = m³/h

  // Resolver vazão e mix com base no modo de entrada
  let vazCaldoFab_resolvido;
  let mix_resolvido;
  if (mix != null) {
    mix_resolvido = mix;
    vazCaldoFab_resolvido = (mix / 100) * vaz_caldo_misto_m;
  } else {
    vazCaldoFab_resolvido = vazCaldoFab;
    mix_resolvido = (vazCaldoFab / vaz_caldo_misto_m) * 100;
  }

  const resultados = {
    Extração: {
      "Tonelada de Cana por hora": roundTo(tch, 2),
      "Disponibilidade Geral (h)": roundTo(disponi_h, 2),
      "Vazão de Bagaço (ton/h)": roundTo(vaz_bagac, 2),
      "Vazão de Caldo Misto (ton/h)": roundTo(vaz_caldo_misto, 2),
      "Vazão de Caldo Misto (m³/h)": roundTo(vaz_caldo_misto_m, 2),
      "Brix do Caldo Misto (º)": brix_misto,
      "Pol do Caldo Misto (º)": pol_misto,
      "Densidade do Caldo Misto": roundTo(dens_misto, 2),
      "Pureza do Caldo Primário (%)": roundTo(purez_prim, 2),
      "Embebição (%)": roundTo(embebi_fibra, 2),
      "Vazão de Água de Embebição (ton/h)": roundTo(vaz_embebi, 2),
      "Vazão de Caldo para a Fábrica (m³/h)": roundTo(vazCaldoFab_resolvido, 2),
      "Vazão de Caldo para a Fábrica (ton/h)": roundTo(
        vazCaldoFab_resolvido * dens_misto,
        2,
      ),
      "Mix p/ Açúcar (%)": roundTo(mix_resolvido, 2),
    },
  };

  return resultados;
}

// Calor latente do vapor saturado, em kcal/kg (Hugot)
const calorLatente = (temp) => 607 - 0.7 * temp;

/**
 * Vapor, em kg/h, para dar `carga` (kcal/h). A perda de 5% para o ambiente
 * aumenta o consumo (Hugot, vol. 1, p. 504 e 512).
 */
export const consumoVapor = (carga, tempVapor) =>
  carga / (calorLatente(tempVapor) * 0.95);

/**
 * Cálculo de aquecimento/trocador
 */
export function calcularAquecimento({
  nome,
  paralelo = nome === "Aquecedor",
  num_equip = nome == "Aquecedor" ? 6 : 8,
  temp_entrada,
  temp_aque = nome == "Aquecedor" ? 75 : 102,
  dint = 0.0366,
  quant_passe = nome == "Aquecedor" ? 2 : 6,
  tubos = nome == "Aquecedor" ? 22 : 62,
  comp_tubo = nome == "Aquecedor" ? 5.185 : 4.4,
  brix,
  vaz_entrada,
}) {
  const valor_pi = Math.PI;

  // =========================================================
  // PROPRIEDADES DO CALDO
  // =========================================================
  // kcal/kg°C
  const cp = Math.max(0.55, 1 - 0.006 * brix);

  // kg/m³
  const dens =
    (0.000028 * Math.pow(brix, 2) + 0.002951 * brix + 1.01037) * 1000;

  // =========================================================
  // GEOMETRIA
  // =========================================================
  const area_escoamento = ((valor_pi * Math.pow(dint, 2)) / 4) * tubos;

  const area_troca = valor_pi * dint * tubos * quant_passe * comp_tubo;

  // =========================================================
  // VAZÕES
  // =========================================================
  const vaz_entrada_kg_h = vaz_entrada * 1000;

  const vaz_entrada_m3_s = vaz_entrada_kg_h / 3600 / dens;

  // =========================================================
  // MODO PARALELO
  // =========================================================
  if (paralelo) {
    const vaz_each_kg_h = vaz_entrada_kg_h / num_equip;

    const vaz_each_m3_s = vaz_each_kg_h / 3600 / dens;

    const vel_each = vaz_each_m3_s / area_escoamento;

    // =====================================================
    // COEFICIENTE TÉRMICO EMPÍRICO
    // =====================================================
    const coef = temp_aque * (5 + vel_each);

    const expoente = (-coef * area_troca) / (vaz_each_kg_h * cp);

    const temp_saida_unit =
      temp_aque - (temp_aque - temp_entrada) * Math.exp(expoente);

    // =====================================================
    // PERDA DE CARGA INDIVIDUAL
    // =====================================================
    const perda_unit_mca =
      (0.0025 * Math.pow(vel_each, 2) * quant_passe * (comp_tubo + 1)) / dint;

    const perda_unit_kgf = parseFloat(mcaParaKgf([perda_unit_mca])[0]).toFixed(
      4,
    );

    // =====================================================
    // CARGA TÉRMICA REAL
    // kcal/h
    // =====================================================
    const carga_termica_kcal_h =
      vaz_entrada_kg_h * cp * (temp_saida_unit - temp_entrada);

    // =====================================================
    // CONSUMO DE VAPOR
    // kg/h
    // =====================================================
    const consumo_vapor_kg_h = consumoVapor(carga_termica_kcal_h, temp_aque);

    // =====================================================
    // ARRAYS
    // =====================================================
    const tempsPorUnidade = Array.from({ length: num_equip }, () =>
      roundTo(temp_saida_unit, 2),
    );

    const perdasPorUnidade = Array.from(
      { length: num_equip },
      () => perda_unit_kgf,
    );

    return {
      [`${nome}`]: {
        "Lista de Temperaturas (ºC)": [
          roundTo(temp_entrada, 2),
          roundTo(temp_saida_unit, 2),
        ],

        "Lista de Temperaturas por Unidade (ºC)": tempsPorUnidade,

        "Lista de Perdas por Unidade (kgf/cm²)": perdasPorUnidade,

        "Velocidade por Unidade (m/s)": vel_each.toFixed(2),

        "Carga térmica (10^6 kcal/h)": (carga_termica_kcal_h / 1e6).toFixed(2),

        "Consumo de vapor (t/h)": (consumo_vapor_kg_h / 1000).toFixed(2),
      },
    };
  }

  // =========================================================
  // MODO SÉRIE
  // =========================================================
  const vel = vaz_entrada_m3_s / area_escoamento;

  const temperaturas = [temp_entrada];

  // =========================================================
  // PERDAS
  // =========================================================
  const perdas_individuais = [];
  const perdas_acumuladas = [0];

  for (let i = 0; i < num_equip; i++) {
    // =====================================================
    // MODELO TÉRMICO
    // =====================================================
    const coef = temp_aque * (5 + vel);

    const expoente = (-coef * area_troca) / (vaz_entrada_kg_h * cp);

    const temp_saida =
      temp_aque -
      (temp_aque - temperaturas[temperaturas.length - 1]) * Math.exp(expoente);

    temperaturas.push(temp_saida);

    // =====================================================
    // PERDA INDIVIDUAL
    // =====================================================
    const perda_individual_mca =
      (0.0025 * Math.pow(vel, 2) * quant_passe * (comp_tubo + 1)) / dint;

    perdas_individuais.push(perda_individual_mca);

    // =====================================================
    // PERDA ACUMULADA
    // =====================================================
    const perda_total =
      perdas_acumuladas[perdas_acumuladas.length - 1] + perda_individual_mca;

    perdas_acumuladas.push(perda_total);
  }

  // =========================================================
  // CARGA TÉRMICA
  // =========================================================
  const carga_termica_kcal_h =
    vaz_entrada_kg_h *
    cp *
    (temperaturas[temperaturas.length - 1] - temp_entrada);

  // =========================================================
  // CONSUMO DE VAPOR
  // =========================================================
  const consumo_vapor_kg_h = consumoVapor(carga_termica_kcal_h, temp_aque);

  // =========================================================
  // FORMATOS
  // =========================================================
  const temperaturasRound = arredondaLista(temperaturas);

  const perdasIndKg = perdas_individuais.map((perda) =>
    parseFloat(mcaParaKgf([perda])[0]).toFixed(4),
  );

  const perdasAcumKg = perdas_acumuladas.map((perda) =>
    parseFloat(mcaParaKgf([perda])[0]).toFixed(4),
  );

  return {
    [`${nome}`]: {
      "Lista de Temperaturas (ºC)": temperaturasRound,

      // =====================================================
      // AGORA SEPARADAS
      // =====================================================
      "Lista de Perdas Individuais (kgf/cm²)": perdasIndKg,

      "Lista de Perdas Acumuladas (kgf/cm²)": perdasAcumKg,

      "Velocidade (m/s)": vel.toFixed(2),

      // =====================================================
      // OUTPUTS TERMODINÂMICOS CORRETOS
      // =====================================================
      "Carga térmica (10^6 kcal/h)": (carga_termica_kcal_h / 1e6).toFixed(2),

      "Consumo de vapor (t/h)": (consumo_vapor_kg_h / 1000).toFixed(2),
    },
  };
}
/**
 * Sulfitacão
 */
export function calcularSulfitacao(
  vaz_entrada,
  s_tonc = 250,
  mm_s = 32.065,
  mm_oxig = 32,
) {
  const vaz_s_g = vaz_entrada * s_tonc;
  const vaz_s_mol = vaz_s_g / mm_s;
  const vaz_oxig_mol = vaz_s_mol;
  const vaz_oxig_g = vaz_oxig_mol * mm_oxig;

  const vaz_s_kg = vaz_s_g / 1000;
  const vaz_oxig_kg = vaz_oxig_g / 1000;

  return {
    Sulfitacao: {
      "Vazão de Enxofre (kg/h)": vaz_s_kg,
      "Vazão de Oxigênio (kg/h)": vaz_oxig_kg,
    },
  };
}

/**
 * Caleação
 */
export function calcularBrixPosCaleacao(
  vaz_caldo_ton_h, // Vazão de caldo na entrada (kg/h)
  brix_entrada, // °Brix do caldo antes da caleação
  vaz_cana_tph, // Vazão de cana (t/h)
  dosagem_cal_gpt = 650, // g de cal por tonelada de cana
) {
  // 1) Cálculo da vazão de cal (kg/h)
  const dosagem_cal_kgpt = dosagem_cal_gpt / 1000;
  const vaz_cal_kg = vaz_cana_tph * dosagem_cal_kgpt;

  // 2) Parâmetros do leite de cal (7 °Baumé)
  const baume = 7;
  const dens_rel = 145 / (145 - baume);
  const fracao_cal = (dens_rel - 1) / dens_rel; //

  // 3) Vazão de água do leite de cal (kg/h)
  const vaz_total_leite_cal = vaz_cal_kg / fracao_cal;
  const vaz_agua_kg = vaz_total_leite_cal - vaz_cal_kg;

  const vaz_caldo_kg_h = vaz_caldo_ton_h * 1000;

  // 4) Massa de sólidos solúveis (constante)
  const massa_solidos = vaz_caldo_kg_h * (brix_entrada / 100);

  // 5) Vazão total após caleação
  const vaz_saida_kg_h = vaz_caldo_kg_h + vaz_agua_kg + vaz_cal_kg;

  // 6) °Brix após diluição
  const brix_saida = (massa_solidos / vaz_saida_kg_h) * 100;

  return {
    Caleacao: {
      "Brix Saída (°Bx)": Number(brix_saida.toFixed(2)),
      "Vazão Caldo Saída (kg/h)": Number(vaz_saida_kg_h.toFixed(2)),
      "Vazão de Cal (kg/h)": Number(vaz_cal_kg.toFixed(2)),
      "Vazão de Água (kg/h)": Number(vaz_agua_kg.toFixed(2)),
    },
  };
}

/**
 * Balão Flash
 */
export function calcularBalaoFlash(
  vaz_entrada,
  brix,
  temp_tc,
  temp_said_balao_flash = 99,
) {
  let vaz_saida, brix_flash, dens_flash, vaz_saida_m;

  if (temp_tc > temp_said_balao_flash) {
    const Cp = 1 - 0.006 * brix;
    const agua_evap_bflash =
      (vaz_entrada * Cp * (temp_tc - temp_said_balao_flash)) /
      calorLatente(temp_said_balao_flash);
    vaz_saida = vaz_entrada - agua_evap_bflash;
    brix_flash = (brix * vaz_entrada) / vaz_saida;
    dens_flash =
      0.000028 * Math.pow(brix_flash, 2) + 0.002951 * brix_flash + 1.01037;
    vaz_saida_m = vaz_saida / dens_flash;
  } else {
    vaz_saida = vaz_entrada;
    brix_flash = brix;
    dens_flash =
      0.000028 * Math.pow(brix_flash, 2) + 0.002951 * brix_flash + 1.01037;
    vaz_saida_m = vaz_saida / dens_flash;
  }

  return {
    "Balao Flash": {
      "Vazão de Saída do Balão Flash (ton/h)": vaz_saida,
      "Vazão de Saída do Balão Flash (m³/h)": vaz_saida_m,
      "Brix de Saída do Balão Flash (º)": brix_flash,
    },
  };
}

/**
 * Filtro Rotativo
 */
export function calcularFiltroRotativo(vaz_entrada, brix_entrada) {
  const vaz_saida_fr = vaz_entrada * 0.95;
  const brix_fr = (brix_entrada * vaz_entrada) / vaz_saida_fr;
  const dens_fr =
    0.000028 * Math.pow(brix_fr, 2) + 0.002951 * brix_fr + 1.01037;
  const vaz_fr_m = vaz_saida_fr / dens_fr;

  return {
    "Filtro Rotativo": {
      "Vazão de Saída do Filtro Rotativo (ton/h)": vaz_saida_fr,
      "Vazão de Saída do Filtro Rotativo (m³/h)": vaz_fr_m,
      "Brix de Saída do Filtro Rotativo (º)": brix_fr,
    },
  };
}

/**
 * Decantador
 */
export function calcularDecantador(
  vaz_entrada,
  brix_fr,
  reten_decant,
  brix_lodo,
) {
  const vaz_lodo = (vaz_entrada * reten_decant) / 100;
  const vaz_caldo_decant = vaz_entrada - vaz_lodo;
  const brix_decant =
    (brix_fr * vaz_entrada - brix_lodo * vaz_lodo) / vaz_caldo_decant;
  const dens_decant =
    0.000028 * Math.pow(brix_decant, 2) + 0.002951 * brix_decant + 1.01037;
  const vaz_decant_m = vaz_caldo_decant / dens_decant;

  return {
    Decantador: {
      "Vazão de Lodo (ton/h)": vaz_lodo,
      "Vazão de Caldo na Saída do Decantador (ton/h)": vaz_caldo_decant,
      "Vazão de Caldo na Saída do Decantador (m³/h)": vaz_decant_m,
      "Brix do Caldo na Saída do Decantador (º)": brix_decant,
    },
  };
}

/**
 * Filtro Prensa
 */
export function calcularFiltroPrensa(
  mass_flow_tph,
  Ss_kg_m3,
  B_feed_degBx,
  xc = 0.3,
) {
  const M_feed = mass_flow_tph * 1000.0;
  const rho_feed =
    (0.000028 * Math.pow(B_feed_degBx, 2) + 0.002951 * B_feed_degBx + 1.01037) *
    1000;
  const V_feed = M_feed / rho_feed;
  const M_susp = Ss_kg_m3 * V_feed;
  const M_liquid = M_feed - M_susp;
  if (M_liquid <= 0)
    return {
      error:
        "Massa líquida negativa ou zero: reveja sólidos em suspensão ou vazão.",
    };
  const M_diss = (B_feed_degBx / 100.0) * M_liquid;
  const M_cake = M_susp / xc;
  const V_cake = M_cake / 1000.0;
  const M_filtrado = M_feed - M_cake;
  if (M_filtrado <= 0)
    return {
      error:
        "Massa filtrada <= 0: reveja fração sólida na torta ou sólidos suspensos.",
    };
  const B_filtrado = (100.0 * M_diss) / M_filtrado;
  const rho_filtrado =
    (0.000028 * Math.pow(B_filtrado, 2) + 0.002951 * B_filtrado + 1.01037) *
    1000;
  const V_filtrado = M_filtrado / rho_filtrado;
  const M_torta_tph = M_cake / 1000.0;

  return {
    "Filtro Prensa": {
      "Vazão de Filtrado (ton/h)": M_filtrado / 1000,
      "Vazão de Filtrado (m³/h)": V_filtrado,
      "Brix do Filtrado (º)": B_filtrado,
      "Massa da Torta (ton/h)": M_torta_tph,
    },
  };
}

/**
 * Peneira Rotativa
 */
export function calcularPeneiraRotativa(vaz_caldo_decant, brix_decant) {
  const vaz_caldo_pr = vaz_caldo_decant * 0.98;
  const brix_pr = (brix_decant * vaz_caldo_decant) / vaz_caldo_pr;
  const dens_pr =
    0.000028 * Math.pow(brix_pr, 2) + 0.002951 * brix_pr + 1.01037;
  const vaz_pr_m = vaz_caldo_pr / dens_pr;

  return {
    "Peneira Rotativa": {
      "Vazão de Caldo na Saída da Peneira Rotativa (ton/h)": vaz_caldo_pr,
      "Vazão de Caldo na Saída da Peneira Rotativa (m³/h)": vaz_pr_m,
      "Brix de Saída da Peneira Rotativa (º)": brix_pr,
    },
  };
}

/**
 * Dados de referência de pressão/temperatura/entalpia/latente (estrutura parecida com df_press_abs)
 * Importante: a aplicação que consumir esta lib pode fornecer seu próprio conjunto.
 */
export const dfPressAbs = {
  P: [
    0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.15, 0.2, 0.3,
    0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2.0,
    2.2, 2.4, 2.6, 2.8, 3.0,
  ],
  T: [
    6.7, 17.2, 23.8, 28.6, 32.5, 35.8, 38.9, 41.2, 43.9, 45.4, 53.6, 59.7, 68.7,
    75.9, 81.3, 86.0, 90.0, 93.5, 96.6, 99.6, 101.8, 104.8, 107.5, 109.9, 112.0,
    114.0, 117.6, 120.9, 124.0, 126.8, 129.5, 131.9, 134.2,
  ],
  H: [
    600.1, 604.8, 607.7, 609.8, 611.5, 612.9, 613.9, 615.1, 616.1, 617.0, 620.5,
    623.1, 626.8, 629.4, 631.3, 632.9, 634.2, 635.3, 636.3, 637.2, 638.0, 638.7,
    639.4, 640.0, 640.6, 641.1, 642.1, 643.0, 643.8, 644.5, 645.1, 645.7, 646.2,
  ],
  L: [
    593.0, 587.4, 583.9, 581.1, 578.9, 577.1, 575.0, 574.1, 572.9, 571.6, 567.0,
    563.5, 558.2, 553.7, 550.2, 547.0, 544.1, 541.6, 539.3, 537.1, 535.4, 533.1,
    531.0, 529.1, 527.3, 525.6, 522.4, 519.5, 516.7, 514.1, 511.7, 509.4, 507.2,
  ],
};

/**
 * Arruma lista: arredonda todos os valores
 */
/**
 * Arruma lista: arredonda todos os valores (robusto)
 * Aceita array de números ou número único.
 */
export function arrumarLista(lista) {
  if (lista == null) return lista;
  if (!Array.isArray(lista)) {
    if (typeof lista === "number") return roundTo(lista / 1000, 2);
    return lista;
  }
  return lista.map((v) => {
    if (v == null) return v;
    // garante que não quebre se o elemento não for número
    const num = Number(v);
    return Number.isFinite(num) ? roundTo(num / 1000, 2) : v;
  });
}

/**
 * calcularPressaoTemp convertido
 */
export function calcularPressaoTemp(
  seq,
  press_inicial,
  key_inicial,
  key_final,
  P_ref,
  T_ref,
  H_ref,
  L_ref,
) {
  const frac_queda = (key_inicial - key_final) / (seq - 1);
  const queda_rel = [0];
  for (let i = 1; i < seq; i++) {
    queda_rel.push((key_inicial - i * frac_queda) / (10 * seq));
  }
  const queda_total = roundTo(
    (press_inicial - queda_rel[queda_rel.length - 1]) * 1.01972,
    2,
  );
  const queda_entre = queda_rel.map((v) => v * queda_total);

  const press_efeitos = new Array(seq + 1).fill(0);
  press_efeitos[0] = press_inicial;
  for (let i = 0; i < seq; i++) {
    press_efeitos[i + 1] = press_efeitos[i] - queda_entre[i];
  }

  const df = press_efeitos.map((p, idx) => ({
    Efeito: idx + 1,
    "Pressão (bar)": roundTo(p, 3),
    "Temperatura (°C)": roundTo(interp1d(P_ref, T_ref, p), 2),
    "Entalpia (kcal/kg)": roundTo(interp1d(P_ref, H_ref, p), 2),
    "Calor Latente (kcal/kg)": roundTo(interp1d(P_ref, L_ref, p), 2),
  }));

  return { df, queda_rel, queda_total, queda_entre };
}

export function calcularEvaporadores({
  df_press_abs_local = dfPressAbs,
  brix_inicial,
  vaz_caldo,
  temp_inicial,
  press_vapor,
  listaEvap,
  perda_rad_frac = 0.005,
  perda_incond_frac = 0.015,
  alvo_brix_final = null,
  evaporadorParado = null,
  distribuicaoVapor = {},
  sequenciaCompletaEvaporadores = [
    "Pré 3500",
    "Pré 3000",
    "Pré 2000",
    "Caixa 4",
    "Caixa 5",
    "Caixa 6",
  ],
  parametrosVaporPressao = { pressaoVeExterno: 1.5, quedaPressaoPadrao: 0.2 },
}) {
  const P_ref = df_press_abs_local.P;
  const T_ref = df_press_abs_local.T;
  const H_ref = df_press_abs_local.H;
  const L_ref = df_press_abs_local.L;

  const AREAS_EVAPORADORES = {
    "Pré 3500": 3500,
    "Pré 3000": 3000,
    "Pré 2000": 2000,
    "Caixa 4": 1500,
    "Caixa 5": 1500,
    "Caixa 6": 1500,
  };

  const sequenciaAtivaEvaporadores = sequenciaCompletaEvaporadores
    .filter((evap) => distribuicaoVapor[evap] != null)
    .sort(
      (a, b) => (AREAS_EVAPORADORES[b] ?? 0) - (AREAS_EVAPORADORES[a] ?? 0),
    );

  const evaporadoresParados = sequenciaCompletaEvaporadores.filter(
    (evap) => distribuicaoVapor[evap] == null,
  );

  const obterPosicao = (nomeEvaporador) =>
    sequenciaAtivaEvaporadores.indexOf(nomeEvaporador);

  const obterEvaporadorGerador = (tipoVapor) => {
    if (tipoVapor === "VE") return "EXTERNO";
    const match = tipoVapor.match(/^V(\d+)$/);
    if (!match) return null;
    const posicao = parseInt(match[1], 10) - 1;
    if (posicao < 0 || posicao >= sequenciaAtivaEvaporadores.length)
      return null;
    return sequenciaAtivaEvaporadores[posicao];
  };

  const calcularPressaoVaporLocal = (nomeEvaporador) => {
    const tipoVapor = distribuicaoVapor[nomeEvaporador];
    if (!tipoVapor) return null;
    if (tipoVapor === "VE") return press_vapor;
    const evapGerador = obterEvaporadorGerador(tipoVapor);
    if (!evapGerador) return null;
    const posicaoReceptor = obterPosicao(nomeEvaporador);
    const posicaoGerador = obterPosicao(evapGerador);
    if (posicaoGerador === -1 || posicaoReceptor === -1) return null;
    const pressaoGerador = calcularPressaoVaporLocal(evapGerador);
    const nivelsCascata = posicaoReceptor - posicaoGerador;
    if (nivelsCascata <= 0) return null;
    return Math.max(
      0.05,
      pressaoGerador -
        nivelsCascata * parametrosVaporPressao.quedaPressaoPadrao,
    );
  };

  const pressaoPorEvap = sequenciaAtivaEvaporadores.map((nome) => {
    const p = calcularPressaoVaporLocal(nome);
    return p != null && p > 0 ? p : press_vapor;
  });

  const pressaoVaporGerado = pressaoPorEvap.map((p) =>
    Math.max(0.05, p - parametrosVaporPressao.quedaPressaoPadrao),
  );

  const indicesVE = sequenciaAtivaEvaporadores.reduce((acc, nome, i) => {
    if (distribuicaoVapor[nome] === "VE") acc.push(i);
    return acc;
  }, []);

  const receptoresPorClasse = {};
  for (let i = 0; i < sequenciaAtivaEvaporadores.length; i++) {
    const tipoVapor = distribuicaoVapor[sequenciaAtivaEvaporadores[i]];
    if (!tipoVapor || tipoVapor === "VE") continue;
    if (!receptoresPorClasse[tipoVapor]) receptoresPorClasse[tipoVapor] = [];
    receptoresPorClasse[tipoVapor].push(i);
  }

  const cadeiaVapor = [];
  if (Object.keys(distribuicaoVapor).length > 0) {
    const mapa = {};
    for (const evap of sequenciaAtivaEvaporadores) {
      const tipoVapor = distribuicaoVapor[evap];
      if (!tipoVapor) continue;
      if (tipoVapor === "VE") {
        if (!mapa["VE"]) mapa["VE"] = [];
        mapa["VE"].push(evap);
      } else {
        const evapGerador = obterEvaporadorGerador(tipoVapor);
        if (!evapGerador) continue;
        if (!mapa[evapGerador]) mapa[evapGerador] = [];
        mapa[evapGerador].push({
          receptor: evap,
          tipoVapor,
          pressao: calcularPressaoVaporLocal(evap),
        });
      }
    }
    for (const [origem, receptores] of Object.entries(mapa)) {
      if (origem === "VE") {
        cadeiaVapor.push({
          origem: "Vapor Externo (VE)",
          fluxo: receptores.join(" → "),
          receptores,
          pressaoEntrada: press_vapor,
        });
      } else {
        cadeiaVapor.push({
          origem,
          fluxo: origem + " → " + receptores.map((r) => r.receptor).join(" → "),
          receptores: receptores.map((r) => ({
            evaporador: r.receptor,
            tipoVapor: r.tipoVapor,
            pressao: r.pressao,
          })),
          pressaoEntrada: calcularPressaoVaporLocal(origem),
        });
      }
    }
  }

  const listaEvapFiltrada = sequenciaAtivaEvaporadores.map((nomeEvap) => {
    const indexCompleta = sequenciaCompletaEvaporadores.indexOf(nomeEvap);
    return indexCompleta >= 0 && indexCompleta < listaEvap.length
      ? listaEvap[indexCompleta]
      : 1000;
  });

  const quantidadeEvaporadores = listaEvapFiltrada.length;

  const brix_final_alvo = alvo_brix_final
    ? 0.5 * (alvo_brix_final[0] + alvo_brix_final[1])
    : 68;

  const vaz_kg = vaz_caldo * 1000; // ton/h → kg/h

  const ANCORA_X = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
  const ANCORA_B = [18, 21.5, 27, 36, 50, 65];

  const brix_list = [brix_inicial];
  for (let i = 1; i <= quantidadeEvaporadores; i++) {
    const x = i / quantidadeEvaporadores;
    const bHugot = interp1d(ANCORA_X, ANCORA_B, x);
    const fator = (brix_final_alvo - brix_inicial) / (65 - 18);
    const b = brix_inicial + (bHugot - 18) * fator;
    brix_list.push(b);
  }

  brix_list[quantidadeEvaporadores] = brix_final_alvo;

  const vazao_list = [vaz_kg];
  const evap_por_efeito = [];
  for (let i = 0; i < quantidadeEvaporadores; i++) {
    const m_saida = Math.max(
      1e-9,
      vazao_list[i] * (brix_list[i] / brix_list[i + 1]),
    );
    evap_por_efeito.push(Math.max(0, vazao_list[i] - m_saida));
    vazao_list.push(m_saida);
  }

  const Cp_list = brix_list.map((b) => 1 - 0.006 * b);

  const T_HUGOT_X = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
  const T_HUGOT_Y = [120, 113, 105, 95, 80, 55];

  const temp_vapor_efeito = [];
  for (let i = 0; i <= quantidadeEvaporadores; i++) {
    const x = i / quantidadeEvaporadores;
    temp_vapor_efeito.push(interp1d(T_HUGOT_X, T_HUGOT_Y, x));
  }

  const brix_med = brix_list
    .slice(0, -1)
    .map((b, i) => (b + brix_list[i + 1]) / 2);

  const EPE = [0].concat(brix_med.map((bm) => (2 * brix_inicial) / (100 - bm)));

  const temp_caldo = [temp_inicial + (EPE[0] || 0)];
  for (let i = 0; i < quantidadeEvaporadores; i++) {
    temp_caldo.push(
      roundTo(interp1d(P_ref, T_ref, pressaoVaporGerado[i]), 2) +
        (EPE[i + 1] || 0),
    );
  }

  const pressListCompleta = [
    ...pressaoPorEvap,
    pressaoVaporGerado[pressaoVaporGerado.length - 1],
  ];
  const Latente_recebido = pressaoPorEvap.map((p) => interp1d(P_ref, L_ref, p));
  const Latente_gerado = pressaoVaporGerado.map((p) =>
    interp1d(P_ref, L_ref, p),
  );
  const Latente_list = pressListCompleta.map((p) => interp1d(P_ref, L_ref, p));

  const ConsVap_list = evap_por_efeito.map((evap_i, i) => {
    const L_rec =
      Math.abs(Latente_recebido[i]) < 1e-9 ? 1e-9 : Latente_recebido[i];
    const L_ger = Math.abs(Latente_gerado[i]) < 1e-9 ? 1e-9 : Latente_gerado[i];
    return Math.max(0, (evap_i * L_ger) / L_rec);
  });

  const vazVap_list = new Array(quantidadeEvaporadores).fill(0);
  const VapUtil_list = new Array(quantidadeEvaporadores).fill(0);
  const vapGeradoTotal_list = new Array(quantidadeEvaporadores).fill(0);
  const vazSangria_list = new Array(quantidadeEvaporadores).fill(0);
  const taxaEvap = new Array(quantidadeEvaporadores).fill(0);

  // ── CALOR SENSÍVEL ──────────────────────────────────────────────────────
  // Vapor necessário para aquecer o caldo, na entrada de cada efeito, da
  // temperatura em que chega até a temperatura de saturação do efeito:
  //     m_vapor = (m_caldo * Cp * ΔT_sat) / λ_recebido
  // ΔT_sat só é > 0 quando o caldo entra SUBRESFRIADO — na prática apenas no
  // 1º efeito (~99 °C -> ~126 °C). Nos efeitos seguintes o caldo entra
  // SUPERAQUECIDO e o excesso vira vapor de flash (ver VazFlash), por isso
  // dT_sat = 0 e o termo se anula.
  const vapSensivel_list = new Array(quantidadeEvaporadores).fill(0);
  for (let i = 0; i < quantidadeEvaporadores; i++) {
    const dT_sat = Math.max(0, temp_caldo[i + 1] - temp_caldo[i]);
    const Lrec_i =
      Math.abs(Latente_recebido[i]) < 1e-9 ? 1e-9 : Latente_recebido[i];
    vapSensivel_list[i] = (vazao_list[i] * Cp_list[i] * dT_sat) / Lrec_i;
  }

  // Vapor de escape (VE) demandado por cada efeito alimentado por VE:
  //   1) calor SENSÍVEL de aquecimento até a saturação (vapSensivel_list[i]);
  //   2) calor LATENTE para concentrar o caldo (ConsVap_list[i]).
  // A parcela de SANGRIA é somada dentro do laço principal (posVE >= 0).
  for (const i of indicesVE) {
    const vapConcentracao = ConsVap_list[i] > 0 ? ConsVap_list[i] : 0;
    vazVap_list[i] = vapSensivel_list[i] + vapConcentracao;
  }

  for (let i = 0; i < quantidadeEvaporadores; i++) {
    const tipoVapor = distribuicaoVapor[sequenciaAtivaEvaporadores[i]] || "VE";
    const recebeVE = tipoVapor === "VE";
    const posVE = indicesVE.indexOf(i);

    const PerdRad = perda_rad_frac * vazVap_list[i];
    const PerdIncond = perda_incond_frac * vazVap_list[i];
    let VapUtil = vazVap_list[i] - PerdRad - PerdIncond - ConsVap_list[i];
    VapUtil = Number.isFinite(VapUtil) && VapUtil > 0 ? VapUtil : 0;
    VapUtil_list[i] = VapUtil;

    const vapVegetal = Math.max(0, evap_por_efeito[i]);

    const VazFlash = recebeVE
      ? 0
      : Math.max(
          0,
          (vazao_list[i] *
            Cp_list[i] *
            Math.max(0, temp_caldo[i] - temp_caldo[i + 1])) /
            (Math.abs(Latente_list[i]) < 1e-9 ? 1e-9 : Latente_list[i]),
        );

    const vapGeradoTotal = vapVegetal + VazFlash;
    vapGeradoTotal_list[i] = vapGeradoTotal;

    // Sangria (vapor desviado ao processo). Só há sangria de VE nos efeitos
    // alimentados por vapor de escape:
    //   posVE === 0 -> 1º efeito VE;
    //   posVE === 1 -> 2º efeito, quando este TAMBÉM for VE.
    let keySangria = 0;
    if (posVE === 0) keySangria = 100 / 350;
    else if (posVE === 1) keySangria = 14 / 350;
    vazSangria_list[i] = vapGeradoTotal * keySangria;

    // O vapor sangrado sai da cascata e não retorna: o efeito alimentado por VE
    // precisa recebê-lo também do vapor de escape.
    if (posVE >= 0) {
      vazVap_list[i] += vazSangria_list[i];
    }

    // ── Propaga vapor gerado para os receptores da classe V(i+1) ──
    const classeGerada = `V${i + 1}`;
    const receptoresGerado = receptoresPorClasse[classeGerada] || [];
    if (receptoresGerado.length > 0) {
      const vapLiquido = Math.max(0, vapGeradoTotal - vazSangria_list[i]);
      const vapPorReceptor =
        vapLiquido > 0 ? vapLiquido / receptoresGerado.length : 0;
      for (const j of receptoresGerado) {
        if (j < quantidadeEvaporadores) {
          vazVap_list[j] += vapPorReceptor > 0 ? vapPorReceptor : 0;
        }
      }
    }

    const B_med_ef = brix_med[i] ?? brix_list[i];
    const T_ef = temp_vapor_efeito[i];
    taxaEvap[i] = roundTo(0.001 * (100 - B_med_ef) * Math.max(0, T_ef - 54), 4);
  }

  const consumo_total_vapor = ConsVap_list.reduce((a, b) => a + b, 0);

  const vapor_entrada_VE = indicesVE.reduce(
    (acc, i) => acc + (vazVap_list[i] || 0),
    0,
  );

  const resultados = {
    Evaporadores: {
      "Brix Final (º)": roundTo(brix_list[quantidadeEvaporadores], 2),
      "Brix Efeitos (º)": brix_list,
      "Consumo Total de Vapor (kg/h)": roundTo(consumo_total_vapor, 6),
      "Lista Consumo por Efeito (kg/h)": arrumarLista(ConsVap_list),
      "Lista Vapor Entrada por Efeito (kg/h)": arrumarLista(vazVap_list),
      "Injeção de Vapor VE (ton/h)": roundTo(vapor_entrada_VE / 1000, 2),
      "Lista de Vapor de Aquecimento até Saturação (kg/h)":
        arredondaLista(vapSensivel_list),
      "Vapor de Aquecimento até Saturação (ton/h)": roundTo(
        vapSensivel_list.reduce((a, b) => a + b, 0) / 1000,
        2,
      ),
      "Taxa de Evaporação (kg/m²h)": taxaEvap,
      "Lista de Vapores Gerados (kg/h)": arrumarLista(vapGeradoTotal_list),
      "Vazão de Caldo em Cada Efeito (kg/h)": arrumarLista(vazao_list),
      "Lista de Cp do Caldo (kcal/kg)": arrumarLista(Cp_list),
      "Lista de Vapor Útil (kg/h)": arrumarLista(VapUtil_list),
      "Lista de Temperatura em cada Efeito (ºC)": temp_caldo,
      "Lista de Sangrias em cada efeito (kg/h)": arrumarLista(vazSangria_list),
    },

    SistemaEvaporadores: {
      evaporadorParado: evaporadoresParados[0] ?? evaporadorParado ?? null,
      evaporadoresParados,
      sequenciaAtiva: sequenciaAtivaEvaporadores,
      cadeiaVapor,
      distribuicaoVapor,
    },
  };

  // console.log(resultados)

  return resultados;
}

export function calcularCozedores(
  vaz_caldo_entrada,
  brix_entrada,
  pol_entrada,
  brixMelFinal,
  purezMelFinal,
  disponibilidade,
) {
  /*
  console.log("Calculando Cozedores com:", {
    vaz_caldo_entrada,
    brix_entrada,
    pol_entrada,
    brixMelFinal,
    purezMelFinal,
    disponibilidade,
  });
  */
  const purez_entrada = (pol_entrada / brix_entrada) * 100;

  const vazSol_entrada = vaz_caldo_entrada * (brix_entrada / 100);
  const vazSac_entrada = vazSol_entrada * (purez_entrada / 100);

  const vazImpureza = vazSol_entrada - vazSac_entrada;

  const vazSacMelF = vazImpureza * (purezMelFinal / (100 - purezMelFinal));
  const vazSolMelF = vazSacMelF + vazImpureza; // total de sólidos solúveis no mel (ton/h)
  const vazMelF = vazSolMelF / (brixMelFinal / 100); // vazão total do mel (ton/h)

  const vazSugar = vazSac_entrada - vazSacMelF;

  const sacas = (disponibilidade * vazSugar * 1000) / 50;

  const SJM = (vazSugar / vazSac_entrada) * 100;
  /*
  const resultados = {
    vazSugar,
    sacas,
    SJM,
    vazMelF,
  };
  console.log(resultados);
  */
  return {
    Cozedores: {
      "Vazão de Açúcar Final": vazSugar,
      "Total de Sacas": sacas,
      "SJM (%)": SJM.toFixed(2),
      "Vazão de Mel Final": vazMelF,
    },
  };
}
