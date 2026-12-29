import { useState, useRef, useEffect } from "react";
import { Chart, registerables } from "chart.js";
import { Keyboard } from "lucide-react";

import * as PrevLib from "../assets/Library/PrevAcucarLib";
import * as PrevDestLib from "../assets/Library/PrevDestLib";
import Input from "../components/Input";
import SelectInput from "../components/SelectInput";
import FormSection from "../components/FormSection";
import LoadingOverlay from "../components/LoadingOverlay";

Chart.register(...registerables);

// ─── Lógica de distribuição de vapor (igual ao hook) ─────────────────────────
const EVAPORADORES_NOMES = [
  "Pré 3500",
  "Pré 3000",
  "Pré 2000",
  "Caixa 4",
  "Caixa 5",
  "Caixa 6",
];
const CAMPOS_VAPOR = [
  "seqEvaporador1",
  "seqEvaporador2",
  "seqEvaporador3",
  "seqEvaporador4",
  "seqEvaporador5",
  "seqEvaporador6",
];
const LISTA_EVAP_PADRAO = [3500, 2500, 2000, 2000, 1000, 1000];

const identificarEvaporadorParado = (dados) => {
  for (let i = 0; i < EVAPORADORES_NOMES.length; i++) {
    if (dados[CAMPOS_VAPOR[i]] === "Parado") return EVAPORADORES_NOMES[i];
  }
  return null;
};

const montarDistribuicaoVapor = (dados) => {
  const dist = {};
  for (let i = 0; i < EVAPORADORES_NOMES.length; i++) {
    const tipo = dados[CAMPOS_VAPOR[i]];
    if (tipo !== "Parado") dist[EVAPORADORES_NOMES[i]] = tipo;
  }
  return dist;
};

