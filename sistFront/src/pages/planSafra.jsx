import { useState, useRef, useEffect } from "react";
import { Chart, registerables } from "chart.js";
import { Keyboard, Wheat, Gauge, Package, FlaskConical, Flame } from "lucide-react";

import * as PrevLib from "../assets/Library/PrevAcucarLib";
import * as PrevDestLib from "../assets/Library/PrevDestLib";
import * as PrevVapLib from "../assets/Library/PrevVapLib";
import Input from "../components/Input";
import SelectInput from "../components/SelectInput";
import FormSection from "../components/FormSection";
import LoadingOverlay from "../components/LoadingOverlay";
import MetricCard from "../components/MetricCard";

Chart.register(...registerables);

// ─── Constantes ───────────────────────────────────────────────────────────────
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

const MIX_ACUCAR = 50; // % fixo

const EVAP_NOMES = [
  "Pré 3500",
  "Pré 3000",
  "Pré 2000",
  "Caixa 4",
  "Caixa 5",
  "Caixa 6",
];
const LISTA_EVAP = [3500, 2500, 2000, 2000, 1000, 1000];
const EVAP_CAMPOS = [
  "seqEvap1",
  "seqEvap2",
  "seqEvap3",
  "seqEvap4",
  "seqEvap5",
  "seqEvap6",
];

// ─── Helpers gerais ───────────────────────────────────────────────────────────
const randIn = (lo, hi) => lo + Math.random() * (hi - lo);
const sumArr = (arr) => arr.reduce((a, b) => a + b, 0);
const fmt = (v, d = 0) =>
  v == null || isNaN(v)
    ? "—"
    : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: d });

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

// ─── Configuração de evaporadores ────────────────────────────────────────────
const identificarEvapParado = (fixos) => {
  for (let i = 0; i < EVAP_NOMES.length; i++) {
    if (fixos[EVAP_CAMPOS[i]] === "Parado") return EVAP_NOMES[i];
  }
  return null;
};

const montarDistVapor = (fixos) => {
  const dist = {};
  for (let i = 0; i < EVAP_NOMES.length; i++) {
    const tipo = fixos[EVAP_CAMPOS[i]];
    if (tipo !== "Parado") dist[EVAP_NOMES[i]] = tipo;
  }
  return dist;
};

