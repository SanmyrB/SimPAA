import { useState } from "react";
import { Chart, registerables } from "chart.js";
import {
  Keyboard,
  Info,
  Droplets,
  Clock,
  Scale,
  Thermometer,
  Snail,
  Biohazard,
  Wind,
  Waves,
  Beaker,
  Vegan,
  CakeSlice,
  Percent,
  Candy,
  Shell,
} from "lucide-react";

// Hooks e componentes customizados
import { usePrevAcucarCalculation } from "../hooks/useCalculationAcucar";
import Input from "../components/Input";
import ModalDetalhes from "../components/ModalDetalhes";
import LoadingOverlay from "../components/LoadingOverlay";
import ChartContainer from "../components/ChartContainer";
import ChartWrapper from "../components/ChartWrapper";
import MetricCard from "../components/MetricCard";
import SectionHeader from "../components/SectionHeader";
import FormSection from "../components/FormSection";
import SelectInput from "../components/SelectInput";
import { Grafico, GraficoBrixEvaporadores, CORES } from "../components/Charts";
import FluxoCalculoAcucar from "../components/FluxoCalculoAcucar";
import CamposAquecimento from "../components/CamposAquecimento";
import { AQUECIMENTO_PADRAO } from "../calculos/simulacao";

// Configuração do Chart.js
Chart.register(...registerables);

// ─── Constantes do Fluxograma ───────────────────────────────────────────────
const VAPOR_CORES = {
  VE: {
    badge: "bg-blue-600 text-white",
    border: "border-blue-300",
    card: "bg-blue-50",
  },
  V1: {
    badge: "bg-emerald-600 text-white",
    border: "border-emerald-300",
    card: "bg-emerald-50",
  },
  V2: {
    badge: "bg-amber-500 text-white",
    border: "border-amber-300",
    card: "bg-amber-50",
  },
  V3: {
    badge: "bg-violet-600 text-white",
    border: "border-violet-300",
    card: "bg-violet-50",
  },
  V4: {
    badge: "bg-rose-600 text-white",
    border: "border-rose-300",
    card: "bg-rose-50",
  },
  Condensado: {
    badge: "bg-gray-500 text-white",
    border: "border-gray-300",
    card: "bg-gray-50",
  },
};

const EVAP_FISICOS = [
  "Pré 3500",
  "Pré 3000",
  "Pré 2000",
  "Caixa 4",
  "Caixa 5",
  "Caixa 6",
];