// ─── Cálculo puro de um ponto de mix ─────────────────────────────────────────
function simularPontoMix(dados, mix) {
  const Extracao = PrevLib.calcularMoenda({
    ton_cana_dia: parseFloat(dados.toneladaCana),
    disponi_agric: parseFloat(dados.disponibilidadeAgricola),
    disponi_clim: parseFloat(dados.disponibilidadeClimatica),
    disponi_indust: parseFloat(dados.disponibilidadeIndustrial),
    extra_terno: 0.7,
    umid_bag: parseFloat(dados.umidadeBagaço),
    brix_prim: parseFloat(dados.brixCaldoPrimario),
    pol_prim: parseFloat(dados.polCaldoPrimario),
    fibra_cana: parseFloat(dados.fibraCana),
    mix,
  });

  const ext = Extracao?.Extração;
  const vazCaldoFab = ext?.["Vazão de Caldo para a Fábrica (m³/h)"] || 0;
  const vazCaldoTotal = ext?.["Vazão de Caldo Primário (m³/h)"] || 0;
  const vazCaldoDest = vazCaldoTotal - vazCaldoFab;
  const disponibilidade = ext?.["Disponibilidade Geral (h)"] || 24;
  const tch = ext?.["Tonelada de Cana por hora"] || 0;

  let sacas = 0;
  let melFinal = 0;
  let vaporVE = 0;
  let filtroPrensa = null;

  // ─── Caminho do Açúcar ───────────────────────────────────────────────────
  if (mix > 0 && vazCaldoFab > 0.01) {
    try {
      const Regeneradores = PrevLib.calcularAquecimento({
        nome: "Aquecedor",
        temp_entrada: parseFloat(dados.temperaturaCaldoPrimario),
        brix: parseFloat(dados.brixCaldoPrimario),
        vaz_entrada: vazCaldoFab,
      });
      const temps_reg =
        Regeneradores?.Aquecedor?.["Lista de Temperaturas (ºC)"] || [];
      const ultimaTemp_reg =
        temps_reg.length > 0
          ? temps_reg[temps_reg.length - 1]
          : parseFloat(dados.temperaturaCaldoPrimario);

      const Caleacao = PrevLib.calcularBrixPosCaleacao(
        vazCaldoFab,
        parseFloat(dados.brixCaldoPrimario),
        tch,
      );

      const TrocadorCalor = PrevLib.calcularAquecimento({
        nome: "TrocadorCalor",
        temp_entrada: ultimaTemp_reg,
        brix: Caleacao?.Caleacao?.["Brix Saída (°Bx)"],
        vaz_entrada: Caleacao?.Caleacao?.["Vazão Caldo Saída (kg/h)"] / 1000,
      });
      const temps_tc =
        TrocadorCalor?.TrocadorCalor?.["Lista de Temperaturas (ºC)"] || [];
      const ultimaTemp_tc =
        temps_tc.length > 0 ? temps_tc[temps_tc.length - 1] : ultimaTemp_reg;

      const Flash = PrevLib.calcularBalaoFlash(
        Caleacao?.Caleacao?.["Vazão Caldo Saída (kg/h)"] / 1000 || 0,
        parseFloat(dados.brixCaldoPrimario),
        ultimaTemp_tc,
        99,
      );

      const FiltroRotativo = PrevLib.calcularFiltroRotativo(
        Flash?.["Balao Flash"]?.["Vazão de Saída do Balão Flash (ton/h)"] || 0,
        Flash?.["Balao Flash"]?.["Brix de Saída do Balão Flash (º)"] || 0,
      );

      const Decantador = PrevLib.calcularDecantador(
        FiltroRotativo?.["Filtro Rotativo"]?.[
          "Vazão de Saída do Filtro Rotativo (ton/h)"
        ] || 0,
        FiltroRotativo?.["Filtro Rotativo"]?.[
          "Brix de Saída do Filtro Rotativo (º)"
        ] || 0,
        0.17,
        parseFloat(dados.brixLodo),
        parseFloat(dados.polCaldo),
      );

      filtroPrensa = PrevLib.calcularFiltroPrensa(
        Decantador?.Decantador?.["Vazão de Lodo (ton/h)"] || 0,
        50,
        parseFloat(dados.brixLodo),
        0.3,
      );

      const PeneiraRotativa = PrevLib.calcularPeneiraRotativa(
        Decantador?.Decantador?.[
          "Vazão de Caldo na Saída do Decantador (ton/h)"
        ] || 0,
        Decantador?.Decantador?.["Brix do Caldo na Saída do Decantador (º)"] ||
          0,
      );

      const brixPeneira = parseFloat(
        PeneiraRotativa?.["Peneira Rotativa"]?.[
          "Brix de Saída da Peneira Rotativa (º)"
        ] || 0,
      );
      const vazaoPeneira = parseFloat(
        PeneiraRotativa?.["Peneira Rotativa"]?.[
          "Vazão de Caldo na Saída da Peneira Rotativa (ton/h)"
        ] || 0,
      );

      const Evaporadores = PrevLib.calcularEvaporadores({
        brix_inicial: brixPeneira,
        vaz_caldo: vazaoPeneira,
        temp_inicial: 99,
        press_vapor: parseFloat(dados.pressaoVapor) + 1,
        listaEvap: LISTA_EVAP_PADRAO,
        alvo_brix_final: [
          parseFloat(dados.brixXarope) - 1,
          parseFloat(dados.brixXarope) + 1,
        ],
        evaporadorParado: identificarEvaporadorParado(dados),
        distribuicaoVapor: montarDistribuicaoVapor(dados),
      });

      vaporVE =
        Evaporadores?.Evaporadores?.["Injeção de Vapor VE (ton/h)"] || 0;

      const vazFinalEvap =
        Evaporadores?.Evaporadores?.["Vazão de Caldo em Cada Efeito (kg/h)"] ||
        [];
      const vazXarope = vazFinalEvap[vazFinalEvap.length - 1] || 0;

      const Cozedores = PrevLib.calcularCozedores(
        vazXarope,
        Evaporadores?.Evaporadores?.["Brix Final (º)"],
        parseFloat(dados.polXarope),
        parseFloat(dados.brixMelF),
        parseFloat(dados.purezMelF),
        disponibilidade,
      );

      sacas = Cozedores?.Cozedores?.["Total de Sacas"] || 0;
      melFinal = Cozedores?.Cozedores?.["Vazão de Mel Final"] || 0;
    } catch {
      // continua com zeros
    }
  }

  // ─── Caminho da Destilação ───────────────────────────────────────────────
  let alcool = 0;
  if (mix < 100 && vazCaldoDest > 0.01) {
    try {
      const TanqueMistura = PrevDestLib.tanqMistura({
        mCaldo: vazCaldoDest,
        bCaldo: parseFloat(dados.brixCaldoPrimario),
        polCaldo: parseFloat(dados.polCaldoPrimario),
        mMel: melFinal,
        bMel: parseFloat(dados.brixMelF),
        purMel: parseFloat(dados.purezMelF),
        mFiltrado:
          filtroPrensa?.["Filtro Prensa"]?.["Vazão de Filtrado (ton/h)"] || 0,
        bFiltrado:
          filtroPrensa?.["Filtro Prensa"]?.["Brix do Filtrado (º)"] || 0,
        polFiltrado: parseFloat(dados.polFiltrado),
      });

      const Fermentacao = PrevDestLib.calFermentacao({
        mMosto:
          TanqueMistura?.["Tanque de Mistura"]?.["Vazão do Mosto (ton/h)"],
        bMosto: TanqueMistura?.["Tanque de Mistura"]?.["ºBrix do Mosto"],
        purMosto: TanqueMistura?.["Tanque de Mistura"]?.["Pureza do Mosto (%)"],
      });

      const vazIn =
        Fermentacao?.Fermentacao?.["Vazão do Vinho Fermentado (m³/h)"];
      const fracEtIn =
        Fermentacao?.Fermentacao?.["Concentração de Etanol no Vinho"];

      const ColunaAA1 = PrevDestLib.colunaMN({
        nome: "Coluna AA1",
        vazIn,
        fracEtIn,
        fracEtTopo: 0.92,
        fracEtLiq: 0.07,
        fracEtFundo: 0.01,
        disponiAgric: 100,
        disponiClima: 100,
        disponiIndust: 100,
      });

      const S1 = ColunaAA1?.["Coluna AA1"]?.S1 || 0;
      const S2 = ColunaAA1?.["Coluna AA1"]?.S2 || 0;
      const mEt_ret = S1 + S2;
      const fracEt_AA1 = mEt_ret > 0 ? (S1 * 0.94 + S2 * 0.05) / mEt_ret : 0;

      const ColunaB = PrevDestLib.colunaMN({
        nome: "Coluna B",
        vazIn: mEt_ret,
        fracEtIn: fracEt_AA1,
        fracEtTopo: 0.932,
        fracEtLiq: 0.058,
        fracEtFundo: 0.01,
        disponiAgric: 100,
        disponiClima: 100,
        disponiIndust: 100,
      });

      alcool = ColunaB?.["Coluna B"]?.["Total Produzido (m³/dia)"] || 0;
    } catch {
      // continua com zero
    }
  }

  return { mix, sacas, melFinal, vaporVE, alcool };
}

