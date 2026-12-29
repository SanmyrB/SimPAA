// A usina inteira com um formulário só, e o sorteio da tela inicial
import { describe, expect, it } from "vitest";
import { USINA_BASE } from "../cenarioBase";
import { lerFormulario, simularDestilaria, simularExtracao, simularFabrica } from "../simulacao";
import { simularCaldeira } from "../PrevVapLib";
import { simularUsina, sortearUsina } from "../usina";
import { PECAS } from "../../usina/desenhos";
import { EQUIPAMENTOS, PECAS_DA_USINA, RESUMO, SORTEADOS } from "../../usina/equipamentos";
import { CALDEIRAS, sorteioFixo } from "./cenarioBase";

describe("simularUsina", () => {
  const r = simularUsina(USINA_BASE);

  it("dá os números das telas separadas no cenário base", () => {
    const e = lerFormulario(USINA_BASE);
    const Extracao = simularExtracao(e);
    const fabrica = simularFabrica(e, Extracao);
    const etanol = simularDestilaria(e, Extracao, fabrica);
    const brix_pct = Extracao.Extração["Brix do Bagaço (%)"];

    expect(r.sacas).toBe(fabrica.Cozedores.Cozedores["Total de Sacas"]);
    expect(r.etanol).toBe(etanol.ColunaB["Coluna B"]["Total Produzido (m³/dia)"]);
    expect(r.cald3).toEqual(simularCaldeira({ ...CALDEIRAS.caldeira1, brix_pct }));
    expect(r.cald4).toEqual(simularCaldeira({ ...CALDEIRAS.caldeira2, brix_pct }));
  });

  it("soma as duas caldeiras", () => {
    expect(r.vapor).toBeCloseTo(249.9, 1);
    expect(r.energia).toBeCloseTo(46.8, 1);
    expect(r.bagacoQueimado).toBeCloseTo(122.05, 9);
  });
});

describe("sortearUsina", () => {
  it("300 usinas calculam, com resultados possíveis", () => {
    const sorte = sorteioFixo(7);
    for (let i = 0; i < 300; i++) {
      const dados = sortearUsina(sorte);
      const r = simularUsina(dados);
      const caso = JSON.stringify(dados);
      for (const k of ["sacas", "etanol", "vapor", "energia", "vaporVE", "bagaco"])
        expect(r[k], `${k} em ${caso}`).toBeGreaterThan(0);
      expect(dados.polCaldoPrimario).toBeLessThan(dados.brixCaldoPrimario);
      expect(dados.toneladaCana).toBeGreaterThanOrEqual(13000);
      expect(dados.toneladaCana).toBeLessThanOrEqual(18000);
    }
  });
});

describe("telas dos equipamentos", () => {
  const r = simularUsina(USINA_BASE);
  const itens = EQUIPAMENTOS.flatMap((q) => q.mostra.map((m) => [`${q.nome}: ${m[0]}`, m]));

  it.each([...itens, ...RESUMO.map((m) => [m[0], m])])("%s tem valor", (_, [, un, valor]) => {
    expect(valor(r)).toSatisfy(Number.isFinite);
    if (typeof un === "function") expect(un(r)).not.toMatch(/N\/A|undefined/);
  });

  it("os gráficos têm um nome para cada valor", () => {
    for (const g of EQUIPAMENTOS.flatMap((q) => q.graficos ?? [])) {
      if (g.tipo === "perdas") {
        expect(g.f(r).reduce((soma, [, pct]) => soma + pct, 0)).toBeCloseTo(100, 6);
      } else {
        expect(g.f(r).map(Number).every(Number.isFinite), g.titulo).toBe(true);
        expect(g.rot(r), g.titulo).toHaveLength(g.f(r).length);
      }
    }
  });

  it("cada peça do fluxograma tem número e equipamentos", () => {
    expect(Object.keys(PECAS_DA_USINA)).toEqual(Object.keys(PECAS));
    const ids = EQUIPAMENTOS.map((q) => q.id);
    for (const p of Object.values(PECAS_DA_USINA)) {
      expect(p.valor(r)).not.toMatch(/N\/A/);
      expect(ids).toEqual(expect.arrayContaining(p.abre));
    }
  });

  it("os dados sorteados existem no formulário", () => {
    for (const [campo] of SORTEADOS) expect(USINA_BASE).toHaveProperty(campo);
  });
});
