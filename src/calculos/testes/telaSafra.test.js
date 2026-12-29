// Planejamento de Safra: as 13 safras, a conferência dos campos e a exportação
import { describe, expect, it } from "vitest";
import { SAFRA_BASE, SAFRA_FAIXAS, SAFRA_FIXOS } from "../cenarioBase";
import { gerarSafra, gerarSafras, SAFRAS, sorteioFixo } from "../safra";
import { abasDaSafra, objetoDaSafra } from "../../usina/exportar";
import { conferirSafra, FAIXAS, GRUPOS_DA_SAFRA } from "../../usina/safra";

const nada = () => {};
const base = await gerarSafras(SAFRA_BASE, nada);

describe("as 13 safras", () => {
  it("a mostrada é a que gerarSafra dá com a mesma semente", async () => {
    const sozinha = await gerarSafra(SAFRA_FIXOS, SAFRA_FAIXAS, 2e6, nada, sorteioFixo(SAFRAS));
    expect({ mensal: base.mensal, totais: base.totais }).toEqual(sozinha);
    expect(base.todas).toHaveLength(13);
    expect(base.todas[0]).toEqual(base.totais);
  });

  it("os campos digitados chegam como texto e dão o mesmo resultado", async () => {
    const texto = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, `${v}`]));
    const digitados = {
      meta: "2000000",
      sorteio: "1",
      fixos: texto(SAFRA_FIXOS),
      faixas: Object.fromEntries(Object.entries(SAFRA_FAIXAS).map(([k, v]) => [k, texto(v)])),
    };
    expect(await gerarSafras(digitados, nada)).toEqual(base);
  });

  it("outro número de sorteio dá 13 safras diferentes", async () => {
    const outra = await gerarSafras({ ...SAFRA_BASE, sorteio: 2 }, nada);
    const sacas = [...base.todas, ...outra.todas].map((t) => t.sacas);
    expect(new Set(sacas).size).toBe(26);
  });

  it("o andamento só cresce, de 0 a 100", async () => {
    const passos = [];
    await gerarSafras(SAFRA_BASE, (p) => passos.push(p));
    expect(passos[0]).toBe(0);
    expect(passos).toEqual([...passos].sort((a, b) => a - b));
    expect(passos.at(-1)).toBeLessThanOrEqual(100);
  });
});

describe("conferência", () => {
  const com = (campo, parte) => ({
    ...SAFRA_BASE,
    faixas: { ...SAFRA_FAIXAS, [campo]: { ...SAFRA_FAIXAS[campo], ...parte } },
  });

  it("todos os parâmetros da safra estão no formulário", () => {
    expect(FAIXAS.map(([c]) => c).sort()).toEqual(Object.keys(SAFRA_FAIXAS).sort());
    const fixos = GRUPOS_DA_SAFRA.flatMap((g) => [
      ...g.campos.map(([c]) => c),
      ...(g.vapores ? [1, 2, 3, 4, 5, 6].map((i) => g.vapores + i) : []),
      ...(g.id === "aquecimento" ? ["fluidoRegeneradores"] : []),
    ]);
    expect(fixos.sort()).toEqual(Object.keys(SAFRA_FIXOS).sort());
  });

  it("aceita o cenário base", () => {
    expect(() => conferirSafra(SAFRA_BASE)).not.toThrow();
  });

  it.each([
    ["meta", { ...SAFRA_BASE, meta: "0" }],
    ["sorteio", { ...SAFRA_BASE, sorteio: "1.5" }],
    ["fibraCana.min", com("fibraCana", { min: "" })],
    ["fibraCana.min", com("fibraCana", { min: "15" })],
    ["disponibilidadeGeral.max", com("disponibilidadeGeral", { max: "120" })],
    ["brixXarope", { ...SAFRA_BASE, fixos: { ...SAFRA_FIXOS, brixXarope: "" } }],
  ])("aponta o campo %s", (campo, dados) => {
    expect(() => conferirSafra(dados)).toThrow(expect.objectContaining({ campo }));
  });
});

it("exporta os meses, as 13 safras, as faixas e as entradas", () => {
  const abas = Object.fromEntries(abasDaSafra(SAFRA_BASE, base));
  expect(Object.values(abas).map((a) => a.length)).toEqual([9, 14, 12, abas.Entradas.length, abas.Sobre.length]);
  expect(abas.Safra.at(-1)[2]).toBe(base.totais.sacas);
  expect(abas.Entradas.flat()).toEqual(expect.arrayContaining(["Número do sorteio", "Vapor do Caixa 6", "Vinhaça"]));
  expect(abas.Entradas.flat()).not.toContain(undefined);
  expect(objetoDaSafra(SAFRA_BASE, base).meses[0]["Açúcar (sacas)"]).toBe(base.mensal[0].sacas);
});
