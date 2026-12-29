// Poder calorífico e eficiência das caldeiras, conferidos com os exemplos de
// Rein (Tabelas 27.1, 27.2, 27.6 e 27.8, p. 710 a 719) e de Hugot (vol. 2, p. 974)
import { describe, expect, it } from "vitest";
import {
  calEficienciaCaldeira,
  calPoderesCalorificos,
  simularCaldeira,
} from "../PrevVapLib";
import { CALDEIRAS } from "./cenarioBase";

const PADRAO = { umidade_pct: 52, cinzas_pct: 2, brix_pct: 2 }; // bagaço de Rein, p. 710
const dentroDe = (obtido, livro, folga) =>
  expect(Math.abs(obtido / livro - 1), `${obtido} e ${livro}`).toBeLessThan(folga);

describe("poder calorífico do bagaço", () => {
  it("dá os valores das Tabelas 27.1 e 27.2 de Rein: PCS de 8.956 e PCI de 7.130 kJ/kg", () => {
    const p = calPoderesCalorificos(PADRAO);
    dentroDe(p.pcsUmido_MJ_kg, 8.956, 0.001);
    dentroDe(p.pciUmido_MJ_kg, 7.13, 0.01);
    dentroDe(p.pcsSeco_kj_kg, 18658, 0.001);
  });
  it("fica a 2% de Hugot (p. 957): PCI = 4.250 − 12 s − 48,5 w, em kcal/kg", () => {
    for (const umidade_pct of [45, 50, 55]) {
      const hugot = (4250 - 48.5 * umidade_pct) * 0.0041868;
      const { pciUmido_MJ_kg } = calPoderesCalorificos({ umidade_pct, cinzas_pct: 2, brix_pct: 0 });
      dentroDe(pciUmido_MJ_kg, hugot, 0.02);
    }
  });
  it("umidade, cinza e sólidos do caldo baixam o valor", () => {
    const base = calPoderesCalorificos(PADRAO).pciUmido_MJ_kg;
    for (const campo of Object.keys(PADRAO)) {
      const outro = calPoderesCalorificos({ ...PADRAO, [campo]: PADRAO[campo] + 1 });
      expect(outro.pciUmido_MJ_kg, campo).toBeLessThan(base);
    }
  });
});

describe("eficiência da caldeira", () => {
  it("dá as perdas da Tabela 27.6 de Rein, com gases a 160 °C", () => {
    const e = calEficienciaCaldeira({ ...PADRAO, T_gases_C: 160, excesso_ar_pct: 23.7 });
    expect(Math.abs(e.perda_gas_seco_pct - 4.82)).toBeLessThan(0.2);
    expect(Math.abs(e.perda_umidade_pct - 22.9)).toBeLessThan(0.2);
    expect(Math.abs(e.efiCaldeira_pct - 68.06)).toBeLessThan(0.3);
  });
  it("vapor por kg de bagaço a 3% da Tabela 27.8 de Rein", () => {
    // 43 bar, 440 °C e 2.860 kJ por kg de vapor
    for (const [T_gases_C, umidade_pct, livro] of [
      [180, 48, 2.38], [180, 50, 2.22], [180, 52, 2.05],
      [240, 48, 2.28], [240, 50, 2.12], [240, 52, 1.94],
    ]) {
      const b = { ...PADRAO, umidade_pct };
      const { efiCaldeira_pct } = calEficienciaCaldeira({ ...b, T_gases_C, excesso_ar_pct: 25 });
      const util = (calPoderesCalorificos(b).pcsUmido_MJ_kg * efiCaldeira_pct) / 100;
      dentroDe(util / 2.86, livro, 0.03);
    }
  });
  it("as perdas e a eficiência somam 100%", () => {
    for (const c of Object.values(CALDEIRAS)) {
      const { Eficiencia: e } = simularCaldeira(c);
      const perdas = Object.keys(e).filter((k) => k.startsWith("perda_"));
      expect(perdas).toHaveLength(6);
      expect(perdas.reduce((s, k) => s + e[k], e.efiCaldeira_pct)).toBeCloseTo(100, 9);
    }
  });
  it("gases mais quentes e mais ar gastam mais", () => {
    const ef = (d) => calEficienciaCaldeira({ ...PADRAO, T_gases_C: 180, excesso_ar_pct: 30, ...d }).efiCaldeira_pct;
    expect(ef({ T_gases_C: 250 })).toBeLessThan(ef());
    expect(ef({ excesso_ar_pct: 60 })).toBeLessThan(ef());
  });
  it("a eficiência sobre o PCI dá a mesma energia que a do PCS", () => {
    const p = calPoderesCalorificos(PADRAO);
    const e = calEficienciaCaldeira({ ...PADRAO, T_gases_C: 180, excesso_ar_pct: 30 });
    expect(e.efiCaldeiraPCI_pct * p.pciUmido_MJ_kg).toBeCloseTo(e.efiCaldeira_pct * p.pcsUmido_MJ_kg, 9);
  });
  it("vapor a 10% da tabela de Hugot (p. 974), que tem perdas maiores", () => {
    // 48% de umidade, 40% de ar a mais, em kcal/kg de bagaço
    for (const [T_gases_C, hugot] of [[180, 1500], [250, 1408]]) {
      const b = { umidade_pct: 48, cinzas_pct: 2, brix_pct: 2 };
      const { efiCaldeira_pct } = calEficienciaCaldeira({ ...b, T_gases_C, excesso_ar_pct: 40 });
      dentroDe((calPoderesCalorificos(b).pcsUmido_MJ_kg * efiCaldeira_pct) / 100, hugot * 0.0041868, 0.1);
    }
  });
  it.each([
    [{ T_gases_C: 60 }],
    [{ T_gases_C: 500 }],
    [{ excesso_ar_pct: -5 }],
    [{ cinzas_pct: 30 }],
    [{ umidade_pct: 75 }],
    [{ excesso_ar_pct: NaN }],
  ])("%o dá aviso", (dado) => {
    const c = { ...CALDEIRAS.caldeira2, ...dado };
    expect(() => simularCaldeira(c)).toThrow("Confira");
  });
});
