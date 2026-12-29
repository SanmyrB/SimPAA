// Resultados publicados no TCC (docs/tcc/TCC.pdf) para o cenário base.
// Se um destes mudar, o README precisa registrar o antes e o depois.
import { describe, expect, it } from "vitest";
import { simularCaldeira } from "../PrevVapLib";
import {
  lerFormulario,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "../simulacao";
import { CALDEIRAS, FORMULARIO } from "./cenarioBase";

const entradas = lerFormulario(FORMULARIO);
const Extracao = simularExtracao(entradas);
const fabrica = simularFabrica(entradas, Extracao);
const destilaria = simularDestilaria(entradas, Extracao, fabrica);

describe("açúcar", () => {
  const evap = fabrica.Evaporadores.Evaporadores;

  it("bagaço: 147,15 t/h", () => {
    expect(Extracao.Extração["Vazão de Bagaço (ton/h)"]).toBe(147.15);
  });
  it("xarope: 78,72 t/h a 65 °Brix", () => {
    expect(evap["Vazão de Caldo em Cada Efeito (kg/h)"].at(-1)).toBe(78.72);
    expect(evap["Brix Final (º)"]).toBe(65);
  });
  it("vapor de escape: 56,58 t/h (o texto traz 59,58; a figura, 56,58)", () => {
    expect(evap["Injeção de Vapor VE (ton/h)"]).toBe(56.58);
  });
  it("15.084 sacas por dia, com SJM de 74,90%", () => {
    const cozedores = fabrica.Cozedores.Cozedores;
    expect(cozedores["Total de Sacas"]).toBeCloseTo(15083.87, 2);
    expect(cozedores["SJM (%)"]).toBe("74.90");
  });
});

describe("etanol", () => {
  it("mosto: 21,25 °Brix e 362,93 m³/h", () => {
    const mosto = destilaria.TanqueMistura["Tanque de Mistura"];
    expect(mosto["ºBrix do Mosto"]).toBeCloseTo(21.25, 2);
    expect(mosto["Vazão do Mosto (m³/h)"]).toBeCloseTo(362.93, 2);
  });
  it("vinho: 364,92 m³/h a 10,05 °GL", () => {
    const vinho = destilaria.Fermentacao.Fermentacao;
    expect(vinho["Vazão do Vinho Fermentado (m³/h)"]).toBe(364.92);
    expect(vinho["GL do Vinho (% v/v)"]).toBe(10.05);
  });
  it("672 m³ por dia", () => {
    expect(destilaria.ColunaB["Coluna B"]["Total Produzido (m³/dia)"]).toBe(672);
  });
});

describe("caldeiras", () => {
  const c1 = simularCaldeira(CALDEIRAS.caldeira1);
  const c2 = simularCaldeira(CALDEIRAS.caldeira2);
  const soma = (campo) => c1.Caldeira[campo] + c2.Caldeira[campo];

  it("eficiências: 87,3% e 91,0%", () => {
    expect(c1.Siegert.efiCaldeira_pct).toBeCloseTo(87.3, 1);
    expect(c2.Siegert.efiCaldeira_pct).toBeCloseTo(91, 1);
  });
  it("vapor de processo: 22,25 e 36,19 kg/s, 210 t/h no total", () => {
    expect(c1.Caldeira.vazaoVaporProcesso_kg_s).toBeCloseTo(22.25, 2);
    expect(c2.Caldeira.vazaoVaporProcesso_kg_s).toBeCloseTo(36.19, 2);
    expect(soma("vazaoVaporProcesso_kg_s") * 3.6).toBeCloseTo(210, 0);
  });
  it("energia: 39 MW em cogeração e 49 MW em condensação", () => {
    expect(soma("potEletricaCogeracao")).toBeCloseTo(39, 0);
    expect(soma("potEletricaCondensacao")).toBeCloseTo(49, 0);
  });
});
