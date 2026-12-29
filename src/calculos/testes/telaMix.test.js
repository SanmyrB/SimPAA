// Oscilação de Mix: os 21 pontos, a receita e a exportação
import { describe, expect, it } from "vitest";
import { USINA_BASE } from "../cenarioBase";
import { calcularReceitas, simularOscilacao } from "../oscilacaoMix";
import { simularUsina } from "../usina";
import { abasDoMix, objetoDoMix } from "../../usina/exportar";
import { conferir, GRUPOS, GRUPOS_DO_MIX } from "../../usina/formulario";

const pontos = simularOscilacao(USINA_BASE);

describe("Oscilação de Mix", () => {
  it("vai de 0% a 100%, de 5 em 5", () => {
    expect(pontos.map((p) => p.mix)).toEqual(Array.from({ length: 21 }, (_, i) => i * 5));
  });

  it("dá em cada mix o mesmo que a Simulação da Usina", () => {
    for (const p of pontos) {
      const r = simularUsina({ ...USINA_BASE, mixFabrica: p.mix });
      expect([p.sacas, p.alcool, p.vaporVE]).toEqual([r.sacas, r.etanol, r.vaporVE]);
    }
  });

  it("o formulário só deixa de fora o mix, as caldeiras e a cinza", () => {
    const campos = (grupos) => grupos.flatMap((g) => g.campos.map(([c]) => c));
    const fora = campos(GRUPOS).filter((c) => !campos(GRUPOS_DO_MIX).includes(c));
    expect(fora.filter((c) => !/Cald[34]$/.test(c))).toEqual([
      "cinzaBagaco",
      "mixFabrica",
      "vazaoCaldoPrimario",
    ]);
    // E eles não mudam os pontos nem travam a tela
    const semEles = { ...USINA_BASE, ...Object.fromEntries(fora.map((c) => [c, ""])) };
    expect(() => conferir(semEles, GRUPOS_DO_MIX)).not.toThrow();
    expect(simularOscilacao(semEles)).toEqual(pontos);
  });
});

describe("receita", () => {
  it("soma o açúcar e o etanol de cada ponto", () => {
    const receitas = calcularReceitas(pontos, 100, 2000);
    expect(receitas[0]).toBe(pontos[0].alcool * 2000);
    expect(receitas[10]).toBe(pontos[10].sacas * 100 + pontos[10].alcool * 2000);
  });

  it.each([[NaN, 2000], [100, NaN], [0, 2000]])("sem os dois preços, não calcula", (saca, etanol) => {
    expect(calcularReceitas(pontos, saca, etanol)).toBeNull();
  });
});

it("exporta os pontos, com a receita só quando há preços", () => {
  const abas = Object.fromEntries(abasDoMix(USINA_BASE, pontos, null));
  expect(abas.Mix).toHaveLength(22);
  expect(abas.Mix[0]).toHaveLength(5);
  expect(abas.Entradas.flat()).not.toContain("Mix para o açúcar");
  const receitas = calcularReceitas(pontos, 100, 2000);
  expect(objetoDoMix(USINA_BASE, pontos, receitas).pontos[20]["Receita (R$/dia)"]).toBe(receitas[20]);
});
