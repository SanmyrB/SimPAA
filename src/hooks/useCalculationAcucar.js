import { useState } from "react";
import {
  LISTA_EVAPORADORES,
  lerFormulario,
  simularExtracao,
  simularFabrica,
} from "../calculos/simulacao";

// Função para filtrar a lista de evaporadores
const filtrarListaEvaporadores = (listaOriginal, valorParaRemover) => {
  const valorNumerico = parseInt(valorParaRemover);
  const novaLista = [...listaOriginal];

  const indexParaRemover = novaLista.findIndex(
    (area) => area === valorNumerico,
  );

  if (indexParaRemover !== -1) {
    novaLista.splice(indexParaRemover, 1);
  }

  return novaLista;
};

const CAMPOS_VAPOR = [
  "seqEvaporador1",
  "seqEvaporador2",
  "seqEvaporador3",
  "seqEvaporador4",
  "seqEvaporador5",
  "seqEvaporador6",
];

// Função para verificar se todos os evaporadores estão parados
const todosEvaporadoresParados = (dados) => {
  return CAMPOS_VAPOR.every((campo) => dados[campo] === "Parado");
};

export const useCalculation = (
  dados,
  listaOriginalEvaporadores,
  filtrarEvaporadores = true,
) => {
  const [calculando, setCalculando] = useState(false);
  const [resultados, setResultados] = useState(null);
  const [listaEvaporadoresFiltrada, setListaEvaporadoresFiltrada] = useState([
    ...listaOriginalEvaporadores,
  ]);
  const [ultimaTemperaturaRegeneradores, setUltimaTemperaturaRegeneradores] =
    useState(null);
  const [ultimaTemperaturaTrocadorCalor, setUltimaTemperaturaTrocadorCalor] =
    useState(null);
  const [erro, setErro] = useState(null);

  const validarDados = (filtrarEvaporadores) => {
    const camposObrigatorios = [
      "toneladaCana",
      "umidadeBagaço",
      "fibraCana",
      "disponibilidadeIndustrial",
      "disponibilidadeAgricola",
      "disponibilidadeClimatica",
      "brixCaldoPrimario",
      "polCaldoPrimario",
      "temperaturaCaldoPrimario",
      "polCaldo",
      "brixLodo",
      "polFiltrado",
      "pressaoVapor",
      "polXarope",
      "brixXarope",
      "brixMelF",
      "purezMelF",
      "retenDecant",
    ];

    // Adicionar areaEvaporador apenas se filtrarEvaporadores for true
    if (filtrarEvaporadores) {
      camposObrigatorios.push("areaEvaporador");
    }

    // Validação modo-aware da entrada da fábrica
    if (dados.modoEntradaFabrica === "mix") {
      if (!dados.mixFabrica && dados.mixFabrica !== 0) {
        throw new Error("Campo obrigatório não preenchido: mixFabrica");
      }
    } else {
      if (!dados.vazaoCaldoPrimario && dados.vazaoCaldoPrimario !== 0) {
        throw new Error("Campo obrigatório não preenchido: vazaoCaldoPrimario");
      }
    }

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
      validarDados(filtrarEvaporadores);

      // Filtrar lista de evaporadores (se habilitado)
      let listaParaUsar = listaOriginalEvaporadores;
      if (filtrarEvaporadores) {
        listaParaUsar = filtrarListaEvaporadores(
          listaOriginalEvaporadores,
          dados.areaEvaporador,
        );
      }
      setListaEvaporadoresFiltrada(listaParaUsar);

      if (todosEvaporadoresParados(dados)) {
        throw new Error(
          "Todos os evaporadores estão parados. Pelo menos um deve estar ativo.",
        );
      }

      const entradas = {
        ...lerFormulario(dados),
        listaEvaporadores: listaParaUsar,
      };
      const Extracao = simularExtracao(entradas);
      const { tempRegeneradores, tempTrocador, ...fabrica } = simularFabrica(
        entradas,
        Extracao,
      );

      setUltimaTemperaturaRegeneradores(tempRegeneradores);
      setUltimaTemperaturaTrocadorCalor(tempTrocador);

      const resultadosConsolidados = { Extracao, ...fabrica };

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

  const limparResultados = () => {
    setResultados(null);
    setErro(null);
    setUltimaTemperaturaRegeneradores(null);
    setUltimaTemperaturaTrocadorCalor(null);
    setListaEvaporadoresFiltrada([...listaOriginalEvaporadores]);
  };

  const getResultados = () => resultados;

  return {
    // Estados
    calculando,
    resultados,
    listaEvaporadoresFiltrada,
    ultimaTemperaturaRegeneradores,
    ultimaTemperaturaTrocadorCalor,
    erro,

    // Ações
    calcularProducao,
    limparResultados,
    getResultados,

    // Utilitários
    hasResultados: !!resultados,
    isValidCalculation: !erro && !!resultados,
  };
};

// Hook para uso específico do componente PrevAcucar
export const usePrevAcucarCalculation = () => {
  const listaOriginalEvaporadores = LISTA_EVAPORADORES;

  return {
    listaOriginalEvaporadores,
    useCalculation: (dados) =>
      useCalculation(dados, listaOriginalEvaporadores, true),
  };
};

export default useCalculation;
