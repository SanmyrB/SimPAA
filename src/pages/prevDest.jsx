import { useState } from "react";
import {
  Keyboard,
  Droplets,
  Clock,
  Beaker,
  Vegan,
  Percent,
  BadgePlus,
  Gauge,
} from "lucide-react";

// Hooks e componentes customizados
import useCalculationDest from "../hooks/useCalculationDest";
import Input from "../components/Input";
import SelectInput from "../components/SelectInput";
import ModalDetalhes from "../components/ModalDetalhes";
import LoadingOverlay from "../components/LoadingOverlay";
import MetricCard from "../components/MetricCard";
import SectionHeader from "../components/SectionHeader";
import FormSection from "../components/FormSection";
import FluxoCalculoDest from "../components/FluxoCalculoDest";
import CamposAquecimento from "../components/CamposAquecimento";
import { AQUECIMENTO_PADRAO } from "../calculos/simulacao";

const PrevDest = () => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [modalAberto, setModalAberto] = useState(null);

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
    etanolVinhaca: 0.058,
    etanolFlegmaca: 0.058,
  });
  const {
    calculando,
    resultados,
    erro,
    calcularProducao,
    resultadosDestilacao,
    calculandoDestilacao,
    erroDestilacao,
    calcularDestilacao,
  } = useCalculationDest(dados);

  const opcoesEvaporadoresVap = [
    { value: "VE", label: "VE" },
    { value: "V1", label: "V1" },
    { value: "V2", label: "V2" },
    { value: "V3", label: "V3" },
    { value: "V4", label: "V4" },
    { value: "Parado", label: "Parado" },
  ];

  const handleInputChange = (campo, valor) => {
    setDados((prev) => ({
      ...prev,
      [campo]: valor,
    }));
  };

  // ✅ [FIX 2] handleEnviarDados definido: executa produção e em seguida destilação
  const handleEnviarDados = async () => {
    const resultadosProducao = await calcularProducao();
    if (resultadosProducao) {
      await calcularDestilacao(resultadosProducao);
    }
  };

  // ✅ [FIX 3] Estado de carregamento unificado para o label do botão
  const estaCalculando = calculando || calculandoDestilacao;
  const labelBotao = calculando
    ? "Calculando produção..."
    : calculandoDestilacao
      ? "Calculando destilação..."
      : "Calcular Produção";

  return (
    <div className="p-6 relative">
      <h1 className="text-2xl font-bold mb-4">
        Previsibilidade da Produção de Álcool
      </h1>
      <h2 className="text-xl mb-6 text-gray-600">
        Insira os dados de interesse para prever a produção de álcool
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

            {/* Sequência de Vapor dos Evaporadores */}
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

            {/* Cozedores */}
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

            {/* Destilação */}
            <div>
              <h3 className="text-lg font-bold mb-4">Destilação</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                <Input
                  label="Etanol na Vinhaça (ºINPM)"
                  type="number"
                  placeholder="Ex: 0,058"
                  min="0"
                  step="0.01"
                  value={dados.etanolVinhaca}
                  onChange={(e) =>
                    handleInputChange("etanolVinhaca", e.target.value)
                  }
                />
                <Input
                  label="Etanol na Flegmaça (ºINPM)"
                  type="number"
                  placeholder="Ex: 0,058"
                  min="0"
                  step="0.01"
                  value={dados.etanolFlegmaca}
                  onChange={(e) =>
                    handleInputChange("etanolFlegmaca", e.target.value)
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
                disabled={estaCalculando} // ✅ [FIX 3] Desabilitado durante ambas as etapas
                className={`px-6 py-2 rounded-md font-medium transition-colors ${
                  estaCalculando
                    ? "bg-gray-400 text-gray-200 cursor-not-allowed"
                    : "bg-gray-700 text-gray-50 hover:bg-gray-200 hover:text-gray-800"
                }`}
              >
                {labelBotao}{" "}
              </button>
            </div>
          </div>
        )}

        {/* Loading Overlay — Produção */}
        {calculando && <LoadingOverlay message="Calculando produção..." />}

        {/* ✅ [FIX 4] Loading Overlay — Destilação (estava ausente) */}
        {calculandoDestilacao && (
          <LoadingOverlay message="Calculando destilação..." />
        )}

        {/* Mensagem de Erro — Produção */}
        {erro && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex items-center">
              <div className="text-red-600 font-medium">{erro}</div>
            </div>
          </div>
        )}

        {/* Mensagem de Erro — Destilação */}
        {erroDestilacao && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex items-center">
              <div className="text-red-600 font-medium">{erroDestilacao}</div>
            </div>
          </div>
        )}

        {/* =====================================================================
            Resultados da Simulação
        ===================================================================== */}
        {resultados && resultadosDestilacao && (
          <div className="mt-10">
            <h2 className="text-xl font-semibold mb-4">
              Resultados da Simulação
            </h2>

            {/* ----------------------------------------------------------------
                EXTRAÇÃO
            ---------------------------------------------------------------- */}
            <div>
              <SectionHeader
                title="Extração"
                onInfoClick={() => setModalAberto("Extração")}
                infoTooltip="Ver detalhes da extração"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <MetricCard
                  title="Vazão de Caldo Misto p/ Destilaria"
                  value={
                    resultados.Extracao?.Extração?.[
                      "Vazão de Caldo Misto (m³/h)"
                    ] -
                    (resultados.Extracao?.Extração?.[
                      "Vazão de Caldo para a Fábrica (m³/h)"
                    ] ?? 0)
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

            {/* ----------------------------------------------------------------
                TANQUE DE MISTURA
            ---------------------------------------------------------------- */}
            <div>
              <SectionHeader
                title="Tanque de Mistura"
                onInfoClick={() => setModalAberto("TanqueMistura")}
                infoTooltip="Ver detalhes do Tanque de Mistura"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mb-8">
                <MetricCard
                  title="Vazão de Mel Final"
                  value={
                    resultados?.Cozedores?.Cozedores?.["Vazão de Mel Final"] ||
                    0
                  }
                  unit="ton/h"
                  icon={Beaker}
                />
                <MetricCard
                  title="Vazão de Filtrado"
                  value={
                    resultados?.FiltroPrensa?.["Filtro Prensa"]?.[
                      "Vazão de Filtrado (ton/h)"
                    ] || 0
                  }
                  unit="ton/h"
                  icon={BadgePlus}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                <MetricCard
                  title="Vazão de Mosto"
                  value={
                    resultadosDestilacao?.TanqueMistura?.[
                      "Tanque de Mistura"
                    ]?.["Vazão do Mosto (m³/h)"] || 0
                  }
                  unit="m³/h"
                  icon={Droplets}
                />
                <MetricCard
                  title="Brix do Mosto"
                  value={
                    resultadosDestilacao?.TanqueMistura?.[
                      "Tanque de Mistura"
                    ]?.["ºBrix do Mosto"] || 0
                  }
                  unit="º"
                  icon={Beaker}
                />
                <MetricCard
                  title="Pureza do Mosto"
                  value={
                    resultadosDestilacao?.TanqueMistura?.[
                      "Tanque de Mistura"
                    ]?.["Pureza do Mosto (%)"] || 0
                  }
                  unit="%"
                  icon={BadgePlus}
                />
              </div>
            </div>

            {/* ----------------------------------------------------------------
                FERMENTAÇÃO
            ---------------------------------------------------------------- */}
            <div>
              <SectionHeader
                title="Fermentação"
                onInfoClick={() => setModalAberto("Fermentacao")}
                infoTooltip="Ver detalhes da Fermentação"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <MetricCard
                  title="Vazão de Vinho Fermentado"
                  value={
                    resultadosDestilacao?.Fermentacao?.Fermentacao?.[
                      "Vazão do Vinho Fermentado (m³/h)"
                    ] || 0
                  }
                  unit="m³/h"
                  icon={Droplets}
                />
                {/* ✅ [FIX 5] Card de densidade do vinho — novo campo retornado pela lib */}
                <MetricCard
                  title="Densidade do Vinho"
                  value={
                    resultadosDestilacao?.Fermentacao?.Fermentacao?.[
                      "Densidade do Vinho (kg/m³)"
                    ] || 0
                  }
                  unit="kg/m³"
                  icon={Gauge}
                />
                <MetricCard
                  title="Vazão de Etanol Gerado"
                  value={
                    resultadosDestilacao?.Fermentacao?.Fermentacao?.[
                      "Vazão de Etanol Disponível (m³/h)"
                    ] || 0
                  }
                  unit="m³/h"
                  icon={Beaker}
                />
                <MetricCard
                  title="GLº do Vinho"
                  value={
                    resultadosDestilacao?.Fermentacao?.Fermentacao?.[
                      "GL do Vinho (% v/v)"
                    ] || 0
                  }
                  unit="º"
                  icon={BadgePlus}
                />
              </div>
            </div>

            {/* ----------------------------------------------------------------
                DESTILAÇÃO
            ---------------------------------------------------------------- */}
            <div>
              <SectionHeader title="Destilação" />

              {/* Coluna AA1 */}
              <div>
                <SectionHeader
                  title="Coluna AA1"
                  onInfoClick={() => setModalAberto("ColunaAA1")}
                  infoTooltip="Ver detalhes da Coluna AA1"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  <MetricCard
                    title="Vazão de Topo (S1)"
                    value={
                      resultadosDestilacao?.ColunaAA1?.["Coluna AA1"]?.[
                        "S1 (ton/h)"
                      ] || 0
                    }
                    unit="ton/h"
                    icon={Beaker}
                  />
                  <MetricCard
                    title="Vazão de Líquido (S2)"
                    value={
                      resultadosDestilacao?.ColunaAA1?.["Coluna AA1"]?.[
                        "S2 (ton/h)"
                      ] || 0
                    }
                    unit="ton/h"
                    icon={Beaker}
                  />
                  <MetricCard
                    title="Etanol Perdido no Fundo"
                    value={
                      resultadosDestilacao?.ColunaAA1?.["Coluna AA1"]?.[
                        "Etanol perdido (m³/h)"
                      ] || 0
                    }
                    unit="m³/h"
                    icon={Beaker}
                  />
                </div>
              </div>

              {/* Coluna B */}
              <div>
                <SectionHeader
                  title="Coluna B"
                  onInfoClick={() => setModalAberto("ColunaB")}
                  infoTooltip="Ver detalhes da Coluna B"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                  <MetricCard
                    title="Vazão de Topo — AEHC (S1)"
                    value={
                      resultadosDestilacao?.ColunaB?.["Coluna B"]?.[
                        "Vazão de AEHC (m³/h)"
                      ] || 0
                    }
                    unit="m³/h"
                    icon={Beaker}
                  />
                  <MetricCard
                    title="Etanol Perdido"
                    value={
                      resultadosDestilacao?.ColunaB?.["Coluna B"]?.[
                        "Etanol perdido (m³/h)"
                      ] || 0
                    }
                    unit="m³/h"
                    icon={Beaker}
                  />
                  {/* ✅ [FIX 6] Chave e unidade corrigidas para m³/dia */}
                  <MetricCard
                    title="Produção Diária de Etanol"
                    value={
                      resultadosDestilacao?.ColunaB?.["Coluna B"]?.[
                        "Total Produzido (m³/dia)"
                      ] || 0
                    }
                    unit="m³/dia"
                    icon={Beaker}
                  />
                  <MetricCard
                    title="Eficiência da Destilaria"
                    value={
                      resultadosDestilacao?.Destilaria?.[
                        "Eficiência da Destilaria (%)"
                      ] || 0
                    }
                    unit="% do etanol do vinho"
                    icon={Percent}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {(resultados || resultadosDestilacao) && (
          <div className="mt-10">
            {/*
              <FluxoCalculoDest
                resultados={resultados}
                resultadosDestilacao={resultadosDestilacao}
                dados={dados}
              />
            */}
          </div>
        )}

        {modalAberto === "Extração" && (
          <ModalDetalhes
            titulo="Detalhes da Extração"
            dados={resultados?.Extracao?.Extração}
            onClose={() => setModalAberto(null)}
          />
        )}
        {modalAberto === "TanqueMistura" && (
          <ModalDetalhes
            titulo="Detalhes do Tanque de Mistura"
            dados={resultadosDestilacao?.TanqueMistura?.["Tanque de Mistura"]}
            onClose={() => setModalAberto(null)}
          />
        )}
        {modalAberto === "Fermentacao" && (
          <ModalDetalhes
            titulo="Detalhes da Fermentação"
            dados={resultadosDestilacao?.Fermentacao?.Fermentacao}
            onClose={() => setModalAberto(null)}
          />
        )}
        {modalAberto === "ColunaAA1" && (
          <ModalDetalhes
            titulo="Detalhes da Coluna AA1"
            dados={resultadosDestilacao?.ColunaAA1?.["Coluna AA1"]}
            onClose={() => setModalAberto(null)}
          />
        )}
        {modalAberto === "ColunaB" && (
          <ModalDetalhes
            titulo="Detalhes da Coluna B"
            dados={resultadosDestilacao?.ColunaB?.["Coluna B"]}
            onClose={() => setModalAberto(null)}
          />
        )}
      </div>
    </div>
  );
};

export default PrevDest;