// ─── Simulação de um dia ──────────────────────────────────────────────────────
function simularDia(fixos, p, tch) {
  const {
    umidadeBagaco,
    fibraCana,
    disponibilidadeGeral,
    brixCaldoPrimario,
    polCaldoPrimario,
    brixLodo,
    polFiltrado,
    polXarope,
    brixMelFinal,
    purezMelFinal,
    vazBagCal1,
    vazBagCal2,
  } = p;

  const { temperaturaCaldo, pressaoVapor, brixXarope, efiCaldeira, deltaH } =
    fixos;

  const dispon = disponibilidadeGeral; // %
  const disponH = (dispon / 100) * 24; // horas disponíveis no dia
  const ton_cana_dia = tch * disponH;

  // Restrição física: pol ≤ brix
  const polCaldoSafe = Math.min(polCaldoPrimario, brixCaldoPrimario - 0.01);
  // Pol do caldo no decantador: derivado proporcionalmente do primário
  const polCaldoDecant = Math.min(
    polCaldoSafe * 1.134,
    brixCaldoPrimario - 0.01,
  );

  let sacas = 0,
    melFinal = 0,
    vaporVE_th = 0,
    alcool = 0,
    vaporGerado_th = 0;
  let filtroPrensa = null;

  try {
    // ── Extração ────────────────────────────────────────────────────────────
    const Extracao = PrevLib.calcularMoenda({
      ton_cana_dia,
      disponi_agric: dispon,
      disponi_clim: dispon,
      disponi_indust: dispon,
      extra_terno: 0.7,
      umid_bag: umidadeBagaco,
      brix_prim: brixCaldoPrimario,
      pol_prim: polCaldoSafe,
      fibra_cana: fibraCana,
      mix: MIX_ACUCAR,
    });

    const ext = Extracao?.Extração;
    const vazCaldoFab = ext?.["Vazão de Caldo para a Fábrica (m³/h)"] || 0;
    const vazCaldoTotal = ext?.["Vazão de Caldo Primário (m³/h)"] || 0;
    const vazCaldoDest = vazCaldoTotal - vazCaldoFab;
    const disponHCalc = ext?.["Disponibilidade Geral (h)"] || disponH;
    const tch_atual = ext?.["Tonelada de Cana por hora"] || 0;

    // ── Caminho do Açúcar ───────────────────────────────────────────────────
    if (vazCaldoFab > 0.01) {
      const Regen = PrevLib.calcularAquecimento({
        nome: "Aquecedor",
        temp_entrada: temperaturaCaldo,
        brix: brixCaldoPrimario,
        vaz_entrada: vazCaldoFab,
      });
      const tempsReg = Regen?.Aquecedor?.["Lista de Temperaturas (ºC)"] || [];
      const ultimaTempReg =
        tempsReg.length > 0 ? tempsReg[tempsReg.length - 1] : temperaturaCaldo;

      const Caleacao = PrevLib.calcularBrixPosCaleacao(
        vazCaldoFab,
        brixCaldoPrimario,
        tch_atual,
      );

      const TrocCalor = PrevLib.calcularAquecimento({
        nome: "TrocadorCalor",
        temp_entrada: ultimaTempReg,
        brix: Caleacao?.Caleacao?.["Brix Saída (°Bx)"],
        vaz_entrada:
          (Caleacao?.Caleacao?.["Vazão Caldo Saída (kg/h)"] || 0) / 1000,
      });
      const tempsTC =
        TrocCalor?.TrocadorCalor?.["Lista de Temperaturas (ºC)"] || [];
      const ultimaTempTC =
        tempsTC.length > 0 ? tempsTC[tempsTC.length - 1] : ultimaTempReg;

      const Flash = PrevLib.calcularBalaoFlash(
        (Caleacao?.Caleacao?.["Vazão Caldo Saída (kg/h)"] || 0) / 1000,
        brixCaldoPrimario,
        ultimaTempTC,
        99,
      );

      const FiltRot = PrevLib.calcularFiltroRotativo(
        Flash?.["Balao Flash"]?.["Vazão de Saída do Balão Flash (ton/h)"] || 0,
        Flash?.["Balao Flash"]?.["Brix de Saída do Balão Flash (º)"] || 0,
      );

      const Decant = PrevLib.calcularDecantador(
        FiltRot?.["Filtro Rotativo"]?.[
          "Vazão de Saída do Filtro Rotativo (ton/h)"
        ] || 0,
        FiltRot?.["Filtro Rotativo"]?.[
          "Brix de Saída do Filtro Rotativo (º)"
        ] || 0,
        0.17,
        brixLodo,
        polCaldoDecant,
      );

      filtroPrensa = PrevLib.calcularFiltroPrensa(
        Decant?.Decantador?.["Vazão de Lodo (ton/h)"] || 0,
        50,
        brixLodo,
        0.3,
      );

      // Restrição: pol filtrado ≤ brix filtrado calculado
      const brixFiltradoCalc =
        filtroPrensa?.["Filtro Prensa"]?.["Brix do Filtrado (º)"] ?? 999;
      const polFiltradoSafe = Math.min(polFiltrado, brixFiltradoCalc - 0.01);
      p._polFiltradoSafe = polFiltradoSafe;

      const Peneira = PrevLib.calcularPeneiraRotativa(
        Decant?.Decantador?.["Vazão de Caldo na Saída do Decantador (ton/h)"] ||
          0,
        Decant?.Decantador?.["Brix do Caldo na Saída do Decantador (º)"] || 0,
      );

      const brixPeneira =
        Peneira?.["Peneira Rotativa"]?.[
          "Brix de Saída da Peneira Rotativa (º)"
        ] || 0;
      const vazPeneira =
        Peneira?.["Peneira Rotativa"]?.[
          "Vazão de Caldo na Saída da Peneira Rotativa (ton/h)"
        ] || 0;

      const Evap = PrevLib.calcularEvaporadores({
        brix_inicial: brixPeneira,
        vaz_caldo: vazPeneira,
        temp_inicial: 99,
        press_vapor: pressaoVapor + 1,
        listaEvap: LISTA_EVAP,
        alvo_brix_final: [brixXarope - 1, brixXarope + 1],
        evaporadorParado: identificarEvapParado(fixos),
        distribuicaoVapor: montarDistVapor(fixos),
      });

      vaporVE_th = Evap?.Evaporadores?.["Injeção de Vapor VE (ton/h)"] || 0;

      const vazEfeitosArr =
        Evap?.Evaporadores?.["Vazão de Caldo em Cada Efeito (kg/h)"] || [];
      const vazXarope = vazEfeitosArr[vazEfeitosArr.length - 1] || 0;

      const Coze = PrevLib.calcularCozedores(
        vazXarope,
        Evap?.Evaporadores?.["Brix Final (º)"],
        polXarope,
        brixMelFinal,
        purezMelFinal,
        disponHCalc,
      );

      sacas = Coze?.Cozedores?.["Total de Sacas"] || 0;
      melFinal = Coze?.Cozedores?.["Vazão de Mel Final"] || 0;
    }

    // ── Caminho da Destilaria ───────────────────────────────────────────────
    if (vazCaldoDest > 0.01) {
      const polFiltSafe = p._polFiltradoSafe ?? polFiltrado;

      const TanqMist = PrevDestLib.tanqMistura({
        mCaldo: vazCaldoDest,
        bCaldo: brixCaldoPrimario,
        polCaldo: polCaldoSafe,
        mMel: melFinal,
        bMel: brixMelFinal,
        purMel: purezMelFinal,
        mFiltrado:
          filtroPrensa?.["Filtro Prensa"]?.["Vazão de Filtrado (ton/h)"] || 0,
        bFiltrado:
          filtroPrensa?.["Filtro Prensa"]?.["Brix do Filtrado (º)"] || 0,
        polFiltrado: polFiltSafe,
      });

      const Ferm = PrevDestLib.calFermentacao({
        mMosto: TanqMist?.["Tanque de Mistura"]?.["Vazão do Mosto (ton/h)"],
        bMosto: TanqMist?.["Tanque de Mistura"]?.["ºBrix do Mosto"],
        purMosto: TanqMist?.["Tanque de Mistura"]?.["Pureza do Mosto (%)"],
      });

      const vazIn = Ferm?.Fermentacao?.["Vazão do Vinho Fermentado (m³/h)"];
      const fracEtIn = Ferm?.Fermentacao?.["Concentração de Etanol no Vinho"];

      const ColAA1 = PrevDestLib.colunaMN({
        nome: "Coluna AA1",
        vazIn,
        fracEtIn,
        fracEtTopo: 0.92,
        fracEtLiq: 0.07,
        fracEtFundo: 0.01,
        disponiAgric: dispon,
        disponiClima: dispon,
        disponiIndust: dispon,
      });

      const S1 = ColAA1?.["Coluna AA1"]?.S1 || 0;
      const S2 = ColAA1?.["Coluna AA1"]?.S2 || 0;
      const mEtRet = S1 + S2;
      const fracEtAA1 = mEtRet > 0 ? (S1 * 0.94 + S2 * 0.05) / mEtRet : 0;

      const ColB = PrevDestLib.colunaMN({
        nome: "Coluna B",
        vazIn: mEtRet,
        fracEtIn: fracEtAA1,
        fracEtTopo: 0.932,
        fracEtLiq: 0.058,
        fracEtFundo: 0.01,
        disponiAgric: dispon,
        disponiClima: dispon,
        disponiIndust: dispon,
      });

      alcool = ColB?.["Coluna B"]?.["Total Produzido (m³/dia)"] || 0;
    }

    // ── Caldeiras ───────────────────────────────────────────────────────────
    const cal1 = PrevVapLib.calVaporEletricidade({
      umidade_pct: umidadeBagaco,
      vazBagaco: vazBagCal1,
      efiCaldeira,
      DELTA_H_MJ_KG: deltaH,
    });
    const cal2 = PrevVapLib.calVaporEletricidade({
      umidade_pct: umidadeBagaco,
      vazBagaco: vazBagCal2,
      efiCaldeira,
      DELTA_H_MJ_KG: deltaH,
    });

    const vaz1_th = (cal1?.Caldeira?.vazaoVapor_kg_s || 0) * 3.6;
    const vaz2_th = (cal2?.Caldeira?.vazaoVapor_kg_s || 0) * 3.6;
    vaporGerado_th = vaz1_th + vaz2_th;
  } catch {
    // retorna zeros em caso de erro numérico
  }

  return {
    sacas,
    alcool,
    melFinal,
    vaporVE_th,
    vaporGerado_th,
    disponH,
    toneladaCana: tch * disponH,
  };
}

