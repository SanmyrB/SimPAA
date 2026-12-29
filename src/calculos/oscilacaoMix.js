import {
  lerFormulario,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "./simulacao.js";

/** A usina com o mix de 0% a 100%, de 5 em 5. */
export const simularOscilacao = (dados) =>
  Array.from({ length: 21 }, (_, i) => simularPontoMix(dados, i * 5));

/** Receita de cada ponto, em R$ por dia. Sem os dois preços, null. */
export function calcularReceitas(pontos, precoSaca, precoEtanol) {
  if (!(precoSaca > 0 && precoEtanol > 0)) return null;
  return pontos.map((p) => p.sacas * precoSaca + p.alcool * precoEtanol);
}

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