const FluxogramaVapor = ({ sistemaEvaporadores, evaporadoresValores }) => {
  if (!sistemaEvaporadores) return null;

  const {
    evaporadorParado,
    evaporadoresParados = [],
    sequenciaAtiva,
    distribuicaoVapor,
  } = sistemaEvaporadores;

  // Conjunto de todos os evaporadores parados (suporta múltiplos)
  const parados = new Set(
    evaporadoresParados.length > 0
      ? evaporadoresParados
      : evaporadorParado
        ? [evaporadorParado]
        : [],
  );

  // Índice de cada evaporador ativo dentro de sequenciaAtiva (ordenado por área)
  const posNaSequencia = {};
  sequenciaAtiva.forEach((nome, i) => {
    posNaSequencia[nome] = i;
  });

  const vaporSaida = (nome) => {
    const pos = posNaSequencia[nome];
    if (pos === undefined) return null;
    return pos === sequenciaAtiva.length - 1 ? "Condensado" : `V${pos + 1}`;
  };

  const getVal = (nome, chave) => {
    const pos = posNaSequencia[nome];
    if (pos === undefined) return null;
    return evaporadoresValores?.[chave]?.[pos] ?? null;
  };

  const getBrixSaida = (nome) => {
    const pos = posNaSequencia[nome];
    if (pos === undefined) return null;
    return evaporadoresValores?.["Brix Efeitos (º)"]?.[pos + 1] ?? null;
  };

  const fmt = (v) => (v != null && Number.isFinite(v) ? v.toFixed(1) : "–");
  const fmtBrix = (v) => (v != null && Number.isFinite(v) ? v.toFixed(1) : "–");

  const corVapor = (tipo) => VAPOR_CORES[tipo] || VAPOR_CORES["Condensado"];

  // Mapa: classe de vapor → lista de evaporadores receptores
  const roteamento = {};
  for (const [evap, tipo] of Object.entries(distribuicaoVapor)) {
    if (!roteamento[tipo]) roteamento[tipo] = [];
    roteamento[tipo].push(evap);
  }

  return (
    <div className="bg-white rounded-md shadow p-6 border border-gray-200 mb-8">
      <h4 className="font-semibold text-gray-900 mb-1">
        Fluxograma de Distribuição de Vapor
      </h4>

      {/* Caminho do caldo */}
      <div className="flex flex-wrap items-center gap-1 text-sm text-gray-500 mb-5">
        <span className="font-medium text-gray-700">Fluxo de caldo:</span>
        {sequenciaAtiva.map((nome, i) => (
          <span key={nome} className="flex items-center gap-1">
            <span className="px-2 py-0.5 bg-gray-100 border border-gray-300 rounded text-gray-700 font-medium text-xs">
              {nome}
            </span>
            {i < sequenciaAtiva.length - 1 && (
              <span className="text-gray-400 text-xs">→</span>
            )}
          </span>
        ))}
      </div>

      {/* Cards dos evaporadores */}
      <div className="grid grid-cols-6 gap-2">
        {EVAP_FISICOS.map((nome) => {
          const parado = parados.has(nome);
          const tipoEntrada = distribuicaoVapor[nome];
          const tipoSaida = vaporSaida(nome);
          const vazEntrada = getVal(
            nome,
            "Lista Vapor Entrada por Efeito (kg/h)",
          );
          const vapGerado = getVal(nome, "Lista de Vapores Gerados (kg/h)");
          const sangria = getVal(
            nome,
            "Lista de Sangrias em cada efeito (kg/h)",
          );
          const brixSaida = getBrixSaida(nome);
          const coresEnt = tipoEntrada ? corVapor(tipoEntrada) : null;
          const coresSai = tipoSaida ? corVapor(tipoSaida) : null;

          if (parado) {
            return (
              <div key={nome} className="flex flex-col items-center gap-0.5">
                {/* Espaçador para alinhar com os badges de entrada */}
                <div className="h-12" />
                <div className="w-full border-2 border-dashed border-gray-300 rounded-lg p-3 bg-gray-50 text-center flex flex-col justify-center min-h-20">
                  <div className="text-xs font-bold text-gray-400">{nome}</div>
                  <span className="text-xs text-white bg-gray-400 rounded px-1 mt-1 self-center">
                    PARADO
                  </span>
                </div>
                <div className="h-12" />
              </div>
            );
          }

          return (
            <div
              key={nome}
              className="flex flex-col items-center gap-0.5 text-center"
            >
              {/* Vapor entrada */}
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  coresEnt?.badge ?? ""
                }`}
              >
                {tipoEntrada}
              </span>
              <span className="text-xs text-gray-500">
                {fmt(vazEntrada)} t/h
              </span>
              <span className="text-gray-400 text-sm leading-none">↓</span>

              {/* Corpo do evaporador */}
              <div
                className={`w-full border-2 ${
                  coresEnt?.border ?? "border-gray-300"
                } rounded-lg p-2 ${
                  coresEnt?.card ?? "bg-white"
                } min-h-20 flex flex-col justify-center`}
              >
                <div className="text-xs font-bold text-gray-800">{nome}</div>
                {brixSaida != null && (
                  <div className="text-xs text-gray-600 mt-1">
                    Brix: {fmtBrix(brixSaida)}°
                  </div>
                )}
                {sangria != null && sangria > 1 && (
                  <div className="text-xs text-gray-500 mt-0.5">
                    Sangria: {fmt(sangria)} t/h
                  </div>
                )}
              </div>

              {/* Vapor saída */}
              <span className="text-gray-400 text-sm leading-none">↓</span>
              <span className="text-xs text-gray-500">
                {fmt(vapGerado)} t/h
              </span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  coresSai?.badge ?? ""
                }`}
              >
                {tipoSaida}
              </span>
            </div>
          );
        })}
      </div>

      {/* Roteamento de vapor */}
      <div className="mt-5 pt-4 border-t border-gray-200">
        <h5 className="text-sm font-semibold text-gray-700 mb-2">
          Roteamento de Vapor
        </h5>
        <div className="flex flex-wrap gap-4">
          {/* VE primeiro */}
          {roteamento["VE"] && (
            <div className="flex items-center gap-2 text-sm">
              <span className="font-bold px-2 py-0.5 rounded-full bg-blue-600 text-white text-xs">
                VE
              </span>
              <span className="text-gray-500">→</span>
              <span className="text-gray-700">
                {roteamento["VE"].join(", ")}
              </span>
            </div>
          )}
          {/* V1, V2, ... por evaporador gerador */}
          {sequenciaAtiva.slice(0, -1).map((gerador, i) => {
            const classe = `V${i + 1}`;
            const receptores = roteamento[classe];
            if (!receptores || receptores.length === 0) return null;
            const coresG = corVapor(classe);
            return (
              <div key={classe} className="flex items-center gap-2 text-sm">
                <span
                  className={`font-bold px-2 py-0.5 rounded-full text-xs ${
                    coresG.badge
                  }`}
                >
                  {classe}
                </span>
                <span className="text-gray-400 text-xs">({gerador})</span>
                <span className="text-gray-500">→</span>
                <span className="text-gray-700">{receptores.join(", ")}</span>
              </div>
            );
          })}
          {/* Último efeito → barométrico */}
          {sequenciaAtiva.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="font-bold px-2 py-0.5 rounded-full bg-gray-500 text-white text-xs">
                Condensado
              </span>
              <span className="text-gray-400 text-xs">
                ({sequenciaAtiva[sequenciaAtiva.length - 1]})
              </span>
              <span className="text-gray-500">→ barométrico</span>
            </div>
          )}
        </div>
      </div>

      {/* Legenda */}
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="text-gray-500 font-medium">Legenda:</span>
        {Object.entries(VAPOR_CORES).map(([tipo, cores]) => (
          <span
            key={tipo}
            className={`px-2 py-0.5 rounded-full font-bold ${cores.badge}`}
          >
            {tipo}
          </span>
        ))}
      </div>
    </div>
  );
};