// ─── Gera a safra completa (210 dias) ────────────────────────────────────────
async function gerarSafra(fixos, vars, metaAnual, onProgresso) {
  // Passagem 1: sorteia parâmetros para todos os 210 dias
  const diasParams = [];
  for (let dia = 1; dia <= 210; dia++) {
    const periodo = getPeriodo(dia);
    const p = {};
    for (const param of Object.keys(vars)) {
      const [lo, hi] = getSubRange(param, periodo, vars);
      p[param] = randIn(lo, hi);
    }
    diasParams.push(p);
  }

  // TCH = meta anual / total de horas disponíveis nos 210 dias
  const totalHoras = sumArr(
    diasParams.map((p) => (p.disponibilidadeGeral / 100) * 24),
  );
  const tch = metaAnual / totalHoras;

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

// ─── Componente de gráfico de barras ─────────────────────────────────────────
const GraficoBarra = ({ titulo, labels, datasets, unidade }) => {
  const canvasRef = useRef(null);
  const instancia = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    instancia.current?.destroy();
    instancia.current = new Chart(canvasRef.current, {
      type: "bar",
      data: { labels, datasets },
      options: {
        responsive: true,
        plugins: {
          legend: { display: datasets.length > 1, position: "top" },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                ` ${ctx.dataset.label}: ${fmt(ctx.raw, 0)} ${unidade}`,
            },
          },
        },
        scales: {
          x: { stacked: false },
          y: {
            beginAtZero: true,
            title: { display: true, text: unidade },
          },
        },
      },
    });
    return () => instancia.current?.destroy();
  }, [labels, datasets, unidade]);

  return (
    <div className="bg-white rounded-lg shadow p-4 border border-gray-200">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">{titulo}</h3>
      <canvas ref={canvasRef} />
    </div>
  );
};

