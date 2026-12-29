import { useState } from "react";

import {
  Keyboard,
  Droplets,
  Clock,
  Vegan,
  BatteryCharging,
  UtilityPole,
  Flame,
  Gauge,
  Thermometer,
  Activity,
} from "lucide-react";

import Input from "../components/Input";
import ModalDetalhes from "../components/ModalDetalhes";
import LoadingOverlay from "../components/LoadingOverlay";
import ChartContainer from "../components/ChartContainer";
import ChartWrapper from "../components/ChartWrapper";
import MetricCard from "../components/MetricCard";
import SectionHeader from "../components/SectionHeader";
import FormSection from "../components/FormSection";
import SelectInput from "../components/SelectInput";

import { usePrevVapCalculation } from "../hooks/useCalculationCald";

const prevVap = () => {
  const [menuAberto, setMenuAberto] = useState(false);
  const [modalAberto, setModalAberto] = useState(null);

  const [dados, setDados] = useState({
    toneladaCana: 15000,
    umidadeBagaço: 52.2,
    cinzaBagaco: 2,
    fibraCana: 12.29,
    disponibilidadeIndustrial: 100,
    disponibilidadeAgricola: 100,
    disponibilidadeClimatica: 100,
    vazBagacoCald3: 46.35,
    vazBagacoCald4: 75.7,
    // Caldeira 1 — ciclo a vapor
    pressaoVaporCald3: 22,
    tempSupCald3: 307,
    tempAguaAlimCald3: 105,
    // Caldeira 1 — combustão
    tempGasesCald3: 250,
    excessoArCald3: 40,
    // Caldeira 1 — balanço de vapor
    purgaCald3: 5,
    retornoCondensadoCald3: 75,
    // Caldeira 2 — ciclo a vapor
    pressaoVaporCald4: 42,
    tempSupCald4: 400,
    tempAguaAlimCald4: 105,
    // Caldeira 2 — combustão
    tempGasesCald4: 180,
    excessoArCald4: 30,
    // Caldeira 2 — balanço de vapor
    purgaCald4: 3,
    retornoCondensadoCald4: 75,
  });

  const { calculando, resultados, erro, calcularProducao } =
    usePrevVapCalculation(dados);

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

  return (
    <div className="p-6 relative">
      <h1 className="text-2xl font-bold mb-4">
        Previsibilidade da Produção de Vapor e Eletricidade
      </h1>
      <h2 className="text-xl mb-6 text-gray-600">
        Insira os dados de interesse para prever a produção de vapor e
        eletricidade
      </h2>

      <div className="space-y-6">
        <h1 className="text-2xl font-bold mb-4">Dados de entrada</h1>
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

        {menuAberto && (
          <div className="bg-white w-full rounded-md shadow p-6 border border-gray-800">
            <FormSection
              title="Entrada de Cana"
              className="[&>div]:md:grid-cols-4"
            >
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
                label="Cinza do Bagaço (%)"
                type="number"
                min="0"
                value={dados.cinzaBagaco}
                onChange={(e) =>
                  handleInputChange("cinzaBagaco", e.target.value)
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
            </FormSection>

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
            <div>
              <h3 className="text-lg font-bold mb-4">Caldeiras</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                <Input
                  label="Vazão de Bagaço para a Caldeira 3 (ton/h)"
                  type="number"
                  placeholder="Ex: 46,35"
                  min="0"
                  max="100"
                  value={dados.vazBagacoCald3}
                  onChange={(e) =>
                    handleInputChange("vazBagacoCald3", e.target.value)
                  }
                />
                <Input
                  label="Vazão de Bagaço para a Caldeira 4 (ton/h)"
                  type="number"
                  placeholder="Ex: 46,35"
                  min="0"
                  max="100"
                  value={dados.vazBagacoCald4}
                  onChange={(e) =>
                    handleInputChange("vazBagacoCald4", e.target.value)
                  }
                />
              </div>
            </div>
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                <Input
                  label="Temperatura dos Gases da Caldeira 3 (°C)"
                  type="number"
                  min="0"
                  value={dados.tempGasesCald3}
                  onChange={(e) =>
                    handleInputChange("tempGasesCald3", e.target.value)
                  }
                />
                <Input
                  label="Temperatura dos Gases da Caldeira 4 (°C)"
                  type="number"
                  min="0"
                  value={dados.tempGasesCald4}
                  onChange={(e) =>
                    handleInputChange("tempGasesCald4", e.target.value)
                  }
                />
                <Input
                  label="Excesso de Ar para a Caldeira 3 (%)"
                  type="number"
                  placeholder="Ex: 46,35"
                  min="0"
                  max="100"
                  value={dados.excessoArCald3}
                  onChange={(e) =>
                    handleInputChange("excessoArCald3", e.target.value)
                  }
                />
                <Input
                  label="Excesso de Ar para a Caldeira 4 (%)"
                  type="number"
                  placeholder="Ex: 46,35"
                  min="0"
                  max="100"
                  value={dados.excessoArCald4}
                  onChange={(e) =>
                    handleInputChange("excessoArCald4", e.target.value)
                  }
                />
              </div>
            </div>
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                <Input
                  label="Retorno de Condensado para a Caldeira 3 (%)"
                  type="number"
                  placeholder="Ex: 46,35"
                  min="0"
                  max="100"
                  value={dados.retornoCondensadoCald3}
                  onChange={(e) =>
                    handleInputChange("retornoCondensadoCald3", e.target.value)
                  }
                />
                <Input
                  label="Retorno de Condensado para a Caldeira 4 (%)"
                  type="number"
                  placeholder="Ex: 46,35"
                  min="0"
                  max="100"
                  value={dados.retornoCondensadoCald4}
                  onChange={(e) =>
                    handleInputChange("retornoCondensadoCald4", e.target.value)
                  }
                />
              </div>
            </div>
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                <Input
                  label="Temperatura da Água de Alimentação para a Caldeira 3 (°C)"
                  type="number"
                  placeholder="Ex: 46,35"
                  min="0"
                  max="100"
                  value={dados.tempAguaAlimCald3}
                  onChange={(e) =>
                    handleInputChange("tempAguaAlimCald3", e.target.value)
                  }
                />
                <Input
                  label="Temperatura da Água de Alimentação para a Caldeira 4 (°C)"
                  type="number"
                  placeholder="Ex: 46,35"
                  min="0"
                  max="100"
                  value={dados.tempAguaAlimCald4}
                  onChange={(e) =>
                    handleInputChange("tempAguaAlimCald4", e.target.value)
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
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4 mb-8">
                <MetricCard
                  title="Vazão de Bagaço Disponível"
                  value={
                    resultados.Extracao?.Extração?.["Vazão de Bagaço (ton/h)"]
                  }
                  unit="ton/h"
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
                  title="Sobra de Bagaço"
                  value={
                    resultados.Extracao?.Extração?.["Vazão de Bagaço (ton/h)"] -
                    dados.vazBagacoCald3 -
                    dados.vazBagacoCald4
                  }
                  unit="ton/h"
                  icon={Vegan}
                />
              </div>
            </div>
            {/* ===================================== PODER CALORÍFICO ===================================== */}
            <div>
              <SectionHeader
                title="Poder Calorífico do Bagaço"
                onInfoClick={() => setModalAberto("Poder Calorífico")}
                infoTooltip="Ver detalhes do Poder Calorífico"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                <MetricCard
                  title="PCI Úmido do Bagaço"
                  value={resultados.PoderesCalorificos?.pciUmido_MJ_kg}
                  unit="MJ/kg"
                  icon={Flame}
                  precision={2}
                />
                <MetricCard
                  title="PCS Seco do Bagaço"
                  value={resultados.PoderesCalorificos?.pcsSeco_kj_kg}
                  unit="kJ/kg"
                  icon={Flame}
                  precision={0}
                />
              </div>
            </div>
            {/* ===================================== CALDEIRAS ===================================== */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {[
                {
                  key: "VaporEletricidadeCald1",
                  label: "Caldeira 3",
                  modal: "Caldeira3",
                },
                {
                  key: "VaporEletricidadeCald2",
                  label: "Caldeira 4",
                  modal: "Caldeira4",
                },
              ].map(({ key, label, modal }) => {
                const c = resultados[key];
                return (
                  <div key={key}>
                    <SectionHeader
                      title={label}
                      onInfoClick={() => setModalAberto(modal)}
                      infoTooltip={`Ver detalhes da ${label}`}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <MetricCard
                        title="Eficiência (sobre o PCS)"
                        value={c?.Eficiencia?.efiCaldeira_pct}
                        unit="%"
                        icon={Gauge}
                        precision={1}
                      />
                      <MetricCard
                        title="Eficiência (sobre o PCI)"
                        value={c?.Eficiencia?.efiCaldeiraPCI_pct}
                        unit="%"
                        icon={Gauge}
                        precision={1}
                      />
                      <MetricCard
                        title="Vapor — Processo"
                        value={c?.Caldeira?.vazaoVaporProcesso_kg_s}
                        unit="kg/s"
                        icon={Activity}
                        precision={2}
                      />
                      <MetricCard
                        title="Vazão de Água de Alimentação"
                        value={c?.Caldeira?.vazaoAguaAlimentacao_kg_s}
                        unit="kg/s"
                        icon={Activity}
                        precision={2}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <MetricCard
                        title="Potência — Cogeração"
                        value={c?.Caldeira?.potEletricaCogeracao}
                        unit="MW"
                        icon={BatteryCharging}
                        precision={2}
                      />
                      <MetricCard
                        title="Potência — Condensação"
                        value={c?.Caldeira?.potEletricaCondensacao}
                        unit="MW"
                        icon={UtilityPole}
                        precision={2}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {modalAberto === "Extração" && (
          <ModalDetalhes
            titulo="Detalhes da Extração"
            dados={resultados?.Extracao?.Extração}
            onClose={() => setModalAberto(null)}
          />
        )}
        {modalAberto === "Poder Calorífico" && (
          <ModalDetalhes
            titulo="Detalhes do Poder Calorífico"
            dados={resultados?.PoderesCalorificos}
            onClose={() => setModalAberto(null)}
          />
        )}
        {modalAberto === "Caldeira3" && (
          <ModalDetalhes
            titulo="Detalhes da Caldeira 3"
            dados={{
              ...resultados?.VaporEletricidadeCald1?.Eficiencia,
              ...resultados?.VaporEletricidadeCald1?.Caldeira,
            }}
            onClose={() => setModalAberto(null)}
          />
        )}

        {modalAberto === "Caldeira4" && (
          <ModalDetalhes
            titulo="Detalhes da Caldeira 4"
            dados={{
              ...resultados?.VaporEletricidadeCald2?.Eficiencia,
              ...resultados?.VaporEletricidadeCald2?.Caldeira,
            }}
            onClose={() => setModalAberto(null)}
          />
        )}
      </div>
    </div>
  );
};

export default prevVap;