const PrevAcucar = () => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [modalAberto, setModalAberto] = useState(null);

  // Dados do formulário
  const [dados, setDados] = useState({
    toneladaCana: 15000,
    umidadeBagaço: 52.2,
    fibraCana: 12.29,
    extracaoMoenda: 96,
    disponibilidadeIndustrial: 100,
    disponibilidadeAgricola: 100,
    disponibilidadeClimatica: 100,
    brixCaldoPrimario: 17.08,
    polCaldoPrimario: 14.21,
    temperaturaCaldoPrimario: 27,
    ...AQUECIMENTO_PADRAO,
    modoEntradaFabrica: "mix",
    vazaoCaldoPrimario: 350,
    mixFabrica: 52,
    polCaldo: 16.11,
    brixLodo: 8,
    polFiltrado: 6.2,
    pressaoVapor: 1.5,
    polXarope: 53.3,
    brixXarope: 65,
    areaEvaporador: "1000",
    seqEvaporador1: "VE",
    seqEvaporador2: "V1",
    seqEvaporador3: "V2",
    seqEvaporador4: "V3",
    seqEvaporador5: "V4",
    seqEvaporador6: "Parado",
    brixMelF: 68.54,
    purezMelF: 53.35,
    retenDecant: 17.0,
  });

  // Hook de cálculo
  const { useCalculation } = usePrevAcucarCalculation();
  const {
    calculando,
    resultados,
    erro,
    calcularProducao,
    ultimaTemperaturaRegeneradores,
    ultimaTemperaturaTrocadorCalor,
  } = useCalculation(dados);

  const handleInputChange = (campo, valor) => {
    setDados((prev) => ({
      ...prev,
      [campo]: valor,
    }));
  };

  const handleEnviarDados = async () => {
    try {
      await calcularProducao();
      setMenuAberto(false);
    } catch (error) {
      console.error("Erro ao calcular:", error);
    }
  };

  // Opções para o select de evaporadores de vapor
  const opcoesEvaporadoresVap = [
    { value: "VE", label: "VE" },
    { value: "V1", label: "V1" },
    { value: "V2", label: "V2" },
    { value: "V3", label: "V3" },
    { value: "V4", label: "V4" },
    { value: "Parado", label: "Parado" },
  ];

  return (
    <div className="p-6">
      {/* Cabeçalho */}
      <h1 className="text-2xl font-bold mb-4">
        Previsibilidade de Produção de Açúcar
      </h1>
      <h2 className="text-xl mb-6 text-gray-600">
        Insira os dados de interesse para simular o processo de produção de
        açúcar
      </h2>

      <div className="space-y-6">
        {/* Seção de Dados de Entrada */}
        <h1 className="text-2xl font-bold mb-4">Dados de entrada</h1>

        {/* Botão para abrir menu */}
        <button
          onClick={() => setMenuAberto(!menuAberto)}
          className="rounded-md bg-gray-700 text-gray-50 hover:bg-gray-200 hover:text-gray-800 transition-colors font-bold py-4 px-6 shadow-md duration-300 w-full flex justify-between items-center group"
        >
          <div className="flex items-center space-x-3">
            <Keyboard size={24} className="mr-4 flex items-center" />
            <span className="text-lg">
              Clique para inserir dados de produção
            </span>
          </div>
          <span className="transform transition-transform duration-300 text-white group-hover:text-gray-800">
            {menuAberto ? "▲" : "▼"}
          </span>
        </button>

        {/* Formulário de Dados */}
        {menuAberto && (
          <div className="bg-white w-full rounded-md shadow p-6 border border-gray-800">
            {/* Entrada de Cana */}
            <h3 className="text-lg font-bold mb-4">Entrada de Cana</h3>
            <div className="grid grid-cols-3 md:grid-cols-3 lg:grid-cols-3 gap-4 mb-6">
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
                placeholder="Ex: 52,2 %"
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
                placeholder="Ex: 12,29 %"
                min="0"
                max="100"
                value={dados.fibraCana}
                onChange={(e) => handleInputChange("fibraCana", e.target.value)}
              />
              <Input
                label="Extração da Moenda (%)"
                type="number"
                placeholder="Ex: 96 %"
                min="0"
                max="100"
                value={dados.extracaoMoenda}
                onChange={(e) =>
                  handleInputChange("extracaoMoenda", e.target.value)
                }
              />
            </div>

            {/* Disponibilidade */}
            <FormSection title="Disponibilidade">
              <Input
                label="Disponibilidade Industrial"
                type="number"
                placeholder="Ex: 100 %"
                min="0"
                max="100"
                value={dados.disponibilidadeIndustrial}
                onChange={(e) =>
                  handleInputChange("disponibilidadeIndustrial", e.target.value)
                }
              />
              <Input
                label="Disponibilidade Agrícola"
                type="number"
                placeholder="Ex: 100 %"
                min="0"
                max="100"
                value={dados.disponibilidadeAgricola}
                onChange={(e) =>
                  handleInputChange("disponibilidadeAgricola", e.target.value)
                }
              />
              <Input
                label="Disponibilidade Climática"
                type="number"
                placeholder="Ex: 100 %"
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
                placeholder="Ex: 27 (ºC)"
                value={dados.temperaturaCaldoPrimario}
                onChange={(e) =>
                  handleInputChange("temperaturaCaldoPrimario", e.target.value)
                }
              />
            </FormSection>

            {/* Fábrica de Açúcar */}
            <div className="mb-6">
              <h3 className="text-lg font-bold mb-4">Fábrica de açúcar</h3>
              <div className="flex gap-2 mb-4">
                <button
                  type="button"
                  onClick={() =>
                    handleInputChange("modoEntradaFabrica", "vazao")
                  }
                  className={`px-4 py-2 rounded font-medium transition-colors ${
                    dados.modoEntradaFabrica === "vazao"
                      ? "bg-gray-700 text-white"
                      : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  }`}
                >
                  Vazão (m³/h)
                </button>
                <button
                  type="button"
                  onClick={() => handleInputChange("modoEntradaFabrica", "mix")}
                  className={`px-4 py-2 rounded font-medium transition-colors ${
                    dados.modoEntradaFabrica === "mix"
                      ? "bg-gray-700 text-white"
                      : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  }`}
                >
                  Mix (%)
                </button>
              </div>
              {dados.modoEntradaFabrica === "mix" ? (
                <Input
                  label="Mix para a Fábrica de Açúcar (%)"
                  type="number"
                  placeholder="Ex: 50"
                  min="0"
                  max="100"
                  value={dados.mixFabrica}
                  onChange={(e) =>
                    handleInputChange("mixFabrica", e.target.value)
                  }
                />
              ) : (
                <Input
                  label="Vazão de Caldo Misto para a Fábrica (m³/h)"
                  type="number"
                  placeholder="Ex: 211 (m³/h)"
                  value={dados.vazaoCaldoPrimario}
                  onChange={(e) =>
                    handleInputChange("vazaoCaldoPrimario", e.target.value)
                  }
                />
              )}
            </div>

            {/* Decantador */}
            <CamposAquecimento dados={dados} onMudar={handleInputChange} />

            <FormSection title="Decantador">
              <Input
                label="Retenção do Decantador (%)"
                type="number"
                placeholder="Ex: 17,00"
                min="0"
                max="100"
                value={dados.retenDecant}
                onChange={(e) =>
                  handleInputChange("retenDecant", e.target.value)
                }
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
                onChange={(e) =>
                  handleInputChange("polFiltrado", e.target.value)
                }
              />
            </FormSection>

            {/* Evaporadores */}
            <FormSection title="Evaporadores">
              <Input
                label="Pressão do Vapor de Espace (kgf/cm²)"
                type="number"
                placeholder="Ex: 1,5"
                min="0"
                max="100"
                value={dados.pressaoVapor}
                onChange={(e) =>
                  handleInputChange("pressaoVapor", e.target.value)
                }
              />
              <Input
                label="Pol do Xarope Flotado (º)"
                type="number"
                placeholder="Ex: 50,05"
                min="0"
                max="100"
                value={dados.polXarope}
                onChange={(e) => handleInputChange("polXarope", e.target.value)}
              />
              <Input
                label="Brix do Xarope Flotado (º)"
                type="number"
                placeholder="Ex: 65"
                min="0"
                max="100"
                value={dados.brixXarope}
                onChange={(e) =>
                  handleInputChange("brixXarope", e.target.value)
                }
              />
              {/*
              <SelectInput
                label="Escolha a área do evaporador parado:"
                value={dados.areaEvaporador}
                onChange={(e) =>
                  handleInputChange("areaEvaporador", e.target.value)
                }
                options={opcoesEvaporadores}
              />
              */}
            </FormSection>
            <div className="grid grid-cols-6 md:grid-cols-6 lg:grid-cols-6 gap-4 mb-6">
              <SelectInput
                label="Escolha o Vapor do Pré 3500"
                value={dados.seqEvaporador1}
                onChange={(e) =>
                  handleInputChange("seqEvaporador1", e.target.value)
                }
                options={opcoesEvaporadoresVap}
              />
              <SelectInput
                label="Escolha o Vapor do Pré 3000:"
                value={dados.seqEvaporador2}
                onChange={(e) =>
                  handleInputChange("seqEvaporador2", e.target.value)
                }
                options={opcoesEvaporadoresVap}
              />
              <SelectInput
                label="Escolha o Vapor do Pré 2000:"
                value={dados.seqEvaporador3}
                onChange={(e) =>
                  handleInputChange("seqEvaporador3", e.target.value)
                }
                options={opcoesEvaporadoresVap}
              />
              <SelectInput
                label="Escolha o Vapor da Caixa 4:"
                value={dados.seqEvaporador4}
                onChange={(e) =>
                  handleInputChange("seqEvaporador4", e.target.value)
                }
                options={opcoesEvaporadoresVap}
              />
              <SelectInput
                label="Escolha o Vapor da Caixa 5:"
                value={dados.seqEvaporador5}
                onChange={(e) =>
                  handleInputChange("seqEvaporador5", e.target.value)
                }
                options={opcoesEvaporadoresVap}
              />
              <SelectInput
                label="Escolha o Vapor da Caixa 6:"
                value={dados.seqEvaporador6}
                onChange={(e) =>
                  handleInputChange("seqEvaporador6", e.target.value)
                }
                options={opcoesEvaporadoresVap}
              />
            </div>
            <div>
              <h3 className="text-lg font-bold mb-4">Cozedores</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                <Input
                  label="Brix do Mel Final (º)"
                  type="number"
                  placeholder="Ex: 67,92"
                  min="0"
                  max="100"
                  value={dados.brixMelF}
                  onChange={(e) =>
                    handleInputChange("brixMelF", e.target.value)
                  }
                />
                <Input
                  label="Pureza do Mel Final (%)"
                  type="number"
                  placeholder="Ex: 58,26"
                  min="0"
                  max="100"
                  value={dados.purezMelF}
                  onChange={(e) =>
                    handleInputChange("purezMelF", e.target.value)
                  }
                />
              </div>
            </div>

            {/* Botões de Ação */}
            <div className="flex justify-end space-x-4 mt-8 pt-6 border-t border-gray-200">
              <button
                onClick={() => setMenuAberto(false)}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleEnviarDados}
                disabled={calculando}
                className={`px-6 py-2 rounded-md font-medium transition-colors ${
                  calculando
                    ? "bg-gray-400 text-gray-200 cursor-not-allowed"
                    : "bg-gray-700 text-gray-50 hover:bg-gray-200 hover:text-gray-800"
                }`}
              >
                {calculando ? "Calculando..." : "Calcular Produção"}
              </button>
            </div>
          </div>
        )}

        {/* Loading Overlay */}
        {calculando && <LoadingOverlay message="Calculando produção..." />}

        {/* Mensagem de Erro */}
        {erro && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex items-center">
              <div className="text-red-600 font-medium">{erro}</div>
            </div>
          </div>
        )}

        {/* Resultados da Simulação */}
        {resultados && (
          <div className="mt-10">
            <h2 className="text-xl font-semibold mb-4">
              Resultados da Simulação
            </h2>

            {/* ===================================== EXTRAÇÃO ===================================== */}
            <div>
              <SectionHeader
                title="Extração"
                onInfoClick={() => setModalAberto("Extração")}
                infoTooltip="Ver detalhes da extração"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <MetricCard
                  title="Vazão de Caldo Misto"
                  value={
                    resultados.Extracao?.Extração?.["Vazão de Caldo Misto (m³/h)"]
                  }
                  unit={`m³/h (${resultados.Extracao?.Extração?.["Brix do Caldo Misto (º)"]?.toFixed(2)} ºBx)`}
                  icon={Vegan}
                />
                <MetricCard
                  title="Disponibilidade"
                  value={
                    resultados.Extracao?.Extração?.["Disponibilidade Geral (h)"]
                  }
                  unit="horas"
                  icon={Clock}
                />
                <MetricCard
                  title="Água de Embebição"
                  value={
                    resultados.Extracao?.Extração?.[
                      "Vazão de Água de Embebição (ton/h)"
                    ]
                  }
                  unit={`ton/h (${resultados.Extracao?.Extração?.["Embebição (%)"]}% da fibra)`}
                  icon={Droplets}
                />
                <MetricCard
                  title="Mix p/ Açúcar"
                  value={resultados.Extracao?.Extração?.["Mix p/ Açúcar (%)"]}
                  unit="%"
                  icon={Percent}
                />
              </div>
            </div>

            {/* ===================================== TRATAMENTO ===================================== */}
            <SectionHeader title="Tratamento" />

            {/* ===================================== REGENERADORES ===================================== */}
            <div>
              <SectionHeader
                title="Regeneradores"
                onInfoClick={() => setModalAberto("Regeneradores")}
                infoTooltip="Ver detalhes dos regeneradores"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mb-8">
                <MetricCard
                  title="Velocidade por Unidade"
                  value={
                    resultados.Regeneradores?.Aquecedor?.[
                      "Velocidade por Unidade (m/s)"
                    ]
                  }
                  unit="m/s"
                  icon={Snail}
                />
                <MetricCard
                  title="Temperatura de Saída do Sistema"
                  value={ultimaTemperaturaRegeneradores}
                  unit="ºC"
                  icon={Thermometer}
                />
                <MetricCard
                  title="Fluido Quente Disponível"
                  value={resultados.Regeneradores?.Aquecedor?.["Vazão do Fluido Quente (ton/h)"]}
                  unit={`ton/h (sai a ${resultados.Regeneradores?.Aquecedor?.["Temperatura de Saída do Fluido Quente (ºC)"]} ºC)`}
                  icon={Waves}
                />
                <MetricCard
                  title="Área Necessária"
                  value={resultados.Regeneradores?.Aquecedor?.["Área Necessária (m²)"]}
                  unit={`m² (${resultados.Regeneradores?.Aquecedor?.["Área por Regenerador (m²)"]} por regenerador)`}
                  icon={Scale}
                />
              </div>
              {ultimaTemperaturaRegeneradores <
                resultados.Regeneradores?.Aquecedor?.[
                  "Temperatura Pedida (ºC)"
                ] && (
                <p className="mb-8 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  O fluido quente não tem calor para levar o caldo a{" "}
                  {
                    resultados.Regeneradores.Aquecedor[
                      "Temperatura Pedida (ºC)"
                    ]
                  }{" "}
                  ºC. Os trocadores de calor completam com vapor.
                </p>
              )}
            </div>

            {/* ===================================== SULFITAÇÃO E CALEAÇÃO ===================================== */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mb-8">
              {/* Sulfitação */}
              <div>
                <SectionHeader
                  title="Sulfitação"
                  onInfoClick={() => setModalAberto("Sulfitacao")}
                  infoTooltip="Ver detalhes da sulfitação"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <MetricCard
                    title="Vazão de Enxofre"
                    value={
                      resultados.Sulfitacao?.Sulfitacao?.[
                        "Vazão de Enxofre (kg/h)"
                      ]
                    }
                    unit="kg/h"
                    icon={Biohazard}
                  />
                  <MetricCard
                    title="Vazão de Oxigênio"
                    value={
                      resultados.Sulfitacao?.Sulfitacao?.[
                        "Vazão de Oxigênio (kg/h)"
                      ]
                    }
                    unit="kg/h"
                    icon={Wind}
                    precision={2}
                  />
                </div>
              </div>

              {/* Caleação */}
              <div>
                <SectionHeader
                  title="Caleação"
                  onInfoClick={() => setModalAberto("Caleacao")}
                  infoTooltip="Ver detalhes da caleação"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <MetricCard
                    title="Vazão de Cal"
                    value={
                      resultados.Caleacao?.Caleacao?.["Vazão de Cal (kg/h)"]
                    }
                    unit="kg/h"
                    icon={Beaker}
                  />
                  <MetricCard
                    title="Vazão de Água"
                    value={
                      resultados.Caleacao?.Caleacao?.["Vazão de Água (kg/h)"]
                    }
                    unit="kg/h"
                    icon={Waves}
                    precision={2}
                  />
                </div>
              </div>
            </div>

            {/* ===================================== TROCADOR DE CALOR ===================================== */}
            <div>
              <SectionHeader
                title="Trocador de Calor"
                onInfoClick={() => setModalAberto("TrocadorCalor")}
                infoTooltip="Ver detalhes do trocador de calor"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mb-8">
                <MetricCard
                  title="Velocidade do Caldo"
                  value={
                    resultados.TrocadorCalor?.TrocadorCalor?.[
                      "Velocidade (m/s)"
                    ]
                  }
                  unit="m/s"
                  icon={Snail}
                />
                <MetricCard
                  title="Temperatura de Saída"
                  value={ultimaTemperaturaTrocadorCalor}
                  unit="ºC"
                  icon={Thermometer}
                />
                <MetricCard
                  title="Demanda de Vapor"
                  value={resultados.TrocadorCalor?.TrocadorCalor?.["Consumo de vapor (t/h)"]}
                  unit={`ton/h (vapor do 1º efeito, a ${resultados.TrocadorCalor?.TrocadorCalor?.["Temperatura do Vapor (ºC)"]} ºC)`}
                  icon={Wind}
                />
                <MetricCard
                  title="Trocadores em Uso"
                  precision={0}
                  value={resultados.TrocadorCalor?.TrocadorCalor?.["Trocadores em Uso"]}
                  unit={`de ${resultados.TrocadorCalor?.TrocadorCalor?.["Trocadores Instalados"]} (área de ${resultados.TrocadorCalor?.TrocadorCalor?.["Área Necessária (m²)"]} m²)`}
                  icon={Scale}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mb-8">
                <ChartWrapper
                  title="Temperaturas no Trocador de Calor"
                  data={
                    resultados.TrocadorCalor?.TrocadorCalor?.[
                      "Lista de Temperaturas (ºC)"
                    ]
                  }
                >
                  <Grafico
                    dados={
                      resultados.TrocadorCalor?.TrocadorCalor?.[
                        "Lista de Temperaturas (ºC)"
                      ] || []
                    }
                    titulo="Temperaturas no Trocador de Calor"
                    cor={CORES.temperatura}
                    labelDataset="Temperatura (°C)"
                    unidadeMedida="°C"
                    mostrarDatalabels={true}
                    prefixoLabel="TC"
                    escalaMin={40}
                    escalaMax={(() => {
                      const dados =
                        resultados.TrocadorCalor?.TrocadorCalor?.[
                          "Lista de Temperaturas (ºC)"
                        ] || [];
                      const max = Math.max(...dados, 0);
                      return max === 0
                        ? 130
                        : Math.ceil(max * 1.2 * 10000) / 10000;
                    })()}
                    stepSize={10}
                  />
                </ChartWrapper>

                <ChartWrapper
                  title="Perdas de Carga Acumuladas no Trocador de Calor"
                  data={
                    resultados.TrocadorCalor?.TrocadorCalor?.[
                      "Lista de Perdas Acumuladas (kgf/cm²)"
                    ]
                  }
                >
                  <Grafico
                    dados={
                      resultados.TrocadorCalor?.TrocadorCalor?.[
                        "Lista de Perdas Acumuladas (kgf/cm²)"
                      ] || []
                    }
                    labels={[
                      "Inicial",
                      ...(
                        resultados.TrocadorCalor?.TrocadorCalor?.[
                          "Lista de Perdas Acumuladas (kgf/cm²)"
                        ]?.slice(1) || []
                      ).map((_, i) => `TC ${String(i + 1).padStart(2, "0")}`),
                    ]}
                    titulo="Perdas de Carga no Trocador de Calor"
                    cor={CORES.perda}
                    labelDataset="Perda (kgf/cm²)"
                    unidadeMedida="kgf/cm²"
                    tipo="bar"
                    beginAtZero={true}
                    escalaMin={0}
                    escalaMax={(() => {
                      const dados =
                        resultados.TrocadorCalor?.TrocadorCalor?.[
                          "Lista de Perdas Acumuladas (kgf/cm²)"
                        ] || [];
                      const max = Math.max(...dados, 0);
                      return max === 0
                        ? 0.2
                        : Math.ceil(max * 1.2 * 10000) / 10000;
                    })()}
                    casasDecimaisDatalabels={4} // Rótulos: 0.0015, 0.0023, 0.0038
                    casasDecimaisTooltip={4} // Tooltip: 0.001500, 0.002300
                    casasDecimaisEixoY={4}
                  />
                </ChartWrapper>
              </div>
            </div>

            {/* ===================================== BALÃO FLASH E DECANTADOR ===================================== */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mb-8">
              {/* Balão Flash */}
              <div>
                <SectionHeader
                  title="Balão Flash"
                  onInfoClick={() => setModalAberto("Flash")}
                  infoTooltip="Ver detalhes do balão flash"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <MetricCard
                    title="Brix do Caldo"
                    value={
                      resultados.Flash?.["Balao Flash"]?.[
                        "Brix de Saída do Balão Flash (º)"
                      ]
                    }
                    unit="º Brix"
                    icon={Scale}
                    precision={2}
                  />
                  <MetricCard
                    title="Vazão do Caldo"
                    value={
                      resultados.Flash?.["Balao Flash"]?.[
                        "Vazão de Saída do Balão Flash (m³/h)"
                      ]
                    }
                    unit="m³/h"
                    icon={Vegan}
                    precision={2}
                  />
                </div>
              </div>

              {/* Decantador */}
              <div>
                <SectionHeader
                  title="Decantador"
                  onInfoClick={() => setModalAberto("Decantador")}
                  infoTooltip="Ver detalhes do decantador"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <MetricCard
                    title="Brix do Caldo"
                    value={
                      resultados.Decantador?.Decantador?.[
                        "Brix do Caldo na Saída do Decantador (º)"
                      ]
                    }
                    unit="º Brix"
                    icon={Scale}
                    precision={2}
                  />
                  <MetricCard
                    title="Vazão do Caldo"
                    value={
                      resultados.Decantador?.Decantador?.[
                        "Vazão de Caldo na Saída do Decantador (m³/h)"
                      ]
                    }
                    unit="m³/h"
                    icon={Vegan}
                    precision={2}
                  />
                </div>
              </div>
            </div>

            {/* ===================================== FILTRO PRENSA ===================================== */}
            <div>
              <SectionHeader
                title="Filtro Prensa"
                onInfoClick={() => setModalAberto("FiltroPrensa")}
                infoTooltip="Ver detalhes do filtro prensa"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                <MetricCard
                  title="Brix do Filtrado"
                  value={
                    resultados.FiltroPrensa?.["Filtro Prensa"]?.[
                      "Brix do Filtrado (º)"
                    ]
                  }
                  unit="º Brix"
                  icon={Scale}
                  precision={2}
                />
                <MetricCard
                  title="Vazão de Torta"
                  value={
                    resultados.FiltroPrensa?.["Filtro Prensa"]?.[
                      "Massa da Torta (ton/h)"
                    ]
                  }
                  unit="ton/h"
                  icon={CakeSlice}
                  precision={2}
                />
                <MetricCard
                  title="Vazão de Filtrado"
                  value={
                    resultados.FiltroPrensa?.["Filtro Prensa"]?.[
                      "Vazão de Filtrado (m³/h)"
                    ]
                  }
                  unit="m³/h"
                  icon={Vegan}
                  precision={2}
                />
              </div>
            </div>

            {/* ===================================== EVAPORADORES ===================================== */}
            <div>
              <SectionHeader
                title="Evaporadores"
                onInfoClick={() => setModalAberto("Evaporadores")}
                infoTooltip="Ver detalhes dos evaporadores"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                <MetricCard
                  title="Vazão de Xarope"
                  value={
                    Array.isArray(
                      resultados.Evaporadores?.Evaporadores?.[
                        "Vazão de Caldo em Cada Efeito (kg/h)"
                      ],
                    )
                      ? resultados.Evaporadores.Evaporadores[
                          "Vazão de Caldo em Cada Efeito (kg/h)"
                        ][
                          resultados.Evaporadores.Evaporadores[
                            "Vazão de Caldo em Cada Efeito (kg/h)"
                          ].length - 1
                        ]
                      : resultados.Evaporadores?.Evaporadores?.[
                          "Vazão de Caldo em Cada Efeito (kg/h)"
                        ]
                  }
                  unit="ton/h"
                  icon={Vegan}
                  precision={2}
                />
                <MetricCard
                  title="Brix de Xarope Flotado"
                  value={
                    resultados.Evaporadores?.Evaporadores?.["Brix Final (º)"]
                  }
                  unit="º Brix"
                  icon={Scale}
                  precision={2}
                />
                <MetricCard
                  title="Injeção de Vapor VE"
                  value={
                    resultados.Evaporadores?.Evaporadores?.[
                      "Injeção de Vapor VE (ton/h)"
                    ]
                  }
                  unit="ton/h"
                  icon={Wind}
                  precision={2}
                />
              </div>

              {/* Gráfico de Brix dos Evaporadores */}
              <ChartContainer className="mb-8">
                <GraficoBrixEvaporadores
                  evaporadores={resultados.Evaporadores?.Evaporadores || {}}
                />
              </ChartContainer>

              {/* Gráficos dos Evaporadores */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mb-8">
                <ChartWrapper
                  title="Temperaturas nos Evaporadores"
                  data={
                    resultados.Evaporadores?.Evaporadores?.[
                      "Lista de Temperatura em cada Efeito (ºC)"
                    ]
                  }
                >
                  <Grafico
                    dados={
                      resultados.Evaporadores?.Evaporadores?.[
                        "Lista de Temperatura em cada Efeito (ºC)"
                      ] || []
                    }
                    labels={[
                      "Inicial",
                      ...(resultados.SistemaEvaporadores?.sequenciaAtiva || []),
                    ]}
                    titulo="Temperaturas nos Evaporadores"
                    cor={CORES.temperatura}
                    labelDataset="Temperatura (°C)"
                    unidadeMedida="°C"
                    mostrarDatalabels={true}
                    prefixoLabel="Evap"
                  />
                </ChartWrapper>

                <ChartWrapper
                  title="Vazões de Caldo nos Evaporadores"
                  data={
                    resultados.Evaporadores?.Evaporadores?.[
                      "Vazão de Caldo em Cada Efeito (kg/h)"
                    ]
                  }
                >
                  <Grafico
                    dados={
                      resultados.Evaporadores?.Evaporadores?.[
                        "Vazão de Caldo em Cada Efeito (kg/h)"
                      ] || []
                    }
                    labels={[
                      "Inicial",
                      ...(resultados.SistemaEvaporadores?.sequenciaAtiva || []),
                    ]}
                    titulo="Vazões de Caldo nos Evaporadores"
                    cor={CORES.vazao}
                    labelDataset="Vazão (ton/h)"
                    unidadeMedida="ton/h"
                    mostrarDatalabels={true}
                    prefixoLabel="Evap"
                  />
                </ChartWrapper>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mb-8">
                <ChartWrapper
                  title="Entrada de Vapor em cada Efeito"
                  data={
                    resultados.Evaporadores?.Evaporadores?.[
                      "Lista Vapor Entrada por Efeito (kg/h)"
                    ]
                  }
                >
                  <Grafico
                    dados={
                      resultados.Evaporadores?.Evaporadores?.[
                        "Lista Vapor Entrada por Efeito (kg/h)"
                      ] || []
                    }
                    labels={
                      resultados.Evaporadores?.Evaporadores?.[
                        "Lista Vapor Entrada por Efeito (kg/h)"
                      ] || []
                    }
                    labels={
                      resultados.SistemaEvaporadores?.sequenciaAtiva || []
                    }
                    titulo="Entrada de Vapor em cada Efeito"
                    cor={CORES.vapor}
                    labelDataset="Vapor (ton/h)"
                    unidadeMedida="ton/h"
                    tipo="bar"
                    beginAtZero={true}
                  />
                </ChartWrapper>

                <ChartWrapper
                  title="Sangria por Evaporador"
                  data={
                    resultados.Evaporadores?.Evaporadores?.[
                      "Lista de Sangrias em cada efeito (kg/h)"
                    ]
                  }
                >
                  <Grafico
                    dados={
                      resultados.Evaporadores?.Evaporadores?.[
                        "Lista de Sangrias em cada efeito (kg/h)"
                      ] || []
                    }
                    labels={
                      resultados.Evaporadores?.Evaporadores?.[
                        "Lista de Sangrias em cada efeito (kg/h)"
                      ] || []
                    }
                    labels={
                      resultados.SistemaEvaporadores?.sequenciaAtiva || []
                    }
                    titulo="Sangria por Evaporador"
                    cor={CORES.perda}
                    labelDataset="Sangria (ton/h)"
                    unidadeMedida="ton/h"
                    tipo="bar"
                    beginAtZero={true}
                  />
                </ChartWrapper>
              </div>
            </div>

            {/* ===================================== FLUXOGRAMA DE VAPOR ===================================== */}
            {resultados?.SistemaEvaporadores && (
              <div>
                <SectionHeader
                  title="Distribuição de Vapor"
                  onInfoClick={() => setModalAberto("DistribuicaoVapor")}
                  infoTooltip="Ver detalhes da distribuição de vapor"
                />
                <FluxogramaVapor
                  sistemaEvaporadores={resultados.SistemaEvaporadores}
                  evaporadoresValores={resultados.Evaporadores?.Evaporadores}
                />
              </div>
            )}

            {/* ===================================== CADEIAS DE VAPOR ===================================== */}
            {/*
            {resultados?.SistemaEvaporadores?.cadeiaVapor &&
              resultados.SistemaEvaporadores.cadeiaVapor.length > 0 && (
                <div>
                  <SectionHeader
                    title="Distribuição de Vapor nos Evaporadores"
                    onInfoClick={() => setModalAberto("DistribuicaoVapor")}
                    infoTooltip="Ver detalhes da distribuição de vapor"
                  />

                  <div className="bg-white rounded-md shadow p-6 border border-gray-200 mb-8">
                    <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
                      <h4 className="font-semibold text-blue-900 mb-2">
                        Status do Sistema
                      </h4>
                      <p className="text-blue-800">
                        <span className="font-medium">Evaporador Parado:</span>{" "}
                        {resultados.SistemaEvaporadores.evaporadorParado ||
                          "Nenhum"}
                      </p>
                      <p className="text-blue-800">
                        <span className="font-medium">
                          Evaporadores Ativos:
                        </span>{" "}
                        {resultados.SistemaEvaporadores.sequenciaAtiva.join(
                          " → ",
                        )}
                      </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-gray-900 mb-4">
                        Cadeias de Fluxo de Vapor
                      </h4>
                      <div className="space-y-4">
                        {resultados.SistemaEvaporadores.cadeiaVapor.map(
                          (cadeia, idx) => (
                            <div
                              key={idx}
                              className="p-4 bg-gray-50 border border-gray-200 rounded-md"
                            >
                              <p className="font-medium text-gray-900 mb-2">
                                Cadeia {idx + 1}: {cadeia.origem}
                              </p>
                              <p className="text-gray-700 mb-2 text-lg font-mono">
                                {cadeia.fluxo}
                              </p>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">
                                  Pressão de Entrada:
                                </span>{" "}
                                {cadeia.pressaoEntrada?.toFixed(2)} kgf/cm²
                              </p>
                              {cadeia.receptores &&
                                cadeia.receptores.length > 0 && (
                                  <div className="mt-3 text-sm">
                                    <p className="font-medium text-gray-700 mb-2">
                                      Detalhes dos Receptores:
                                    </p>
                                    <div className="space-y-1 ml-4">
                                      {(typeof cadeia.receptores[0] === "string"
                                        ? cadeia.receptores.map((r) => ({
                                            evaporador: r,
                                          }))
                                        : cadeia.receptores
                                      ).map((receptor, rIdx) => (
                                        <div
                                          key={rIdx}
                                          className="text-gray-600"
                                        >
                                          {receptor.evaporador || receptor}
                                          {receptor.pressao && (
                                            <span className="ml-2 text-gray-500">
                                              ({receptor.pressao.toFixed(2)}{" "}
                                              kgf/cm²)
                                            </span>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                            </div>
                          ),
                        )}
                      </div>
                    </div>

                    <div className="mt-6">
                      <h4 className="font-semibold text-gray-900 mb-4">
                        Mapa de Distribuição de Vapor
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border-collapse">
                          <thead className="bg-gray-200">
                            <tr>
                              <th className="border border-gray-300 px-4 py-2 text-left">
                                Evaporador
                              </th>
                              <th className="border border-gray-300 px-4 py-2 text-left">
                                Tipo de Vapor
                              </th>
                              <th className="border border-gray-300 px-4 py-2 text-left">
                                Descrição
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {Object.entries(
                              resultados.SistemaEvaporadores.distribuicaoVapor,
                            ).map(([evap, tipoVapor], idx) => {
                              let descricao = "";
                              if (tipoVapor === "VE") {
                                descricao = "Vapor Externo (1.5 kgf/cm²)";
                              } else {
                                descricao = `Vapor do ${tipoVapor}º evaporador da sequência ativa`;
                              }
                              return (
                                <tr
                                  key={idx}
                                  className={
                                    idx % 2 === 0 ? "bg-white" : "bg-gray-50"
                                  }
                                >
                                  <td className="border border-gray-300 px-4 py-2 font-medium">
                                    {evap}
                                  </td>
                                  <td className="border border-gray-300 px-4 py-2 font-mono font-bold text-blue-600">
                                    {tipoVapor}
                                  </td>
                                  <td className="border border-gray-300 px-4 py-2 text-gray-700">
                                    {descricao}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            */}
            {/* ===================================== COZEDORES ===================================== */}
            <div>
              <SectionHeader
                title="Produção de Açúcar"
                onInfoClick={() => setModalAberto("Cozedores")}
                infoTooltip="Ver detalhes dos cozedores"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                <MetricCard
                  title="Sacas Produzidas"
                  value={resultados.Cozedores?.Cozedores?.["Total de Sacas"]}
                  icon={Candy}
                  unit="sacas"
                  precision={0}
                />

                <MetricCard
                  title="SJM"
                  value={resultados.Cozedores?.Cozedores?.["SJM (%)"]}
                  icon={Percent}
                  unit="%"
                  precision={0}
                />

                <MetricCard
                  title="Vazão de Mel Final"
                  value={
                    resultados.Cozedores?.Cozedores?.["Vazão de Mel Final"]
                  }
                  icon={Shell}
                  unit="ton/h"
                  precision={0}
                />
              </div>
            </div>
          </div>
        )}

        {/*{resultados && (
          <div className="mt-10">
            <FluxoCalculoAcucar resultados={resultados} dados={dados} />
          </div>
        )}*/}

        {/* Modais */}
        {modalAberto === "Extração" && (
          <ModalDetalhes
            titulo="Detalhes da Extração"
            dados={resultados?.Extracao?.Extração}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "Evaporadores" && (
          <ModalDetalhes
            titulo="Detalhes dos Evaporadores"
            dados={resultados?.Evaporadores?.Evaporadores}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "Flash" && (
          <ModalDetalhes
            titulo="Detalhes do Balão Flash"
            dados={resultados?.Flash?.["Balao Flash"]}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "Decantador" && (
          <ModalDetalhes
            titulo="Detalhes do Decantador"
            dados={resultados?.Decantador?.Decantador}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "Regeneradores" && (
          <ModalDetalhes
            titulo="Detalhes dos Regeneradores"
            dados={resultados?.Regeneradores?.Aquecedor}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "TrocadorCalor" && (
          <ModalDetalhes
            titulo="Detalhes dos Trocadores de Calor"
            dados={resultados?.TrocadorCalor?.TrocadorCalor}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "Sulfitacao" && (
          <ModalDetalhes
            titulo="Detalhes da Sulfitação"
            dados={resultados?.Sulfitacao?.Sulfitacao}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "Caleacao" && (
          <ModalDetalhes
            titulo="Detalhes da Caleação"
            dados={resultados?.Caleacao?.Caleacao}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "FiltroPrensa" && (
          <ModalDetalhes
            titulo="Detalhes do Filtro Prensa"
            dados={resultados?.FiltroPrensa?.["Filtro Prensa"]}
            onClose={() => setModalAberto(null)}
          />
        )}
        {modalAberto === "Cozedores" && (
          <ModalDetalhes
            titulo="Detalhes dos Cozedores"
            dados={resultados?.Cozedores?.Cozedores}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "DistribuicaoVapor" && (
          <ModalDetalhes
            titulo="Distribuição de Vapor nos Evaporadores"
            dados={{
              "Evaporador Parado":
                resultados?.SistemaEvaporadores?.evaporadorParado || "Nenhum",
              "Sequência Ativa":
                resultados?.SistemaEvaporadores?.sequenciaAtiva?.join(" → ") ||
                "N/A",
              ...resultados?.SistemaEvaporadores?.distribuicaoVapor,
            }}
            onClose={() => setModalAberto(null)}
          />
        )}
      </div>
    </div>
  );
};

export default PrevAcucar;
