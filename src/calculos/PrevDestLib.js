export function tanqMistura({
  mCaldo,
  bCaldo,
  polCaldo,
  mMel,
  bMel,
  purMel,
  mFiltrado,
  bFiltrado,
  polFiltrado,
}) {
  const purzCaldo = polCaldo && bCaldo ? (polCaldo / bCaldo) * 100 : 0;
  const MEcaldo = 0.000028 * Math.pow(bCaldo, 2) + 0.002951 * bCaldo + 1.01037;
  const mCaldo_ton = mCaldo ? Number(mCaldo) * MEcaldo : 0;

  let mTotal = mCaldo_ton + mMel + mFiltrado;
  let bMosto =
    (mCaldo_ton * bCaldo + mMel * bMel + mFiltrado * bFiltrado) / mTotal;

  let mAgua = null;

  if (bMosto > 22) {
    const mTotalAntigo = mTotal;
    mTotal = (mTotal * bMosto) / 22;
    mAgua = mTotal - mTotalAntigo;
    bMosto = 22;
  } else {
    mAgua = 0;
  }

  const purMosto =
    (mCaldo_ton * bCaldo * purzCaldo +
      mMel * bMel * purMel +
      mFiltrado * polFiltrado * 100) /
    (mTotal * bMosto);

  const meMosto = 0.000028 * Math.pow(bMosto, 2) + 0.002951 * bMosto + 1.01037;

  const mTotal_m3 = mTotal / meMosto;

  return {
    "Tanque de Mistura": {
      "Pureza Caldo Primário (%)": purzCaldo,
      "Vazão do Mosto (ton/h)": mTotal,
      "Vazão do Mosto (m³/h)": mTotal_m3,
      "ºBrix do Mosto": bMosto,
      "Pureza do Mosto (%)": purMosto,
      "Vazão de Água Adicionada (ton/h)": mAgua,
    },
  };
}

// Massas específicas a 20 ºC (kg/m³)
const RHO_ETANOL = 789;
const RHO_AEHC = 809.3; // hidratado a 93,2 ºINPM (Resolução ANP 36/2005: 807,6 a 811,0)

const etanolEmM3 = (ton) => (ton * 1000) / RHO_ETANOL;
const arred = (valor, casas) => Math.round(valor * 10 ** casas) / 10 ** casas;

