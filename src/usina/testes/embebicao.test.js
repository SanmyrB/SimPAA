import { describe, expect, it } from "vitest";
import { SAFRA_BASE, USINA_BASE } from "../../calculos/cenarioBase";
import { simularOscilacao } from "../../calculos/oscilacaoMix";
import { gerarSafras } from "../../calculos/safra";
import { simularUsina } from "../../calculos/usina";
import { conferir, GRUPOS, GRUPOS_DO_MIX, listarEntradas } from "../formulario";
import { GRUPOS_DA_SAFRA } from "../safra";

const com = (embebicaoFibra) => ({ ...USINA_BASE, embebicaoFibra });

describe("embebição digitada", () => {
  it("tem campo nas três telas, e vai nos arquivos", () => {
    for (const grupos of [GRUPOS, GRUPOS_DO_MIX, GRUPOS_DA_SAFRA])
      expect(grupos.flatMap((g) => g.campos).filter(([c]) => c === "embebicaoFibra")).toHaveLength(1);
    expect(listarEntradas(com("280"))[0][1]).toContainEqual(["Água de embebição", 280, "% fibra"]);
  });
  it("muda o resultado das três telas", async () => {
    expect(simularUsina(com("300")).vaporVE).toBeGreaterThan(simularUsina(com("250")).vaporVE);
    expect(simularOscilacao(com("300"))[10].vaporVE).toBeGreaterThan(simularOscilacao(com("250"))[10].vaporVE);
    const safra = (embebicaoFibra) =>
      gerarSafras({ ...SAFRA_BASE, fixos: { ...SAFRA_BASE.fixos, embebicaoFibra } }, () => {});
    const [menos, mais] = [await safra("250"), await safra("300")];
    expect(mais.totais.vaporVE).toBeGreaterThan(menos.totais.vaporVE);
  });
  it("passa de 100%, mas não de 500%, nem fica vazia", () => {
    expect(() => conferir(com("280"))).not.toThrow();
    expect(() => conferir(com(""))).toThrow("Água de embebição");
    expect(() => simularUsina(com("2500"))).toThrow("vai de 0% a 500% da fibra");
    expect(() => simularUsina(com("20"))).toThrow("a embebição");
  });
});
