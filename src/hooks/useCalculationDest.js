import { useState, useRef } from "react";
import { useCalculation } from "./useCalculationAcucar";
import {
  LISTA_EVAPORADORES,
  lerFormulario,
  simularDestilaria,
} from "../calculos/simulacao";

// Hook para uso específico do componente Dest (sem filtro de evaporadores e com destilação)
export const useCalculationDest = (dados) => {
  // Usa o useCalculation com filtrarEvaporadores=false
  const calculationHook = useCalculation(dados, LISTA_EVAPORADORES, false);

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

      const resultadosDestilacaoConsolidados = simularDestilaria(
        lerFormulario(dados),
        resultados.Extracao,
        resultados,
      );

      setResultadosDestilacao(resultadosDestilacaoConsolidados);

      return resultadosDestilacaoConsolidados;
    } catch (error) {
      const mensagemErro =
        error.message || "Erro ao calcular destilação. Verifique os dados.";
      setErroDestilacao(mensagemErro);
      setResultadosDestilacao(null);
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
