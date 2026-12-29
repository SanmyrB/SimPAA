// Resultados do cenário base do TCC (docs/tcc/TCC.pdf). Onde uma correção mudou
// o valor, o publicado aparece entre parênteses, e o README explica o motivo.
import { describe, expect, it } from "vitest";
import { simularCaldeira } from "../PrevVapLib";
import {
  lerFormulario,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "../simulacao";
import { CALDEIRAS, FORMULARIO } from "./cenarioBase";

// 117,17% da fibra são os 90 t/h de água do TCC; as telas usam 250%
const entradas = { ...lerFormulario(FORMULARIO), embebicaoFibra: 117.17 };
const Extracao = simularExtracao(entradas);
const fabrica = simularFabrica(entradas, Extracao);
const destilaria = simularDestilaria(entradas, Extracao, fabrica);

describe("açúcar", () => {
  const evap = fabrica.Evaporadores.Evaporadores;

  it("bagaço: 147,15 t/h", () => {
    expect(Extracao.Extração["Vazão de Bagaço (ton/h)"]).toBe(147.15);
  });
  it("xarope: 71,58 t/h (TCC: 78,72) a 65 °Brix", () => {
    expect(evap["Vazão de Caldo em Cada Efeito (kg/h)"].at(-1)).toBe(71.58);
    expect(evap["Brix Final (º)"]).toBe(65);
  });
  it("vapor de escape: 54,61 t/h (TCC: 56,58 na figura, 59,58 no texto)", () => {
    expect(evap["Injeção de Vapor VE (ton/h)"]).toBe(54.61);
  });
  it("13.716 sacas por dia (TCC: 15.084), com SJM de 74,90%", () => {
    const cozedores = fabrica.Cozedores.Cozedores;
    expect(cozedores["Total de Sacas"]).toBeCloseTo(13715.74, 2);
    expect(cozedores["SJM (%)"]).toBe("74.90");
  });
  it("mel final: 26,19 t/h (TCC: 39)", () => {
    const cozedores = fabrica.Cozedores.Cozedores;
    expect(cozedores["Vazão de Mel Final"]).toBeCloseTo(26.19, 2);
  });
});

describe("etanol", () => {
  it("mosto: 20,08 °Brix e 314,42 m³/h (TCC: 21,25 e 362,93)", () => {
    const mosto = destilaria.TanqueMistura["Tanque de Mistura"];
    expect(mosto["ºBrix do Mosto"]).toBeCloseTo(20.08, 2);
    expect(mosto["Vazão do Mosto (m³/h)"]).toBeCloseTo(314.42, 2);
  });
  it("vinho: 316,03 m³/h a 9,66 °GL (TCC: 364,92 a 10,05)", () => {
    const vinho = destilaria.Fermentacao.Fermentacao;
    expect(vinho["Vazão do Vinho Fermentado (m³/h)"]).toBe(316.03);
    expect(vinho["GL do Vinho (% v/v)"]).toBe(9.66);
  });
  it("758 m³ por dia (TCC: 672), com 99% de eficiência na destilaria", () => {
    const colunaB = destilaria.ColunaB["Coluna B"];
    expect(colunaB["Total Produzido (m³/dia)"]).toBeCloseTo(758.47, 2);
    expect(destilaria.Destilaria["Eficiência da Destilaria (%)"]).toBe(99);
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
