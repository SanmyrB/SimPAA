import { describe, expect, it } from "vitest";
import { PECAS } from "../desenhos.js";
import { PECAS_DA_USINA } from "../equipamentos.js";
import { DEITADO, EM_PE } from "../fluxograma.js";

const ligacoes = (canos) => [...canos.matchAll(/class="cano ([^"]+)" d="([^"]+)"/g)]
  .flatMap(([, tipo, d]) => d.match(/M/g).map(() => tipo.replace("fino ", ""))).sort();

describe("fluxograma", () => {
  it.each([["computador", DEITADO], ["celular", EM_PE]])("%s: todas as peças, dentro do desenho", (_, { viewBox, pecas }) => {
    const ids = Object.keys(PECAS_DA_USINA).sort();
    expect(Object.keys(PECAS).sort()).toEqual(ids);
    expect(pecas.map((p) => p.id).sort()).toEqual(ids);
    const [x0, y0, largura, altura] = viewBox.split(" ").map(Number);
    for (const { alvo: [x, y, l, a] } of pecas) {
      expect(x).toBeGreaterThanOrEqual(x0);
      expect(y).toBeGreaterThanOrEqual(y0);
      expect(x + l).toBeLessThanOrEqual(x0 + largura);
      expect(y + a).toBeLessThanOrEqual(y0 + altura);
    }
  });
  it("celular: tocar numa peça não escolhe a vizinha", () => {
    const alvos = EM_PE.pecas.map((p) => p.alvo);
    alvos.forEach(([x, y, l, a], i) => alvos.slice(i + 1).forEach(([x2, y2, l2, a2]) => {
      expect(x < x2 + l2 && x2 < x + l && y < y2 + a2 && y2 < y + a).toBe(false);
    }));
  });
  it("os dois arranjos têm as mesmas ligações", () => {
    expect(ligacoes(EM_PE.canos)).toEqual(ligacoes(DEITADO.canos));
  });
});
