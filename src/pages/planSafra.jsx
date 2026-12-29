import { useState, useRef, useEffect } from "react";
import { Chart, registerables } from "chart.js";
import { Keyboard, Wheat, Gauge, Package, FlaskConical, Flame } from "lucide-react";

import { CALDEIRAS_PADRAO, gerarSafra, MIX_ACUCAR } from "../calculos/safra";
import { AQUECIMENTO_PADRAO, EVAPORADORES_NOMES } from "../calculos/simulacao";
import Input from "../components/Input";
import SelectInput from "../components/SelectInput";
import FormSection from "../components/FormSection";
import LoadingOverlay from "../components/LoadingOverlay";
import MetricCard from "../components/MetricCard";
import CamposAquecimento from "../components/CamposAquecimento";

Chart.register(...registerables);

// ─── Constantes ───────────────────────────────────────────────────────────────
const EVAP_CAMPOS = [
  "seqEvap1",
  "seqEvap2",
  "seqEvap3",
  "seqEvap4",
  "seqEvap5",
  "seqEvap6",
];

// ─── Helpers gerais ───────────────────────────────────────────────────────────
const fmt = (v, d = 0) =>
  v == null || isNaN(v)
    ? "—"
    : Number(v).toLocaleString("pt-BR", { maximumFractionDigits: d });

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

const CAMPOS_CALDEIRAS = [
  ["pressaoVaporCal1", "Pressão do Vapor da Caldeira 1 (bar)"],
  ["tempSupCal1", "Temperatura do Vapor da Caldeira 1 (ºC)"],
  ["pressaoVaporCal2", "Pressão do Vapor da Caldeira 2 (bar)"],
  ["tempSupCal2", "Temperatura do Vapor da Caldeira 2 (ºC)"],
  ["tempAguaAlim", "Temperatura da Água de Alimentação (ºC)"],
  ["tempGasesCal1", "Temperatura dos Gases da Caldeira 1 (ºC)"],
  ["excessoArCal1", "Excesso de Ar da Caldeira 1 (%)"],
  ["tempGasesCal2", "Temperatura dos Gases da Caldeira 2 (ºC)"],
  ["excessoArCal2", "Excesso de Ar da Caldeira 2 (%)"],
  ["cinzaBagaco", "Cinza do Bagaço (%)"],
];

// ─── Página principal ─────────────────────────────────────────────────────────
const PlanSafra = () => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [calculando, setCalculando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [resultados, setResultados] = useState(null);
  const [erro, setErro] = useState(null);

  const [metaAnual, setMetaAnual] = useState(2000000);

  const [fixos, setFixos] = useState({
    extracaoMoenda: 96,
    temperaturaCaldo: 27,
    ...AQUECIMENTO_PADRAO,
    pressaoVapor: 1.5,
    brixXarope: 65,
    ...CALDEIRAS_PADRAO,
    etanolVinhaca: 0.058,
    etanolFlegmaca: 0.058,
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
        metaAnual,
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
          <CamposAquecimento dados={fixos} onMudar={handleFixo} />

          <FormSection title="Parâmetros Fixos de Processo">
            <Input
              label="Extração da Moenda (%)"
              type="number"
              placeholder="Ex: 96"
              min="0"
              max="100"
              value={fixos.extracaoMoenda}
              onChange={(e) => handleFixo("extracaoMoenda", e.target.value)}
            />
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
              label="Etanol na Vinhaça (ºINPM)"
              type="number"
              placeholder="Ex: 0,058"
              min="0"
              step="0.01"
              value={fixos.etanolVinhaca}
              onChange={(e) =>
                handleFixo("etanolVinhaca", e.target.value)
              }
            />
            <Input
              label="Etanol na Flegmaça (ºINPM)"
              type="number"
              placeholder="Ex: 0,058"
              min="0"
              step="0.01"
              value={fixos.etanolFlegmaca}
              onChange={(e) =>
                handleFixo("etanolFlegmaca", e.target.value)
              }
            />
          </FormSection>

          <FormSection title="Caldeiras">
            {CAMPOS_CALDEIRAS.map(([campo, label]) => (
              <Input
                key={campo}
                label={label}
                type="number"
                min="0"
                value={fixos[campo]}
                onChange={(e) => handleFixo(campo, e.target.value)}
              />
            ))}
          </FormSection>

          {/* Sequência dos evaporadores */}
          <div>
            <h3 className="text-base font-semibold mb-3 text-gray-700">
              Sequência de Vapor — Evaporadores
            </h3>
            <div className="grid grid-cols-6 gap-3">
              {EVAPORADORES_NOMES.map((nome, i) => (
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
