import { useState, useRef } from "react";
import { useCalculation } from "./useCalculationAcucar";
import * as PrevDestLib from "../assets/Library/PrevDestLib";

// Hook para uso específico do componente Dest (sem filtro de evaporadores e com destilação)
export const useCalculationDest = (dados) => {
  const listaPadraoEvaporadores = [3500, 2500, 2000, 2000, 1000, 1000];

  // Usa o useCalculation com filtrarEvaporadores=false
  const calculationHook = useCalculation(dados, listaPadraoEvaporadores, false);

  // Ref para armazenar resultados atualizados
  const resultadosRef = useRef(null);
  resultadosRef.current = calculationHook.resultados;

  // Estados para destilação
  const [resultadosDestilacao, setResultadosDestilacao] = useState(null);
  const [calculandoDestilacao, setCalculandoDestilacao] = useState(false);
  const [erroDestilacao, setErroDestilacao] = useState(null);

  // Função para calcular destilação baseada nos resultados da produção de açúcar
  const calcularDestilacao = async (resultadosProducao) => {
    setCalculandoDestilacao(true);
    setErroDestilacao(null);

    try {
      const resultados = resultadosProducao || resultadosRef.current;

      if (!resultados) {
        throw new Error(
          "Resultados da produção de açúcar não disponíveis. Execute calcularProducao primeiro.",
        );
      }

      const { Extracao, Cozedores, FiltroPrensa } = resultados;

      // =============== CÁLCULO DO TANQUE DE MISTURA ===============
      const TanqueMistura = PrevDestLib.tanqMistura({
        mCaldo:
          Extracao?.Extração?.["Vazão de Caldo Primário (m³/h)"] -
          (Extracao?.Extração?.["Vazão de Caldo para a Fábrica (m³/h)"] || 0),
        bCaldo: dados.brixCaldoPrimario,
        polCaldo: dados.polCaldoPrimario,
        mMel: Cozedores?.Cozedores?.["Vazão de Mel Final"],
        bMel: dados.brixMelF,
        purMel: dados.purezMelF,
        mFiltrado:
          FiltroPrensa?.["Filtro Prensa"]?.["Vazão de Filtrado (ton/h)"],
        bFiltrado: FiltroPrensa?.["Filtro Prensa"]?.["Brix do Filtrado (º)"],
        polFiltrado: dados.polFiltrado,
      });

      // =============== CÁLCULO DA FERMENTAÇÃO ===============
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

      // =============== CÁLCULO DA DESTILAÇÃO ===============
      const ColunaAA1 = PrevDestLib.colunaMN({
        nome: "Coluna AA1",
        vazIn: vazIn,
        fracEtIn: fracEtIn,
        fracEtTopo: 0.92,
        fracEtLiq: 0.07,
        fracEtFundo: 0.01,
        disponiAgric: 100,
        disponiClima: 100,
        disponiIndust: 100,
      });

      const S1 = ColunaAA1?.["Coluna AA1"]?.S1;
      const S2 = ColunaAA1?.["Coluna AA1"]?.S2;
      const mEt_retornado = S1 + S2;

      const fracEt_AA1 = (S1 * 0.94 + S2 * 0.05) / mEt_retornado;

      const ColunaB = PrevDestLib.colunaMN({
        nome: "Coluna B",
        vazIn: mEt_retornado,
        fracEtIn: fracEt_AA1,
        fracEtTopo: 0.932,
        fracEtLiq: 0.058,
        fracEtFundo: 0.01,
        disponiAgric: 100,
        disponiClima: 100,
        disponiIndust: 100,
      });

      // Consolidar resultados da destilação
      const resultadosDestilacaoConsolidados = {
        TanqueMistura,
        Fermentacao,
        ColunaAA1,
        ColunaB,
      };

      setResultadosDestilacao(resultadosDestilacaoConsolidados);

      return resultadosDestilacaoConsolidados;
    } catch (error) {
      error;
      const mensagemErro =
        error.message || "Erro ao calcular destilação. Verifique os dados.";
      setErroDestilacao(mensagemErro);
      throw error;
    } finally {
      setCalculandoDestilacao(false);
    }
  };

  const limparResultadosDestilacao = () => {
    setResultadosDestilacao(null);
    setErroDestilacao(null);
  };

  return {
    // Retorna tudo do useCalculation
    ...calculationHook,
    // Adiciona estados e funções da destilação
    resultadosDestilacao,
    calculandoDestilacao,
    erroDestilacao,
    calcularDestilacao,
    limparResultadosDestilacao,
    // Utilitários
    hasResultadosDestilacao: !!resultadosDestilacao,
    isValidCalculationDestilacao: !erroDestilacao && !!resultadosDestilacao,
  };
};

export default useCalculationDest;
