import {
  lerFormulario,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "./simulacao.js";

/** Produção para um valor de mix (% do caldo que vai para a fábrica). */
export function simularPontoMix(dados, mix) {
  const entradas = lerFormulario({
    ...dados,
    modoEntradaFabrica: "mix",
    mixFabrica: mix,
  });

  const Extracao = simularExtracao(entradas);
  const fabrica = simularFabrica(entradas, Extracao);
  const destilaria = simularDestilaria(entradas, Extracao, fabrica);

  // Em 0% a fábrica não roda: açúcar, mel e vapor ficam em zero
  const cozedores = fabrica.Cozedores?.Cozedores;
  const evaporadores = fabrica.Evaporadores?.Evaporadores;
  return {
    mix,
    sacas: cozedores?.["Total de Sacas"] ?? 0,
    melFinal: cozedores?.["Vazão de Mel Final"] ?? 0,
    vaporVE: evaporadores?.["Injeção de Vapor VE (ton/h)"] ?? 0,
    alcool: destilaria.ColunaB["Coluna B"]["Total Produzido (m³/dia)"],
  };
}
