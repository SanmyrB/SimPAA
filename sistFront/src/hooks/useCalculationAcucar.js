import { useState } from "react";
import * as PrevLib from "../assets/Library/PrevAcucarLib";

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

// Mapear posições de evaporadores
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

// Função para identificar qual evaporador está parado
const identificarEvaporadorParado = (distribuicao) => {
  for (let i = 0; i < EVAPORADORES_NOMES.length; i++) {
    if (distribuicao[CAMPOS_VAPOR[i]] === "Parado") {
      return EVAPORADORES_NOMES[i];
    }
  }
  return null;
};

// Função para verificar se todos os evaporadores estão parados
const todosEvaporadoresParados = (dados) => {
  return CAMPOS_VAPOR.every((campo) => dados[campo] === "Parado");
};

// Função para montar o mapa de distribuição de vapor
const montarDistribuicaoVapor = (dados) => {
  const distribuicao = {};

  for (let i = 0; i < EVAPORADORES_NOMES.length; i++) {
    const tipoVapor = dados[CAMPOS_VAPOR[i]];
    if (tipoVapor !== "Parado") {
      distribuicao[EVAPORADORES_NOMES[i]] = tipoVapor;
    }
  }

  return distribuicao;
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

      // =============== CÁLCULO DA EXTRAÇÃO ===============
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
        ...(dados.modoEntradaFabrica === "mix"
          ? { mix: parseFloat(dados.mixFabrica) }
          : { vazCaldoFab: parseFloat(dados.vazaoCaldoPrimario) }),
      });

      // Vazão resolvida da fábrica (m³/h) — independente do modo de entrada
      const vazCaldoFab_calculada =
        Extracao?.Extração?.["Vazão de Caldo para a Fábrica (m³/h)"] || 0;

      // =============== CÁLCULO DOS REGENERADORES ===============
      const Regeneradores = PrevLib.calcularAquecimento({
        nome: "Aquecedor",
        temp_entrada: parseFloat(dados.temperaturaCaldoPrimario),
        brix: parseFloat(dados.brixCaldoPrimario),
        vaz_entrada: vazCaldoFab_calculada,
      });

      // =============== CÁLCULO DA SULFITAÇÃO ===============
      const Sulfitacao = PrevLib.calcularSulfitacao(vazCaldoFab_calculada);

      // =============== CÁLCULO DA CALEAÇÃO ===============
      const Caleacao = PrevLib.calcularBrixPosCaleacao(
        vazCaldoFab_calculada,
        parseFloat(dados.brixCaldoPrimario),
        Extracao?.Extração?.["Tonelada de Cana por hora"] || 0,
      );

      // =============== TEMPERATURAS DOS REGENERADORES ===============
      // "Lista de Temperaturas (ºC)" = [temp_entrada, temp_saida_unitaria]
      const temperaturas_regeneradores =
        Regeneradores?.Aquecedor?.["Lista de Temperaturas (ºC)"] || [];
      const ultimaTemperatura_regeneradores =
        temperaturas_regeneradores.length > 0
          ? temperaturas_regeneradores[temperaturas_regeneradores.length - 1]
          : parseFloat(dados.temperaturaCaldoPrimario);

      setUltimaTemperaturaRegeneradores(ultimaTemperatura_regeneradores);

      // =============== CÁLCULO DO TROCADOR DE CALOR ===============
      const TrocadorCalor = PrevLib.calcularAquecimento({
        nome: "TrocadorCalor",
        temp_entrada: ultimaTemperatura_regeneradores,
        brix: Caleacao?.Caleacao?.["Brix Saída (°Bx)"],
        vaz_entrada: Caleacao?.Caleacao?.["Vazão Caldo Saída (kg/h)"] / 1000,
      });

      // =============== TEMPERATURAS DO TROCADOR DE CALOR ===============
      const temperaturas_TrocadorCalor =
        TrocadorCalor?.TrocadorCalor?.["Lista de Temperaturas (ºC)"] || [];
      const ultimaTemperatura_TrocadorCalor =
        temperaturas_TrocadorCalor.length > 0
          ? temperaturas_TrocadorCalor[temperaturas_TrocadorCalor.length - 1]
          : ultimaTemperatura_regeneradores;

      setUltimaTemperaturaTrocadorCalor(ultimaTemperatura_TrocadorCalor);

      // =============== CÁLCULO DO BALÃO FLASH ===============
      const Flash = PrevLib.calcularBalaoFlash(
        parseFloat(
          Caleacao?.Caleacao?.["Vazão Caldo Saída (kg/h)"] / 1000 || 0,
        ),
        parseFloat(dados.brixCaldoPrimario),
        ultimaTemperatura_TrocadorCalor,
        99, // Temperatura fixa do balão flash
      );

      // =============== CÁLCULO DO FILTRO ROTATIVO ===============
      const FiltroRotativo = PrevLib.calcularFiltroRotativo(
        Flash?.["Balao Flash"]?.["Vazão de Saída do Balão Flash (ton/h)"] || 0,
        Flash?.["Balao Flash"]?.["Brix de Saída do Balão Flash (º)"] || 0,
      );

      // =============== CÁLCULO DO DECANTADOR ===============
      const Decantador = PrevLib.calcularDecantador(
        FiltroRotativo?.["Filtro Rotativo"]?.[
          "Vazão de Saída do Filtro Rotativo (ton/h)"
        ] || 0,
        FiltroRotativo?.["Filtro Rotativo"]?.[
          "Brix de Saída do Filtro Rotativo (º)"
        ] || 0,
        parseFloat(dados.retenDecant),
        parseFloat(dados.brixLodo),
        parseFloat(dados.polCaldo),
      );

      // =============== CÁLCULO DO FILTRO PRENSA ===============
      const FiltroPrensa = PrevLib.calcularFiltroPrensa(
        Decantador?.Decantador?.["Vazão de Lodo (ton/h)"] || 0,
        50, // Umidade da torta fixa
        parseFloat(dados.brixLodo),
        0.3, // Percentual de filtrado fixo
      );

      // =============== CÁLCULO DA PENEIRA ROTATIVA ===============
      const PeneiraRotativa = PrevLib.calcularPeneiraRotativa(
        Decantador?.Decantador?.[
          "Vazão de Caldo na Saída do Decantador (ton/h)"
        ] || 0,
        Decantador?.Decantador?.["Brix do Caldo na Saída do Decantador (º)"] ||
          0,
      );

      // =============== VALIDAÇÃO PARA EVAPORADORES ===============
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

      if (isNaN(brixPeneira) || isNaN(vazaoPeneira)) {
        throw new Error("Valores inválidos para cálculo dos evaporadores");
      }

      // =============== VALIDAÇÃO: TODOS EVAPORADORES PARADOS ===============
      if (todosEvaporadoresParados(dados)) {
        throw new Error(
          "Todos os evaporadores estão parados. Pelo menos um deve estar ativo.",
        );
      }

      // =============== SISTEMA DE EVAPORADORES COM DISTRIBUIÇÃO DE VAPOR ===============
      const evaporadorParado = identificarEvaporadorParado(dados);
      const distribuicaoVapor = montarDistribuicaoVapor(dados);

      // =============== CÁLCULO DOS EVAPORADORES ===============
      // A lógica de distribuição de vapor agora está integrada em calcularEvaporadores
      const Evaporadores = PrevLib.calcularEvaporadores({
        brix_inicial: brixPeneira,
        vaz_caldo: vazaoPeneira,
        temp_inicial: 99,
        press_vapor: parseFloat(dados.pressaoVapor) + 1, // Pressão ajustada
        listaEvap: listaParaUsar,
        alvo_brix_final: [
          parseFloat(dados.brixXarope) - 1,
          parseFloat(dados.brixXarope) + 1,
        ], // Range de brix final
        evaporadorParado,
        distribuicaoVapor,
      });

      const vazFinalEvap =
        Evaporadores?.Evaporadores?.["Vazão de Caldo em Cada Efeito (kg/h)"][
          Evaporadores?.Evaporadores?.["Vazão de Caldo em Cada Efeito (kg/h)"]
            .length - 1
        ];

      const Cozedores = PrevLib.calcularCozedores(
        vazFinalEvap,
        Evaporadores?.Evaporadores?.["Brix Final (º)"],
        parseFloat(dados.polXarope),
        parseFloat(dados.brixMelF),
        parseFloat(dados.purezMelF),
        Extracao?.Extração?.["Disponibilidade Geral (h)"],
      );

      // =============== CONSOLIDAR RESULTADOS ===============
      const resultadosConsolidados = {
        Extracao,
        Regeneradores,
        Sulfitacao,
        Caleacao,
        TrocadorCalor,
        Flash,
        FiltroRotativo,
        Decantador,
        FiltroPrensa,
        PeneiraRotativa,
        Evaporadores: Evaporadores,
        Cozedores,
        SistemaEvaporadores: Evaporadores?.SistemaEvaporadores || {
          evaporadorParado: null,
          sequenciaAtiva: [],
          cadeiaVapor: [],
          distribuicaoVapor: {},
        },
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
  const listaOriginalEvaporadores = [3500, 2500, 2000, 2000, 1000, 1000];

  return {
    listaOriginalEvaporadores,
    useCalculation: (dados) =>
      useCalculation(dados, listaOriginalEvaporadores, true),
  };
};

export default useCalculation;