// ─── Página principal ─────────────────────────────────────────────────────────
const PlanSafra = () => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [calculando, setCalculando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [resultados, setResultados] = useState(null);
  const [erro, setErro] = useState(null);

  const [metaAnual, setMetaAnual] = useState(2000000);

  const [fixos, setFixos] = useState({
    temperaturaCaldo: 27,
    pressaoVapor: 1.5,
    brixXarope: 65,
    efiCaldeira: 82,
    deltaH: 0.6,
    seqEvap1: "VE",
    seqEvap2: "V1",
    seqEvap3: "V2",
    seqEvap4: "V3",
    seqEvap5: "V4",
    seqEvap6: "Parado",
  });

  const [vars, setVars] = useState({
    umidadeBagaco: { min: 50, max: 55 },
    fibraCana: { min: 12, max: 14.5 },
    disponibilidadeGeral: { min: 80, max: 100 },
    brixCaldoPrimario: { min: 14.25, max: 20 },
    polCaldoPrimario: { min: 11.25, max: 17 },
    brixLodo: { min: 7.2, max: 10.5 },
    polFiltrado: { min: 2.5, max: 9.5 },
    polXarope: { min: 40.31, max: 55.35 },
    brixMelFinal: { min: 65.21, max: 75.0 },
    purezMelFinal: { min: 53, max: 64.83 },
    vazBagCal1: { min: 30, max: 45 },
    vazBagCal2: { min: 30, max: 45 },
  });

  const handleFixo = (campo, valor) =>
    setFixos((prev) => ({ ...prev, [campo]: valor }));

  const handleVar = (param, tipo, valor) =>
    setVars((prev) => ({
      ...prev,
      [param]: { ...prev[param], [tipo]: parseFloat(valor) || 0 },
    }));

  const calcular = async () => {
    setCalculando(true);
    setErro(null);
    setProgresso(0);
    setResultados(null);
    try {
      const res = await gerarSafra(
        fixos,
        vars,
        parseFloat(metaAnual),
        setProgresso,
      );
      setResultados(res);
    } catch (e) {
      setErro(e.message || "Erro durante a simulação.");
    } finally {
      setCalculando(false);
      setProgresso(100);
    }
  };

  const opcoesEvap = [
    { value: "VE", label: "VE" },
    { value: "V1", label: "V1" },
    { value: "V2", label: "V2" },
    { value: "V3", label: "V3" },
    { value: "V4", label: "V4" },
    { value: "Parado", label: "Parado" },
  ];

  const paramsVarConfig = [
    { key: "umidadeBagaco", label: "Umidade do Bagaço (%)" },
    { key: "fibraCana", label: "Fibra da Cana (%)" },
    { key: "disponibilidadeGeral", label: "Disponibilidade Geral (%)" },
    { key: "brixCaldoPrimario", label: "Brix do Caldo Primário (º)" },
    { key: "polCaldoPrimario", label: "Pol do Caldo Primário (º)" },
    { key: "brixLodo", label: "Brix do Lodo (º)" },
    { key: "polFiltrado", label: "Pol do Filtrado (º)" },
    { key: "polXarope", label: "Pol do Xarope (º)" },
    { key: "brixMelFinal", label: "Brix do Mel Final (º)" },
    { key: "purezMelFinal", label: "Pureza do Mel Final (%)" },
    { key: "vazBagCal1", label: "Vazão Bagaço Caldeira 1 (t/h)" },
    { key: "vazBagCal2", label: "Vazão Bagaço Caldeira 2 (t/h)" },
  ];

  const labels = resultados?.mensal.map((m) => m.mes) ?? [];

  return (
    <div className="p-6">
      {calculando && (
        <LoadingOverlay message={`Simulando safra... ${progresso}%`} />
      )}

      <h1 className="text-2xl font-bold mb-1">Planejamento de Safra</h1>
      <p className="text-sm text-gray-500 mb-6">
        Simula 210 dias de safra (abril a outubro) com variação aleatória de 12
        parâmetros operacionais, sazonalidade de cana e balanço de vapor. Mix
        fixo: {MIX_ACUCAR}% açúcar / {100 - MIX_ACUCAR}% etanol.
      </p>

      {/* ── Botão de abertura do formulário ── */}
      <button
        onClick={() => setMenuAberto(!menuAberto)}
        className="rounded-md bg-gray-700 text-gray-50 hover:bg-gray-200 hover:text-gray-800 transition-colors font-bold py-4 px-6 shadow-md duration-300 w-full flex justify-between items-center group mb-4"
      >
        <div className="flex items-center space-x-3">
          <Keyboard size={24} className="mr-4" />
          <span className="text-lg">Inserir parâmetros da safra</span>
        </div>
        <span className="transform transition-transform duration-300 text-white group-hover:text-gray-800">
          {menuAberto ? "▲" : "▼"}
        </span>
      </button>

      {/* ── Formulário ── */}
      {menuAberto && (
        <div className="bg-white w-full rounded-md shadow p-6 border border-gray-800 mb-6 space-y-6">
          {/* Meta de moagem */}
          <div>
            <h3 className="text-lg font-bold mb-4">Meta de Moagem</h3>
            <div className="grid grid-cols-3 gap-4">
              <Input
                label="Meta anual de cana moída (ton)"
                type="number"
                placeholder="Ex: 2000000"
                value={metaAnual}
                onChange={(e) => setMetaAnual(e.target.value)}
              />
            </div>
            <p className="text-xs text-gray-400 mt-2">
              TCH será calculado automaticamente: TCH = meta / Σ(disponibilidade
              × 24h) ao longo dos 210 dias simulados.
            </p>
          </div>

          {/* Parâmetros fixos */}
          <FormSection title="Parâmetros Fixos de Processo">
            <Input
              label="Temperatura do Caldo Primário (ºC)"
              type="number"
              value={fixos.temperaturaCaldo}
              onChange={(e) => handleFixo("temperaturaCaldo", e.target.value)}
            />
            <Input
              label="Pressão do Vapor de Escape (kgf/cm²)"
              type="number"
              value={fixos.pressaoVapor}
              onChange={(e) => handleFixo("pressaoVapor", e.target.value)}
            />
            <Input
              label="Brix-alvo do Xarope (º)"
              type="number"
              value={fixos.brixXarope}
              onChange={(e) => handleFixo("brixXarope", e.target.value)}
            />
            <Input
              label="Eficiência da Caldeira (%)"
              type="number"
              min="0"
              max="100"
              value={fixos.efiCaldeira}
              onChange={(e) => handleFixo("efiCaldeira", e.target.value)}
            />
            <Input
              label="ΔH Vapor Turbina (MJ/kg)"
              type="number"
              step="0.01"
              value={fixos.deltaH}
              onChange={(e) => handleFixo("deltaH", e.target.value)}
            />
          </FormSection>

          {/* Sequência dos evaporadores */}
          <div>
            <h3 className="text-base font-semibold mb-3 text-gray-700">
              Sequência de Vapor — Evaporadores
            </h3>
            <div className="grid grid-cols-6 gap-3">
              {EVAP_NOMES.map((nome, i) => (
                <SelectInput
                  key={nome}
                  label={nome}
                  value={fixos[EVAP_CAMPOS[i]]}
                  onChange={(e) => handleFixo(EVAP_CAMPOS[i], e.target.value)}
                  options={opcoesEvap}
                />
              ))}
            </div>
          </div>

          {/* Faixas das variáveis */}
          <div>
            <h3 className="text-lg font-bold mb-1">Faixas Operacionais</h3>
            <p className="text-xs text-gray-400 mb-4">
              Para cada parâmetro, informe o limite mínimo e máximo. O sistema
              sorteia aleatoriamente dentro da sub-faixa adequada ao período da
              safra.
            </p>

            {/* Legenda de sazonalidade */}
            <div className="grid grid-cols-3 gap-3 mb-5 text-xs">
              <div className="rounded p-3 bg-green-50 border border-green-200">
                <p className="font-bold text-green-800 mb-1">
                  Período 1 — Dias 1–30 (Início)
                </p>
                <p className="text-green-700">
                  Umidade bagaço, Fibra: <b>média → máx</b>
                </p>
                <p className="text-green-700">
                  Brix/Pol caldo, Disponibilidade: <b>mín → média</b>
                </p>
                <p className="text-green-700">
                  Demais: <b>mín → máx</b>
                </p>
              </div>
              <div className="rounded p-3 bg-blue-50 border border-blue-200">
                <p className="font-bold text-blue-800 mb-1">
                  Período 2 — Dias 31–165 (Meio)
                </p>
                <p className="text-blue-700">
                  Todos os parâmetros: <b>mín → máx</b>
                </p>
              </div>
              <div className="rounded p-3 bg-orange-50 border border-orange-200">
                <p className="font-bold text-orange-800 mb-1">
                  Período 3 — Dias 166–210 (Fim)
                </p>
                <p className="text-orange-700">
                  Fibra, Umidade bagaço: <b>mín → média</b>
                </p>
                <p className="text-orange-700">
                  Demais: <b>média → máx</b>
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {paramsVarConfig.map(({ key, label }) => (
                <div
                  key={key}
                  className="grid grid-cols-3 gap-3 items-center border-b border-gray-100 pb-2"
                >
                  <span className="text-sm text-gray-700">{label}</span>
                  <Input
                    label="Mínimo"
                    type="number"
                    step="0.01"
                    value={vars[key].min}
                    onChange={(e) => handleVar(key, "min", e.target.value)}
                  />
                  <Input
                    label="Máximo"
                    type="number"
                    step="0.01"
                    value={vars[key].max}
                    onChange={(e) => handleVar(key, "max", e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={calcular}
            disabled={calculando}
            className="mt-2 w-full py-4 px-6 rounded-md bg-gray-800 text-white font-bold text-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md"
          >
            {calculando
              ? `Simulando... ${progresso}%`
              : "Gerar Safra (210 dias)"}
          </button>
        </div>
      )}

      {/* ── Erro ── */}
      {erro && (
        <div className="bg-red-50 border border-red-300 text-red-700 rounded-md p-4 mb-6">
          {erro}
        </div>
      )}

      {/* ── Resultados ── */}
      {resultados && (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <MetricCard
              title="Cana Moída"
              value={resultados.totais.toneladaCana}
              unit="toneladas"
              icon={Wheat}
              precision={0}
            />
            <MetricCard
              title="TCH Médio"
              value={resultados.totais.tch}
              unit="ton/h"
              icon={Gauge}
              precision={1}
            />
            <MetricCard
              title="Produção de Açúcar"
              value={resultados.totais.sacas}
              unit="sacas (50 kg)"
              icon={Package}
              precision={0}
            />
            <MetricCard
              title="Produção de Etanol"
              value={resultados.totais.alcool}
              unit="m³"
              icon={FlaskConical}
              precision={0}
            />
            <MetricCard
              title="Vapor Gerado"
              value={resultados.totais.vaporGerado}
              unit="ton"
              icon={Flame}
              precision={0}
            />
          </div>

          {/* Gráficos de produção */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GraficoBarra
              titulo="Produção de Açúcar por Mês (sc)"
              labels={labels}
              datasets={[
                {
                  label: "Açúcar",
                  data: resultados.mensal.map((m) => m.sacas),
                  backgroundColor: "#10b981cc",
                  borderColor: "#10b981",
                  borderWidth: 1,
                },
              ]}
              unidade="sc"
            />
            <GraficoBarra
              titulo="Produção de Etanol por Mês (m³)"
              labels={labels}
              datasets={[
                {
                  label: "Etanol",
                  data: resultados.mensal.map((m) => m.alcool),
                  backgroundColor: "#3b82f6cc",
                  borderColor: "#3b82f6",
                  borderWidth: 1,
                },
              ]}
              unidade="m³"
            />
          </div>

          {/* Balanço de vapor */}
          <GraficoBarra
            titulo="Balanço de Vapor por Mês — Gerado vs. Consumido VE (ton)"
            labels={labels}
            datasets={[
              {
                label: "Vapor Gerado (caldeiras)",
                data: resultados.mensal.map((m) => m.vaporGerado),
                backgroundColor: "#f97316cc",
                borderColor: "#f97316",
                borderWidth: 1,
              },
              {
                label: "Vapor VE Consumido",
                data: resultados.mensal.map((m) => m.vaporVE),
                backgroundColor: "#ef4444cc",
                borderColor: "#ef4444",
                borderWidth: 1,
              },
            ]}
            unidade="ton"
          />

          {/* Disponibilidade geral */}
          <GraficoBarra
            titulo="Disponibilidade Geral Média por Mês (%)"
            labels={labels}
            datasets={[
              {
                label: "Disponibilidade Geral (%)",
                data: resultados.mensal.map(
                  (m) => +m.disponMediaPct.toFixed(1),
                ),
                backgroundColor: "#8b5cf6cc",
                borderColor: "#8b5cf6",
                borderWidth: 1,
              },
            ]}
            unidade="%"
          />

          {/* Tabela mensal */}
          <div className="bg-white rounded-lg shadow border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-700 text-white">
                <tr>
                  <th className="px-4 py-3 text-left">Mês</th>
                  <th className="px-4 py-3 text-right">Cana (ton)</th>
                  <th className="px-4 py-3 text-right">Açúcar (sc)</th>
                  <th className="px-4 py-3 text-right">Etanol (m³)</th>
                  <th className="px-4 py-3 text-right">Vapor Gerado (ton)</th>
                  <th className="px-4 py-3 text-right">Vapor VE (ton)</th>
                  <th className="px-4 py-3 text-right">Balanço (ton)</th>
                </tr>
              </thead>
              <tbody>
                {resultados.mensal.map((m, i) => {
                  const balanco = m.vaporGerado - m.vaporVE;
                  return (
                    <tr
                      key={m.mes}
                      className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}
                    >
                      <td className="px-4 py-2 font-medium">{m.mes}</td>
                      <td className="px-4 py-2 text-right font-mono">
                        {fmt(m.toneladaCana)}
                      </td>
                      <td className="px-4 py-2 text-right font-mono">
                        {fmt(m.sacas)}
                      </td>
                      <td className="px-4 py-2 text-right font-mono">
                        {fmt(m.alcool)}
                      </td>
                      <td className="px-4 py-2 text-right font-mono">
                        {fmt(m.vaporGerado)}
                      </td>
                      <td className="px-4 py-2 text-right font-mono">
                        {fmt(m.vaporVE)}
                      </td>
                      <td
                        className={`px-4 py-2 text-right font-mono font-semibold ${
                          balanco >= 0 ? "text-emerald-700" : "text-red-600"
                        }`}
                      >
                        {balanco >= 0 ? "+" : ""}
                        {fmt(balanco)}
                      </td>
                    </tr>
                  );
                })}
                {/* Linha de totais */}
                <tr className="bg-gray-700 text-white font-bold">
                  <td className="px-4 py-2">Total Safra</td>
                  <td className="px-4 py-2 text-right font-mono">
                    {fmt(resultados.totais.toneladaCana)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {fmt(resultados.totais.sacas)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {fmt(resultados.totais.alcool)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {fmt(resultados.totais.vaporGerado)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {fmt(resultados.totais.vaporVE)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono">
                    {fmt(
                      resultados.totais.vaporGerado - resultados.totais.vaporVE,
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanSafra;
