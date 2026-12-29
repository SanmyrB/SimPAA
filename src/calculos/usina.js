// A usina inteira a partir de um formulário só (USINA_BASE dá os campos).
import { SAFRA_FAIXAS, USINA_BASE } from "./cenarioBase.js";
import { calPoderesCalorificos, simularCaldeira } from "./PrevVapLib.js";
import {
  lerFormulario,
  lerNumero,
  polDoXarope,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "./simulacao.js";

function calcularCaldeira(dados, numero, bagaco) {
  const ler = (campo) => lerNumero(dados[`${campo}Cald${numero}`]);
  return simularCaldeira({
    ...bagaco,
    vazBagaco: ler("vazBagaco"),
    P_vapor_bar: ler("pressaoVapor"),
    T_sup_C: ler("tempSup"),
    T_agua_alim_C: ler("tempAguaAlim"),
    T_gases_C: ler("tempGases"),
    excesso_ar_pct: ler("excessoAr"),
    purga_pct: ler("purga"),
    retorno_condensado_pct: ler("retornoCondensado"),
  });
}

/**
 * Resultados de cada equipamento e os totais. Com 0% de mix para o açúcar, os
 * equipamentos da fábrica ficam indefinidos.
 */
export function simularUsina(dados) {
  const e = lerFormulario(dados);
  const Extracao = simularExtracao(e);
  const fabrica = simularFabrica(e, Extracao);
  const alcool = simularDestilaria(e, Extracao, fabrica);

  const extracao = Extracao.Extração;
  const bagaco = {
    umidade_pct: e.umidadeBagaco,
    cinzas_pct: lerNumero(dados.cinzaBagaco),
    brix_pct: extracao["Brix do Bagaço (%)"],
  };
  const cald3 = calcularCaldeira(dados, 3, bagaco);
  const cald4 = calcularCaldeira(dados, 4, bagaco);
  const evaporadores = fabrica.Evaporadores?.Evaporadores;
  const cozedores = fabrica.Cozedores?.Cozedores;
  const colunaB = alcool.ColunaB["Coluna B"];

  return {
    extracao,
    regeneradores: fabrica.Regeneradores?.Aquecedor,
    sulfitacao: fabrica.Sulfitacao?.Sulfitacao,
    caleacao: fabrica.Caleacao?.Caleacao,
    trocadores: fabrica.TrocadorCalor?.TrocadorCalor,
    flash: fabrica.Flash?.["Balao Flash"],
    rotativo: fabrica.FiltroRotativo?.["Filtro Rotativo"],
    decantador: fabrica.Decantador?.Decantador,
    prensa: fabrica.FiltroPrensa?.["Filtro Prensa"],
    peneira: fabrica.PeneiraRotativa?.["Peneira Rotativa"],
    evaporadores,
    sistemaVapor: fabrica.SistemaEvaporadores,
    cozedores,
    mistura: alcool.TanqueMistura["Tanque de Mistura"],
    fermentacao: alcool.Fermentacao.Fermentacao,
    colunaAA1: alcool.ColunaAA1["Coluna AA1"],
    colunaB,
    destilaria: alcool.Destilaria,
    poderCalorifico: calPoderesCalorificos(bagaco),
    cald3,
    cald4,

    canaDoDia: e.toneladaCana,
    canaPorHora: extracao["Tonelada de Cana por hora"],
    sacas: cozedores?.["Total de Sacas"] ?? 0, // por dia
    etanol: colunaB["Total Produzido (m³/dia)"],
    vaporVE: evaporadores?.["Injeção de Vapor VE (ton/h)"] ?? 0,
    vapor:
      (cald3.Caldeira.vazaoVaporProcesso_kg_s +
        cald4.Caldeira.vazaoVaporProcesso_kg_s) *
      3.6, // kg/s → ton/h
    energia:
      cald3.Caldeira.potEletricaCogeracao + cald4.Caldeira.potEletricaCogeracao, // MW
    bagaco: extracao["Vazão de Bagaço (ton/h)"],
    bagacoQueimado:
      lerNumero(dados.vazBagacoCald3) + lerNumero(dados.vazBagacoCald4),
  };
}

/**
 * O mix (%) e a vazão (m³/h) do mesmo caldo, para trocar de um campo para o
 * outro sem mudar a usina. Vazio se os dados ainda não fecham.
 */
export function caldoEquivalente(dados) {
  try {
    const x = simularExtracao(lerFormulario(dados)).Extração;
    return {
      mixFabrica: x["Mix p/ Açúcar (%)"],
      vazaoCaldoPrimario: x["Vazão de Caldo para a Fábrica (m³/h)"],
    };
  } catch {
    return {};
  }
}

/**
 * Usina de exemplo da tela inicial. As faixas são as do Planejamento de Safra;
 * a Pol sai do Brix e da pureza, para a cana sorteada fazer sentido.
 */
export function sortearUsina(sorte = Math.random) {
  const entre = (min, max, casas = 1) =>
    Number((min + sorte() * (max - min)).toFixed(casas));
  const naFaixa = (campo, casas) =>
    entre(SAFRA_FAIXAS[campo].min, SAFRA_FAIXAS[campo].max, casas);

  const brix = naFaixa("brixCaldoPrimario", 2);
  const pureza = entre(80, 87);
  return {
    ...USINA_BASE,
    toneladaCana: entre(130, 180, 0) * 100,
    umidadeBagaço: naFaixa("umidadeBagaco"),
    fibraCana: naFaixa("fibraCana", 2),
    extracaoMoenda: entre(94, 97),
    disponibilidadeIndustrial: entre(92, 100),
    brixCaldoPrimario: brix,
    polCaldoPrimario: Number(((brix * pureza) / 100).toFixed(2)),
    mixFabrica: entre(40, 65, 0),
    polXarope: Number(polDoXarope(100, pureza, USINA_BASE.brixXarope).toFixed(2)),
    brixLodo: naFaixa("brixLodo"),
    brixMelF: naFaixa("brixMelFinal", 2),
    purezMelF: entre(53, 60, 2),
    vazBagacoCald3: entre(35, 46),
    vazBagacoCald4: entre(60, 75),
  };
}