export function calFermentacao({ mMosto, bMosto, purMosto, convert = 0.88 }) {
  // --------------------------------------------------------------------------
  // Densidades (kg/m³)
  // --------------------------------------------------------------------------
  const rhoCO2 = 1.842;
  const rhoH2O = 1000;
  const rhoSac = 1590;
  const rhoSNS = 1400;

  // --------------------------------------------------------------------------
  // Massas molares (kg/mol)
  // --------------------------------------------------------------------------
  const MMSac = 0.342;
  const MMEtanol = 0.046;
  const MMCO2 = 0.044;
  const MMH2O = 0.018;

  // --------------------------------------------------------------------------
  // Composição do mosto
  // --------------------------------------------------------------------------
  const concSac = ((bMosto / 100) * purMosto) / 100; // fração mássica de sacarose
  const vazH2O_ton = mMosto - (mMosto * bMosto) / 100; // água total (ton/h)
  const vazSac_ton = mMosto * concSac; // sacarose (ton/h)
  const vazSNS_ton = (mMosto * bMosto) / 100 - vazSac_ton; // SNS (ton/h)

  // --------------------------------------------------------------------------
  // Estequiometria da fermentação
  // --------------------------------------------------------------------------
  const vazSac_mol = (vazSac_ton * 1000) / MMSac; // mol/h

  // Etanol produzido
  const vazEt_mol = vazSac_mol * 4 * convert;
  const vazEt_kg = vazEt_mol * MMEtanol; // kg/h
  const vazEt_m3 = vazEt_kg / RHO_ETANOL; // m³/h

  // CO2 desprendido (sai da fase líquida — não compõe o vinho)
  const vazCO2_mol = vazSac_mol * 4 * convert;
  const vazCO2_kg = vazCO2_mol * MMCO2; // kg/h
  const vazCO2_m3 = vazCO2_kg / rhoCO2; // m³/h (gás a CNTP)

  // Sacarose residual não convertida
  const vazSacRest_mol = vazSac_mol * (1 - convert);
  const vazSacRest_kg = vazSacRest_mol * MMSac; // kg/h
  const vazSacRest_m3 = vazSacRest_kg / rhoSac; // m³/h

  // --------------------------------------------------------------------------
  // Volume do vinho pelo método de volumes aditivos
  // --------------------------------------------------------------------------
  const vazH2O_inv_kg = vazSac_mol * convert * MMH2O; // água consumida (kg/h)
  const vazH2O_vinho_kg = vazH2O_ton * 1000 - vazH2O_inv_kg; // água efetiva no vinho

  const vazH2O_m3 = vazH2O_vinho_kg / rhoH2O;
  const vazSNS_m3 = (vazSNS_ton * 1000) / rhoSNS;

  const vazVinho_m3 = vazH2O_m3 + vazEt_m3 + vazSacRest_m3 + vazSNS_m3;

  // --------------------------------------------------------------------------
  // Densidade do vinho
  // --------------------------------------------------------------------------
  const mVinho_kg =
    vazH2O_vinho_kg + vazEt_kg + vazSacRest_kg + vazSNS_ton * 1000;

  const rhoVinho = mVinho_kg / vazVinho_m3; // kg/m³

  // --------------------------------------------------------------------------
  // Utilitários de arredondamento
  // --------------------------------------------------------------------------
  const r2 = (v) => Math.round(v * 100) / 100;
  const r4 = (v) => Math.round(v * 10000) / 10000;

  return {
    Fermentacao: {
      "Vazão do Vinho Fermentado (m³/h)": r2(vazVinho_m3),
      "Vazão do Vinho Fermentado (ton/h)": r2(mVinho_kg / 1000),
      "Densidade do Vinho (kg/m³)": r2(rhoVinho), // ⚡ NOVO
      "Vazão de CO2 Desprendido (m³/h)": r4(vazCO2_m3),
      "Vazão de Etanol Disponível (m³/h)": r4(vazEt_m3),
      "Vazão de Etanol Disponível (ton/h)": r4(vazEt_kg / 1000),
      "GL do Vinho (% v/v)": r2((vazEt_m3 / vazVinho_m3) * 100),
      "INPM do Vinho (% m/m)": r2((vazEt_kg / mVinho_kg) * 100),
      "Concentração de Etanol no Vinho": r4(vazEt_m3 / vazVinho_m3),
      "Rendimento Fermentativo (%)": r2(convert * 100), // ⚡ NOVO (rastreabilidade)
    },
  };
}

/**
 * Coluna com três saídas: topo (S1), intermediária (S2) e fundo (S3).
 * O balanço é em massa: vazões em ton/h e frações mássicas (ºINPM ÷ 100).
 */
