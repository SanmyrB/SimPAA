import { useState } from "react";
import * as PrevLibVap from "../calculos/PrevVapLib";
import { simularExtracao } from "../calculos/simulacao";

export const usePrevVapCalculation = (dados) => {
  const [calculando, setCalculando] = useState(false);
  const [resultados, setResultados] = useState(null);
  const [erro, setErro] = useState(null);

  const validarDados = () => {
    const camposObrigatorios = [
      "toneladaCana",
      "umidadeBagaço",
      "fibraCana",
      "disponibilidadeIndustrial",
      "disponibilidadeAgricola",
      "disponibilidadeClimatica",
      "vazBagacoCald3",
      "vazBagacoCald4",
      "cinzaBagaco",
      "tempGasesCald3",
      "tempGasesCald4",
    ];

    for (const campo of camposObrigatorios) {
      if (!dados[campo] && dados[campo] !== 0) {
        throw new Error(`Campo obrigatório não preenchido: ${campo}`);
      }
    }

    // Validações específicas
    if (
      parseFloat(dados.umidadeBagaço) < 0 ||
      parseFloat(dados.umidadeBagaço) > 100
    ) {
      throw new Error("Umidade do bagaço deve estar entre 0% e 100%");
    }

    if (parseFloat(dados.fibraCana) < 0 || parseFloat(dados.fibraCana) > 100) {
      throw new Error("Fibra da cana deve estar entre 0% e 100%");
    }

    return true;
  };

  const calcularProducao = async () => {
    setCalculando(true);
    setErro(null);

    try {
      // Validação dos dados
      validarDados();

      // =============== CÁLCULO DA EXTRAÇÃO ===============
      // A mesma moenda das outras telas
      const Extracao = simularExtracao({
        toneladaCana: parseFloat(dados.toneladaCana),
        disponibilidadeAgricola: parseFloat(dados.disponibilidadeAgricola),
        disponibilidadeClimatica: parseFloat(dados.disponibilidadeClimatica),
        disponibilidadeIndustrial: parseFloat(dados.disponibilidadeIndustrial),
        umidadeBagaco: parseFloat(dados.umidadeBagaço),
        fibraCana: parseFloat(dados.fibraCana),
        // Esta tela não pede o caldo, a extração nem o mix: usa os do cenário base
        extracaoMoenda: 96,
        brixCaldo: 17.08,
        polCaldo: 14.21,
        mix: 52,
      });

      const bagaco = {
        umidade_pct: parseFloat(dados.umidadeBagaço),
        cinzas_pct: parseFloat(dados.cinzaBagaco),
        brix_pct: Extracao.Extração["Brix do Bagaço (%)"],
      };

      // =============== CÁLCULO DOS PODERES CALORÍFICOS ===============
      const PoderesCalorificos = PrevLibVap.calPoderesCalorificos(bagaco);

      // =============== CÁLCULO DO VAPOR E ELETRICIDADE PARA CALDEIRA 1 ===============
      const VaporEletricidadeCald1 = PrevLibVap.simularCaldeira({
        ...bagaco,
        vazBagaco: parseFloat(dados.vazBagacoCald3),
        P_vapor_bar: parseFloat(dados.pressaoVaporCald3 || 32),
        T_sup_C: parseFloat(dados.tempSupCald3 || 300),
        T_agua_alim_C: parseFloat(dados.tempAguaAlimCald3 || 105),
        T_gases_C: parseFloat(dados.tempGasesCald3 || 180),
        excesso_ar_pct: parseFloat(dados.excessoArCald3 || 30),
        purga_pct: parseFloat(dados.purgaCald3 || 5),
        retorno_condensado_pct: parseFloat(dados.retornoCondensadoCald3 || 75),
      });

      // =============== CÁLCULO DO VAPOR E ELETRICIDADE PARA CALDEIRA 2 ===============
      const VaporEletricidadeCald2 = PrevLibVap.simularCaldeira({
        ...bagaco,
        vazBagaco: parseFloat(dados.vazBagacoCald4),
        P_vapor_bar: parseFloat(dados.pressaoVaporCald4 || 42),
        T_sup_C: parseFloat(dados.tempSupCald4 || 400),
        T_agua_alim_C: parseFloat(dados.tempAguaAlimCald4 || 105),
        T_gases_C: parseFloat(dados.tempGasesCald4 || 180),
        excesso_ar_pct: parseFloat(dados.excessoArCald4 || 30),
        purga_pct: parseFloat(dados.purgaCald4 || 3),
        retorno_condensado_pct: parseFloat(dados.retornoCondensadoCald4 || 75),
      });

      // =============== CONSOLIDAR RESULTADOS ===============
      const resultadosConsolidados = {
        Extracao,
        PoderesCalorificos,
        VaporEletricidadeCald1,
        VaporEletricidadeCald2,
      };

      setResultados(resultadosConsolidados);
      return resultadosConsolidados;
    } catch (error) {
      console.error("Erro ao calcular produção:", error);
      const mensagemErro =
        error.message ||
        "Erro ao calcular produção. Verifique os dados inseridos.";
      setErro(mensagemErro);
      throw error;
    } finally {
      setCalculando(false);
    }
  };

  return {
    calculando,
    resultados,
    erro,
    calcularProducao,
  };
};

export default usePrevVapCalculation;
