import {
  calEficienciaCaldeira,
  calEntalpiasVapor,
  calVaporEletricidade,
} from "./PrevVapLib.js";
import {
  lerAquecimento,
  lerNumero,
  polDoXarope,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "./simulacao.js";

const MESES = [
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
];
const DIAS_POR_MES = [30, 31, 30, 31, 31, 30, 27]; // soma = 210

export const MIX_ACUCAR = 50; // % fixo

// As duas caldeiras do TCC, com os mesmos valores da tela de vapor
export const CALDEIRAS_PADRAO = {
  pressaoVaporCal1: 22, // bar
  tempSupCal1: 307, // ºC
  pressaoVaporCal2: 42,
  tempSupCal2: 400,
  tempAguaAlim: 105,
  tempGasesCal1: 250, // ºC, na chaminé
  excessoArCal1: 40, // %
  tempGasesCal2: 180,
  excessoArCal2: 30,
  cinzaBagaco: 2, // % (Rein, p. 710)
};
const RETENCAO_DECANTADOR = 17; // % do caldo que sai como lodo (TCC, eq. 31)

const sumArr = (arr) => arr.reduce((a, b) => a + b, 0);

// ─── Sazonalidade ─────────────────────────────────────────────────────────────
const getPeriodo = (dia) => {
  if (dia <= 30) return 1;
  if (dia >= 166) return 3;
  return 2;
};

/**
 * Retorna o sub-intervalo [lo, hi] para um parâmetro em um dado período.
 *
 * Período 1 (dias 1-30 — início de safra):
 *   umidadeBagaco, fibraCana              → [mean, max]
 *   brixCaldoPrimario, polCaldoPrimario,
 *   disponibilidadeGeral                  → [min, mean]
 *   demais                                → [min, max]
 *
 * Período 2 (dias 31-165 — meio de safra): todos → [min, max]
 *
 * Período 3 (dias 166-210 — fim de safra):
 *   fibraCana, umidadeBagaco              → [min, mean]
 *   demais                                → [mean, max]
 */
const PARAMS_P1_SUPERIOR = new Set(["umidadeBagaco", "fibraCana"]);
const PARAMS_P1_INFERIOR = new Set([
  "brixCaldoPrimario",
  "polCaldoPrimario",
  "disponibilidadeGeral",
]);
const PARAMS_P3_INFERIOR = new Set(["fibraCana", "umidadeBagaco"]);

function getSubRange(param, periodo, vars) {
  const { min, max } = vars[param];
  const mean = (min + max) / 2;
  if (periodo === 1) {
    if (PARAMS_P1_SUPERIOR.has(param)) return [mean, max];
    if (PARAMS_P1_INFERIOR.has(param)) return [min, mean];
    return [min, max];
  }
  if (periodo === 3) {
    if (PARAMS_P3_INFERIOR.has(param)) return [min, mean];
    return [mean, max];
  }
  return [min, max];
}

// ─── Caldeiras ────────────────────────────────────────────────────────────────
/** Energia que cada kg de vapor leva da caldeira, em MJ (TCC, Seção da caldeira). */
function energiaDoVapor(fixos, caldeira) {
  const P_vapor_bar = lerNumero(fixos[`pressaoVaporCal${caldeira}`]);
  const T_sup_C = lerNumero(fixos[`tempSupCal${caldeira}`]);
  const T_agua_alim_C = lerNumero(fixos.tempAguaAlim);
  // fora daqui a tabela repetiria o valor da ponta, sem avisar
  const naTabela =
    P_vapor_bar >= 20 && P_vapor_bar <= 80 && T_sup_C >= 300 && T_sup_C <= 500;
  if (!naTabela || T_agua_alim_C <= 0 || T_agua_alim_C >= 150) {
    throw new Error(
      "Confira os dados das caldeiras: pressão de 20 a 80 bar, vapor de 300 a 500 °C e água abaixo de 150 °C.",
    );
  }
  return calEntalpiasVapor({ P_vapor_bar, T_sup_C, T_agua_alim_C }).DELTA_H_MJ_KG;
}

// ─── Simulação de um dia ──────────────────────────────────────────────────────
function simularDia(fixos, p, tch) {
  const dispon = p.disponibilidadeGeral; // %
  const disponH = (dispon / 100) * 24; // horas disponíveis no dia
  const toneladaCana = tch * disponH;

  // Restrição física: pol ≤ brix
  const polCaldo = Math.min(p.polCaldoPrimario, p.brixCaldoPrimario - 0.01);

  const brixXarope = lerNumero(fixos.brixXarope);
  const entradas = {
    toneladaCana,
    disponibilidadeAgricola: dispon,
    disponibilidadeClimatica: dispon,
    disponibilidadeIndustrial: dispon,
    umidadeBagaco: p.umidadeBagaco,
    fibraCana: p.fibraCana,
    extracaoMoenda: lerNumero(fixos.extracaoMoenda),
    embebicaoFibra: lerNumero(fixos.embebicaoFibra),
    brixCaldo: p.brixCaldoPrimario,
    polCaldo,
    mix: MIX_ACUCAR,
    temperaturaCaldo: lerNumero(fixos.temperaturaCaldo),
    ...lerAquecimento(fixos),
    retencaoDecantador: RETENCAO_DECANTADOR,
    brixLodo: p.brixLodo,
    polFiltrado: p.polFiltrado,
    pressaoVapor: lerNumero(fixos.pressaoVapor),
    tiposVapor: [1, 2, 3, 4, 5, 6].map((i) => fixos[`seqEvap${i}`]),
    brixXarope,
    polXarope: polDoXarope(p.brixCaldoPrimario, polCaldo, brixXarope),
    brixMel: p.brixMelFinal,
    purezaMel: p.purezMelFinal,
    etanolVinhaca: lerNumero(fixos.etanolVinhaca),
    etanolFlegmaca: lerNumero(fixos.etanolFlegmaca),
  };

  const Extracao = simularExtracao(entradas);
  const fabrica = simularFabrica(entradas, Extracao);

  const sacas = fabrica.Cozedores.Cozedores["Total de Sacas"];
  if (sacas < 0) {
    throw new Error(
      "Em alguns dias, a pureza do xarope fica abaixo da pureza do mel final. Confira as faixas de Brix e Pol do caldo e de pureza do mel.",
    );
  }

  // Restrição: pol filtrado ≤ brix filtrado calculado
  const brixFiltrado =
    fabrica.FiltroPrensa["Filtro Prensa"]["Brix do Filtrado (º)"];
  const destilaria = simularDestilaria(
    {
      ...entradas,
      polFiltrado: Math.min(p.polFiltrado, brixFiltrado - 0.01),
    },
    Extracao,
    fabrica,
  );

  const bagaco = {
    umidade_pct: p.umidadeBagaco,
    cinzas_pct: lerNumero(fixos.cinzaBagaco),
    brix_pct: Extracao.Extração["Brix do Bagaço (%)"],
  };
  const vaporCaldeira = (caldeira, vazBagaco) =>
    calVaporEletricidade({
      ...bagaco,
      vazBagaco,
      efiCaldeira: calEficienciaCaldeira({
        ...bagaco,
        T_gases_C: lerNumero(fixos[`tempGasesCal${caldeira}`]),
        excesso_ar_pct: lerNumero(fixos[`excessoArCal${caldeira}`]),
      }).efiCaldeira_pct,
      DELTA_H_MJ_KG: energiaDoVapor(fixos, caldeira),
    }).Caldeira.vazaoVapor_kg_s * 3.6; // kg/s → ton/h

  return {
    sacas,
    alcool: destilaria.ColunaB["Coluna B"]["Total Produzido (m³/dia)"],
    vaporVE_th:
      fabrica.Evaporadores.Evaporadores["Injeção de Vapor VE (ton/h)"],
    vaporGerado_th:
      vaporCaldeira(1, p.vazBagCal1) + vaporCaldeira(2, p.vazBagCal2),
    disponH,
    toneladaCana,
  };
}

// ─── Gera a safra completa (210 dias) ────────────────────────────────────────
export async function gerarSafra(
  fixos,
  vars,
  metaAnual,
  onProgresso,
  sortear = Math.random,
) {
  // Passagem 1: sorteia parâmetros para todos os 210 dias
  const diasParams = [];
  for (let dia = 1; dia <= 210; dia++) {
    const periodo = getPeriodo(dia);
    const p = {};
    // Cana mais madura tem Brix e Pol maiores: os dois usam o mesmo sorteio
    const maturacao = sortear();
    for (const param of Object.keys(vars)) {
      const [lo, hi] = getSubRange(param, periodo, vars);
      const doCaldo = param === "brixCaldoPrimario" || param === "polCaldoPrimario";
      p[param] = lo + (doCaldo ? maturacao : sortear()) * (hi - lo);
    }
    diasParams.push(p);
  }

  // TCH = meta anual / total de horas disponíveis nos 210 dias
  const totalHoras = sumArr(
    diasParams.map((p) => (p.disponibilidadeGeral / 100) * 24),
  );
  const tch = lerNumero(metaAnual) / totalHoras;

  // Passagem 2: simula cada dia
  const diasResultados = [];
  for (let i = 0; i < 210; i++) {
    if (i % 30 === 0) {
      onProgresso(Math.round((i / 210) * 100));
      await new Promise((r) => setTimeout(r, 0));
    }
    diasResultados.push(simularDia(fixos, diasParams[i], tch));
  }

  // Agrega por mês
  const mensal = MESES.map((nome, mIdx) => {
    const inicio = sumArr(DIAS_POR_MES.slice(0, mIdx));
    const fim = inicio + DIAS_POR_MES[mIdx];
    const dias = diasResultados.slice(inicio, fim);

    return {
      mes: nome,
      toneladaCana: sumArr(dias.map((d) => d.toneladaCana)),
      sacas: sumArr(dias.map((d) => d.sacas)),
      alcool: sumArr(dias.map((d) => d.alcool)),
      vaporVE: sumArr(dias.map((d) => d.vaporVE_th * d.disponH)),
      vaporGerado: sumArr(dias.map((d) => d.vaporGerado_th * d.disponH)),
      disponMediaPct:
        sumArr(dias.map((d) => (d.disponH / 24) * 100)) / dias.length,
    };
  });

  const totais = {
    tch,
    toneladaCana: sumArr(mensal.map((m) => m.toneladaCana)),
    sacas: sumArr(mensal.map((m) => m.sacas)),
    alcool: sumArr(mensal.map((m) => m.alcool)),
    vaporVE: sumArr(mensal.map((m) => m.vaporVE)),
    vaporGerado: sumArr(mensal.map((m) => m.vaporGerado)),
  };

  return { mensal, totais };
}

// ─── Várias safras com as mesmas faixas ───────────────────────────────────────
/** Sorteio com semente (mulberry32): a mesma semente dá sempre a mesma safra. */
export const sorteioFixo = (semente) => () => {
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const SAFRAS = 13; // a mostrada e mais 12, para ver quanto o sorteio muda o total

/**
 * Gera a safra do sorteio pedido e mais 12 com as mesmas faixas.
 * dados: { meta, sorteio, fixos, faixas }. `aoAvancar` recebe de 0 a 100.
 * Devolve { mensal, totais, todas }, com os totais das 13 em `todas`.
 */
export async function gerarSafras({ meta, sorteio, fixos, faixas }, aoAvancar) {
  const limites = Object.fromEntries(
    Object.entries(faixas).map(([campo, { min, max }]) => [
      campo,
      { min: lerNumero(min), max: lerNumero(max) },
    ]),
  );
  const safras = [];
  for (let i = 0; i < SAFRAS; i++) {
    safras.push(
      await gerarSafra(
        fixos,
        limites,
        meta,
        (parte) => aoAvancar((i * 100 + parte) / SAFRAS),
        // Cada número de sorteio tem as suas 13 sementes, sem repetir as de outro
        sorteioFixo(lerNumero(sorteio) * SAFRAS + i),
      ),
    );
  }
  const todas = safras.map((s) => s.totais);
  const certas = todas.every((t) =>
    Object.values(t).every((v) => v >= 0 && v < Infinity),
  );
  if (!certas) {
    throw new Error("A conta não fecha com essas faixas. Confira a disponibilidade, o caldo, o xarope e o mel final.");
  }
  return { ...safras[0], todas };
}