// ─── Helpers de formatação ────────────────────────────────────────────────────
const fmt = (v, dec = 2) =>
  v == null || isNaN(v) ? "—" : Number(v).toFixed(dec);

// ─── Cor do mapa de calor (vermelho → verde via HSL) ─────────────────────────
const heatColor = (value, min, max, higherIsBetter = true) => {
  if (max === min) return "transparent";
  const t = (value - min) / (max - min);
  const score = higherIsBetter ? t : 1 - t;
  const hue = Math.round(score * 120); // 0 = vermelho, 120 = verde
  return `hsla(${hue}, 70%, 88%, 0.9)`;
};

// ─── Componente de gráfico individual ────────────────────────────────────────
const GraficoLinha = ({ titulo, labels, dados: data, cor, unidade }) => {
  const canvasRef = useRef(null);
  const instancia = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    instancia.current?.destroy();
    instancia.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: `${titulo} (${unidade})`,
            data,
            borderColor: cor,
            backgroundColor: cor + "1a",
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${fmt(ctx.raw)} ${unidade}`,
            },
          },
        },
        scales: {
          x: { title: { display: true, text: "Mix p/ Açúcar (%)" } },
          y: {
            beginAtZero: true,
            title: { display: true, text: unidade },
          },
        },
      },
    });
    return () => instancia.current?.destroy();
  }, [labels, data, cor, titulo, unidade]);

  return (
    <div className="bg-white rounded-lg shadow p-4 border border-gray-200">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">{titulo}</h3>
      <canvas ref={canvasRef} />
    </div>
  );
};
// ─── Gráfico combinado: Açúcar + Álcool (dois eixos Y) ──────────────────────────────
const GraficoCombinado = ({ labels, dataSacas, dataAlcool }) => {
  const canvasRef = useRef(null);
  const instancia = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    instancia.current?.destroy();
    instancia.current = new Chart(canvasRef.current, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Produção de Açúcar (sc/dia)",
            data: dataSacas,
            borderColor: "#10b981",
            backgroundColor: "#10b9811a",
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointHoverRadius: 6,
            yAxisID: "yAcucar",
          },
          {
            label: "Produção de Álcool (m³/dia)",
            data: dataAlcool,
            borderColor: "#3b82f6",
            backgroundColor: "#3b82f61a",
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointHoverRadius: 6,
            yAxisID: "yAlcool",
          },
        ],
      },
      options: {
        responsive: true,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: true, position: "top" },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const unid = ctx.datasetIndex === 0 ? "sc/dia" : "m³/dia";
                return ` ${ctx.dataset.label.split(" ")[2]}: ${fmt(ctx.raw)} ${unid}`;
              },
            },
          },
        },
        scales: {
          x: { title: { display: true, text: "Mix p/ Açúcar (%)" } },
          yAcucar: {
            type: "linear",
            position: "left",
            beginAtZero: true,
            title: { display: true, text: "Açúcar (sc/dia)", color: "#10b981" },
            ticks: { color: "#10b981" },
            grid: { color: "#e5e7eb" },
          },
          yAlcool: {
            type: "linear",
            position: "right",
            beginAtZero: true,
            title: { display: true, text: "Álcool (m³/dia)", color: "#3b82f6" },
            ticks: { color: "#3b82f6" },
            grid: { drawOnChartArea: false },
          },
        },
      },
    });
    return () => instancia.current?.destroy();
  }, [labels, dataSacas, dataAlcool]);

  return (
    <div className="bg-white rounded-lg shadow p-4 border border-gray-200">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">
        Produção de Açúcar vs. Álcool por Mix
      </h3>
      <canvas ref={canvasRef} />
    </div>
  );
};
// ─── Página principal ─────────────────────────────────────────────────────────
const OscilMix = () => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [calculando, setCalculando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [resultados, setResultados] = useState(null);
  const [erro, setErro] = useState(null);

  const [dados, setDados] = useState({
    toneladaCana: 15000,
    umidadeBagaço: 52.2,
    fibraCana: 12.29,
    disponibilidadeIndustrial: 100,
    disponibilidadeAgricola: 100,
    disponibilidadeClimatica: 100,
    brixCaldoPrimario: 17.08,
    polCaldoPrimario: 14.21,
    temperaturaCaldoPrimario: 27,
    brixLodo: 8,
    polFiltrado: 6.2,
    pressaoVapor: 1.5,
    polXarope: 52.3,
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
  });

  const handleInputChange = (campo, valor) => {
    setDados((prev) => ({ ...prev, [campo]: valor }));
  };

  const calcular = async () => {
    setCalculando(true);
    setErro(null);
    setProgresso(0);
    setResultados(null);

    const pontos = [];
    for (let m = 0; m <= 100; m += 5) pontos.push(m);

    const res = [];
    try {
      for (let i = 0; i < pontos.length; i++) {
        setProgresso(Math.round((i / pontos.length) * 100));
        await new Promise((r) => setTimeout(r, 0)); // libera a UI
        res.push(simularPontoMix(dados, pontos[i]));
      }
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

  const mixLabels = resultados?.map((r) => `${r.mix}%`) ?? [];

  return (
    <div className="p-6">
      {calculando && <LoadingOverlay message={`Simulando... ${progresso}%`} />}

      <h1 className="text-2xl font-bold mb-2">Oscilação de Mix</h1>
      <h2 className="text-base mb-6 text-gray-500">
        Varia o mix de 0% a 100% (passo 5%) e analisa o impacto na produção de
        açúcar, álcool, mel final e demanda de vapor VE.
      </h2>

      {/* ─── Botão do formulário ─── */}
      <button
        onClick={() => setMenuAberto(!menuAberto)}
        className="rounded-md bg-gray-700 text-gray-50 hover:bg-gray-200 hover:text-gray-800 transition-colors font-bold py-4 px-6 shadow-md duration-300 w-full flex justify-between items-center group mb-4"
      >
        <div className="flex items-center space-x-3">
          <Keyboard size={24} className="mr-4" />
          <span className="text-lg">Clique para inserir dados do processo</span>
        </div>
        <span className="transform transition-transform duration-300 text-white group-hover:text-gray-800">
          {menuAberto ? "▲" : "▼"}
        </span>
      </button>

      {/* ─── Formulário ─── */}
      {menuAberto && (
        <div className="bg-white w-full rounded-md shadow p-6 border border-gray-800 mb-6">
          {/* Entrada de Cana */}
          <h3 className="text-lg font-bold mb-4">Entrada de Cana</h3>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <Input
              label="Tonelada de Cana do dia"
              type="number"
              placeholder="Ex: 9507"
              value={dados.toneladaCana}
              onChange={(e) =>
                handleInputChange("toneladaCana", e.target.value)
              }
            />
            <Input
              label="Umidade do Bagaço (%)"
              type="number"
              placeholder="Ex: 52,2"
              min="0"
              max="100"
              value={dados.umidadeBagaço}
              onChange={(e) =>
                handleInputChange("umidadeBagaço", e.target.value)
              }
            />
            <Input
              label="Fibra Cana (%)"
              type="number"
              placeholder="Ex: 12,29"
              min="0"
              max="100"
              value={dados.fibraCana}
              onChange={(e) => handleInputChange("fibraCana", e.target.value)}
            />
          </div>

          {/* Disponibilidade */}
          <FormSection title="Disponibilidade">
            <Input
              label="Disponibilidade Industrial (%)"
              type="number"
              placeholder="Ex: 100"
              min="0"
              max="100"
              value={dados.disponibilidadeIndustrial}
              onChange={(e) =>
                handleInputChange("disponibilidadeIndustrial", e.target.value)
              }
            />
            <Input
              label="Disponibilidade Agrícola (%)"
              type="number"
              placeholder="Ex: 100"
              min="0"
              max="100"
              value={dados.disponibilidadeAgricola}
              onChange={(e) =>
                handleInputChange("disponibilidadeAgricola", e.target.value)
              }
            />
            <Input
              label="Disponibilidade Climática (%)"
              type="number"
              placeholder="Ex: 100"
              min="0"
              max="100"
              value={dados.disponibilidadeClimatica}
              onChange={(e) =>
                handleInputChange("disponibilidadeClimatica", e.target.value)
              }
            />
          </FormSection>

          {/* Caldo Primário */}
          <FormSection title="Caldo Primário">
            <Input
              label="Brix do Caldo Primário (º)"
              type="number"
              placeholder="Ex: 17,08"
              min="0"
              max="100"
              value={dados.brixCaldoPrimario}
              onChange={(e) =>
                handleInputChange("brixCaldoPrimario", e.target.value)
              }
            />
            <Input
              label="Pol do Caldo Primário (º)"
              type="number"
              placeholder="Ex: 14,21"
              min="0"
              max="100"
              value={dados.polCaldoPrimario}
              onChange={(e) =>
                handleInputChange("polCaldoPrimario", e.target.value)
              }
            />
            <Input
              label="Temperatura do Caldo Primário (ºC)"
              type="number"
              placeholder="Ex: 27"
              value={dados.temperaturaCaldoPrimario}
              onChange={(e) =>
                handleInputChange("temperaturaCaldoPrimario", e.target.value)
              }
            />
          </FormSection>

          {/* Decantador */}
          <FormSection title="Decantador">
            <Input
              label="Retenção do Decantador (%)"
              type="number"
              placeholder="Ex: 17,00"
              min="0"
              max="100"
              value={dados.retenDecant}
              onChange={(e) => handleInputChange("retenDecant", e.target.value)}
            />
            <Input
              label="Brix do Lodo (º)"
              type="number"
              placeholder="Ex: 8"
              min="0"
              max="100"
              value={dados.brixLodo}
              onChange={(e) => handleInputChange("brixLodo", e.target.value)}
            />
            <Input
              label="Pol do Filtrado (º)"
              type="number"
              placeholder="Ex: 6,2"
              value={dados.polFiltrado}
              onChange={(e) => handleInputChange("polFiltrado", e.target.value)}
            />
          </FormSection>

          {/* Evaporadores */}
          <FormSection title="Evaporadores">
            <Input
              label="Pressão do Vapor de Escape (kgf/cm²)"
              type="number"
              placeholder="Ex: 1,5"
              min="0"
              value={dados.pressaoVapor}
              onChange={(e) =>
                handleInputChange("pressaoVapor", e.target.value)
              }
            />
            <Input
              label="Pol do Xarope (º)"
              type="number"
              placeholder="Ex: 58,46"
              min="0"
              max="100"
              value={dados.polXarope}
              onChange={(e) => handleInputChange("polXarope", e.target.value)}
            />
            <Input
              label="Brix do Xarope (º)"
              type="number"
              placeholder="Ex: 65"
              min="0"
              max="100"
              value={dados.brixXarope}
              onChange={(e) => handleInputChange("brixXarope", e.target.value)}
            />
          </FormSection>

          {/* Sequência de Vapor */}
          <div className="grid grid-cols-6 gap-4 mb-6">
            <SelectInput
              label="Pré 3500"
              value={dados.seqEvaporador1}
              onChange={(e) =>
                handleInputChange("seqEvaporador1", e.target.value)
              }
              options={opcoesEvap}
            />
            <SelectInput
              label="Pré 3000"
              value={dados.seqEvaporador2}
              onChange={(e) =>
                handleInputChange("seqEvaporador2", e.target.value)
              }
              options={opcoesEvap}
            />
            <SelectInput
              label="Pré 2000"
              value={dados.seqEvaporador3}
              onChange={(e) =>
                handleInputChange("seqEvaporador3", e.target.value)
              }
              options={opcoesEvap}
            />
            <SelectInput
              label="Caixa 4"
              value={dados.seqEvaporador4}
              onChange={(e) =>
                handleInputChange("seqEvaporador4", e.target.value)
              }
              options={opcoesEvap}
            />
            <SelectInput
              label="Caixa 5"
              value={dados.seqEvaporador5}
              onChange={(e) =>
                handleInputChange("seqEvaporador5", e.target.value)
              }
              options={opcoesEvap}
            />
            <SelectInput
              label="Caixa 6"
              value={dados.seqEvaporador6}
              onChange={(e) =>
                handleInputChange("seqEvaporador6", e.target.value)
              }
              options={opcoesEvap}
            />
          </div>

          {/* Cozedores / Mel Final */}
          <div>
            <h3 className="text-lg font-bold mb-4">Cozedores</h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Brix do Mel Final (º)"
                type="number"
                placeholder="Ex: 68,54"
                min="0"
                max="100"
                value={dados.brixMelF}
                onChange={(e) => handleInputChange("brixMelF", e.target.value)}
              />
              <Input
                label="Pureza do Mel Final (%)"
                type="number"
                placeholder="Ex: 53,35"
                min="0"
                max="100"
                value={dados.purezMelF}
                onChange={(e) => handleInputChange("purezMelF", e.target.value)}
              />
            </div>
          </div>
          <button
            onClick={calcular}
            disabled={calculando}
            className="mt-6 w-full py-4 px-6 rounded-md bg-gray-800 text-white font-bold text-lg hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md mb-6"
          >
            {calculando
              ? `Simulando... ${progresso}%`
              : "Simular Oscilação de Mix (0% → 100%)"}
          </button>
        </div>
      )}

      {/* ─── Erro ─── */}
      {erro && (
        <div className="bg-red-50 border border-red-300 text-red-700 rounded-md p-4 mb-6">
          {erro}
        </div>
      )}

      {/* ─── Resultados ─── */}
      {resultados && (
        <div className="space-y-8">
          {/* Gráficos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GraficoLinha
              titulo="Produção de Açúcar"
              labels={mixLabels}
              dados={resultados.map((r) => r.sacas)}
              cor="#10b981"
              unidade="sc/dia"
            />
            <GraficoLinha
              titulo="Produção de Álcool"
              labels={mixLabels}
              dados={resultados.map((r) => r.alcool)}
              cor="#3b82f6"
              unidade="m³/dia"
            />
            <GraficoLinha
              titulo="Mel Final"
              labels={mixLabels}
              dados={resultados.map((r) => r.melFinal)}
              cor="#f59e0b"
              unidade="ton/h"
            />
            <GraficoLinha
              titulo="Injeção de Vapor VE"
              labels={mixLabels}
              dados={resultados.map((r) => r.vaporVE)}
              cor="#ef4444"
              unidade="ton/h"
            />
          </div>

          {/* Gráfico combinado Açúcar vs Álcool */}
          <GraficoCombinado
            labels={mixLabels}
            dataSacas={resultados.map((r) => r.sacas)}
            dataAlcool={resultados.map((r) => r.alcool)}
          />

          {/* Tabela com mapa de calor */}
          <div className="bg-white rounded-lg shadow border border-gray-200 overflow-x-auto">
            {(() => {
              const sacasArr = resultados.map((r) => r.sacas);
              const alcoolArr = resultados.map((r) => r.alcool);
              const vaporArr = resultados.map((r) => r.vaporVE);
              const minSacas = Math.min(...sacasArr),
                maxSacas = Math.max(...sacasArr);
              const minAlcool = Math.min(...alcoolArr),
                maxAlcool = Math.max(...alcoolArr);
              const minVapor = Math.min(...vaporArr),
                maxVapor = Math.max(...vaporArr);

              return (
                <table className="w-full text-sm">
                  <thead className="bg-gray-700 text-white">
                    <tr>
                      <th className="px-4 py-3 text-left">Mix (%)</th>
                      <th className="px-4 py-3 text-right">
                        Açúcar (sc/dia)
                        <span className="ml-1 text-xs font-normal opacity-70">
                          ↓ melhor
                        </span>
                      </th>
                      <th className="px-4 py-3 text-right">
                        Álcool (m³/dia)
                        <span className="ml-1 text-xs font-normal opacity-70">
                          ↑ melhor
                        </span>
                      </th>
                      <th className="px-4 py-3 text-right">
                        Mel Final (ton/h)
                      </th>
                      <th className="px-4 py-3 text-right">
                        Vapor VE (ton/h)
                        <span className="ml-1 text-xs font-normal opacity-70">
                          ↓ melhor
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultados.map((r) => (
                      <tr key={r.mix} className="border-t border-gray-100">
                        <td className="px-4 py-2 font-medium">{r.mix}%</td>
                        <td
                          className="px-4 py-2 text-right font-mono"
                          style={{
                            backgroundColor: heatColor(
                              r.sacas,
                              minSacas,
                              maxSacas,
                              true,
                            ),
                          }}
                        >
                          {fmt(r.sacas, 0)}
                        </td>
                        <td
                          className="px-4 py-2 text-right font-mono"
                          style={{
                            backgroundColor: heatColor(
                              r.alcool,
                              minAlcool,
                              maxAlcool,
                              true,
                            ),
                          }}
                        >
                          {fmt(r.alcool)}
                        </td>
                        <td className="px-4 py-2 text-right font-mono">
                          {fmt(r.melFinal)}
                        </td>
                        <td
                          className="px-4 py-2 text-right font-mono"
                          style={{
                            backgroundColor: heatColor(
                              r.vaporVE,
                              minVapor,
                              maxVapor,
                              false,
                            ),
                          }}
                        >
                          {fmt(r.vaporVE)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              );
            })()}
          </div>

          {/* Legenda */}
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="font-medium">Legenda:</span>
            <span
              className="px-3 py-1 rounded"
              style={{ backgroundColor: "hsla(0,70%,88%,0.9)" }}
            >
              pior
            </span>
            <span
              className="px-3 py-1 rounded"
              style={{ backgroundColor: "hsla(60,70%,88%,0.9)" }}
            >
              intermediário
            </span>
            <span
              className="px-3 py-1 rounded"
              style={{ backgroundColor: "hsla(120,70%,88%,0.9)" }}
            >
              melhor
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default OscilMix;
