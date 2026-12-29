import {
  lerFormulario,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "./simulacao.js";

/** Produção para um valor de mix (% do caldo que vai para a fábrica). */
export function simularPontoMix(dados, mix) {
  const entradas = {
    ...lerFormulario(dados),
    mix,
    retencaoDecantador: 0.17,
  };

  const Extracao = simularExtracao(entradas);
  const vazCaldoFab =
    Extracao.Extração["Vazão de Caldo para a Fábrica (m³/h)"] || 0;
  const vazCaldoDest =
    (Extracao.Extração["Vazão de Caldo Primário (m³/h)"] || 0) - vazCaldoFab;

  let fabrica = null;
  if (mix > 0 && vazCaldoFab > 0.01) {
    try {
      fabrica = simularFabrica(entradas, Extracao);
    } catch {
      // sequência de vapor impossível: a fábrica fica com zero
    }
  }
  const destilaria =
    mix < 100 && vazCaldoDest > 0.01
      ? simularDestilaria(entradas, Extracao, fabrica)
      : null;

  const cozedores = fabrica?.Cozedores.Cozedores;
  return {
    mix,
    sacas: cozedores?.["Total de Sacas"] || 0,
    melFinal: cozedores?.["Vazão de Mel Final"] || 0,
    vaporVE:
      fabrica?.Evaporadores.Evaporadores["Injeção de Vapor VE (ton/h)"] || 0,
    alcool: destilaria?.ColunaB["Coluna B"]["Total Produzido (m³/dia)"] || 0,
  };
}