export function colunaMN({
  nome,
  vazIn = 0,
  fracEtIn = 0,
  fracEtTopo = 0,
  fracEtLiq = 0,
  fracEtFundo = 0,
}) {
  // Função auxiliar para calcular média
  const calcMedia = (arr) =>
    arr.length > 0 ? arr.reduce((sum, val) => sum + val, 0) / arr.length : 0;

  // Validação das frações de etanol
  if (fracEtTopo <= 0 || fracEtLiq <= 0 || fracEtFundo <= 0) {
    return { erro: "Erro: Fração de Etanol inválida." };
  }

  // Calcular frações normalizadas
  const fracTotal = fracEtTopo + fracEtLiq + fracEtFundo;
  const fracVapCalc = fracEtTopo / fracTotal;
  const fracLiqCalc = fracEtLiq / fracTotal;
  const fracFundoCalc = fracEtFundo / fracTotal;

  // Parâmetros da primeira equação
  const p1 =
    (vazIn * fracEtIn - vazIn * fracFundoCalc) / (fracLiqCalc - fracFundoCalc);
  const p2 = (fracVapCalc - fracFundoCalc) / (fracLiqCalc - fracFundoCalc);
  const p3 = p2 - 1;
  const p4 = vazIn - p1;

  // Listas para armazenar valores válidos
  const S1List = [];
  const S2List = [];
  const S3List = [];

  // Iterar por S1 de 1 até vazIn com incremento de 0.5
  let i = 1;
  while (i < vazIn) {
    const S1 = i;
    const S2 = p1 - p2 * S1;
    const S3 = p3 * S1 + p4;

    // Adicionar apenas se S2 e S3 forem positivos
    if (S2 > 0 && S3 > 0) {
      S1List.push(S1);
      S2List.push(S2);
      S3List.push(S3);
    }
    i += 0.5;
  }

  // Calcular médias
  const medS1 = calcMedia(S1List);
  const medS2 = calcMedia(S2List);
  const medS3 = calcMedia(S3List);

  // Calcular etanol retornado e perdido (ton/h)
  const etanolRetornado = medS1 * fracEtTopo + medS2 * fracEtLiq;
  const etanolPerdido = medS3 * fracEtFundo;

  return {
    [nome]: {
      "S1 (ton/h)": arred(medS1, 2),
      "S2 (ton/h)": arred(medS2, 2),
      "S3 (ton/h)": arred(medS3, 2),
      "Retorno de etanol total (m³/h)": arred(etanolEmM3(etanolRetornado), 2),
      "Etanol perdido (m³/h)": arred(etanolEmM3(etanolPerdido), 2),
      "Balanço verificado (ton/h)": arred(medS1 + medS2 + medS3 - vazIn, 2),
    },
  };
}

/**
 * Coluna B: leva a flegma até o etanol hidratado (AEHC), que sai no topo (S1).
 * Também em massa. A corrente intermediária (S2) é o óleo fúsel, informado em
 * ton por ton de etanol no topo. Com ela definida, restam duas equações (massa
 * e etanol) para duas vazões, e a solução é uma só:
 *   S1 + S2 + S3 = vazIn
 *   S1·topo + S2·liq + S3·fundo = vazIn·fracEtIn
 */
export function colunaB({
  vazIn = 0,
  fracEtIn = 0,
  fracEtTopo,
  fracEtLiq,
  fracEtFundo,
  oleoFusel,
  disponiAgric = 100,
  disponiClima = 100,
  disponiIndust = 100,
}) {
  // Disponibilidade em horas
  const disponibilidade =
    Math.min(disponiAgric / 100, disponiClima / 100, disponiIndust / 100) * 24;

  const fuselPorTopo = oleoFusel * fracEtTopo; // ton de S2 por ton de S1
  const S1 = Math.max(
    (vazIn * (fracEtIn - fracEtFundo)) /
      (fracEtTopo + fuselPorTopo * fracEtLiq - (1 + fuselPorTopo) * fracEtFundo),
    0,
  );
  const S2 = fuselPorTopo * S1;
  const S3 = vazIn - S1 - S2;

  const vazAEHC = (S1 * 1000) / RHO_AEHC; // m³/h

  return {
    "Coluna B": {
      "S1 (ton/h)": arred(S1, 4),
      "S2 (ton/h)": arred(S2, 4),
      "S3 (ton/h)": arred(S3, 4),
      "Vazão de AEHC (m³/h)": arred(vazAEHC, 4),
      "Retorno de etanol total (m³/h)": arred(etanolEmM3(S1 * fracEtTopo), 2),
      "Etanol perdido (m³/h)": arred(
        etanolEmM3(S2 * fracEtLiq + S3 * fracEtFundo),
        2,
      ),
      "Total Produzido (m³/dia)": arred(vazAEHC * disponibilidade, 2),
    },
  };
}
