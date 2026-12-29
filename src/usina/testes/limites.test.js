import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { USINA_BASE } from "../../calculos/cenarioBase";
import referencia from "../../calculos/testes/referencia.json";
import { simularUsina } from "../../calculos/usina";
import { EQUIPAMENTOS } from "../equipamentos";
import { abasDoMix, abasDaUsina, objetoDaUsina } from "../exportar";
import { LIMITES, VERSAO_DO_CALCULO } from "../limites";

const base = simularUsina(USINA_BASE);

// Mudou um cálculo? Troque VERSAO_DO_CALCULO em limites.js e anote aqui a
// versão e a marca nova. Sem isso, a turma não sabe que o gabarito mudou.
it("número novo pede versão nova do cálculo", () => {
  const marca = createHash("sha256").update(JSON.stringify(referencia)).digest("hex").slice(0, 12);
  expect([VERSAO_DO_CALCULO, marca]).toEqual(["2026.12.29", "a4d61c246882"]);
});

it("a versão e os limites vão nos arquivos exportados", () => {
  for (const abas of [abasDaUsina(USINA_BASE, base), abasDoMix(USINA_BASE, [], null)])
    expect(Object.fromEntries(abas).Sobre[1]).toEqual(["Versão do cálculo", VERSAO_DO_CALCULO]);
  expect(objetoDaUsina(USINA_BASE, base)).toMatchObject({
    versaoDoCalculo: VERSAO_DO_CALCULO,
    limites: LIMITES.usina,
  });
});

// O que a tela afirma precisa ser o que a conta faz
it("a embebição só dilui o caldo, como os textos dizem", () => {
  const mais = simularUsina({ ...USINA_BASE, embebicaoFibra: 300 }).extracao;
  const solidos = (x) => x["Vazão de Caldo Misto (ton/h)"] * x["Brix do Caldo Misto (º)"];
  expect(mais["Brix do Caldo Misto (º)"]).toBeLessThan(base.extracao["Brix do Caldo Misto (º)"]);
  expect(solidos(mais) / solidos(base.extracao)).toBeCloseTo(1, 3);
  expect(LIMITES.usina[0]).toContain("só dilui");
  expect(EQUIPAMENTOS.find((q) => q.id === "extracao").faz).toContain("só dilui");
});
