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

  it("bagaço: 168,26 t/h (TCC: 147,15)", () => {
    expect(Extracao.Extração["Vazão de Bagaço (ton/h)"]).toBe(168.26);
  });
  it("xarope: 63,64 t/h (TCC: 78,72) a 65 °Brix", () => {
    expect(evap["Vazão de Caldo em Cada Efeito (kg/h)"].at(-1)).toBe(63.64);
    expect(evap["Brix Final (º)"]).toBe(65);
  });
  it("vapor de escape: 69,16 t/h, com o aquecimento do caldo (TCC: 56,58 na figura, 59,58 no texto)", () => {
    expect(evap["Injeção de Vapor VE (ton/h)"]).toBe(69.16);
  });
  it("12.194 sacas por dia (TCC: 15.084), com SJM de 74,90%", () => {
    const cozedores = fabrica.Cozedores.Cozedores;
    expect(cozedores["Total de Sacas"]).toBeCloseTo(12194.32, 2);
    expect(cozedores["SJM (%)"]).toBe("74.90");
  });
  it("mel final: 23,29 t/h (TCC: 39)", () => {
    const cozedores = fabrica.Cozedores.Cozedores;
    expect(cozedores["Vazão de Mel Final"]).toBeCloseTo(23.29, 2);
  });
});

describe("etanol", () => {
  it("mosto: 18,82 °Brix e 302,09 m³/h (TCC: 21,25 e 362,93)", () => {
    const mosto = destilaria.TanqueMistura["Tanque de Mistura"];
    expect(mosto["ºBrix do Mosto"]).toBeCloseTo(18.82, 2);
    expect(mosto["Vazão do Mosto (m³/h)"]).toBeCloseTo(302.09, 2);
  });
  it("vinho: 303,64 m³/h a 9,01 °GL (TCC: 364,92 a 10,05)", () => {
    const vinho = destilaria.Fermentacao.Fermentacao;
    expect(vinho["Vazão do Vinho Fermentado (m³/h)"]).toBe(303.64);
    expect(vinho["GL do Vinho (% v/v)"]).toBe(9.01);
  });
  it("681 m³ por dia (TCC: 672), com 99,2% de eficiência na destilaria", () => {
    const colunaB = destilaria.ColunaB["Coluna B"];
    expect(colunaB["Total Produzido (m³/dia)"]).toBeCloseTo(681.09, 2);
    expect(destilaria.Destilaria["Eficiência da Destilaria (%)"]).toBeCloseTo(99.17, 2);
  });
});

describe("caldeiras", () => {
  const brix_pct = Extracao.Extração["Brix do Bagaço (%)"];
  const c1 = simularCaldeira({ ...CALDEIRAS.caldeira1, brix_pct });
  const c2 = simularCaldeira({ ...CALDEIRAS.caldeira2, brix_pct });
  const soma = (campo) => c1.Caldeira[campo] + c2.Caldeira[campo];

  it("sobra de bagaço: 46,21 t/h (TCC: 25,10)", () => {
    const queimado =
      CALDEIRAS.caldeira1.vazBagaco + CALDEIRAS.caldeira2.vazBagaco;
    const bagaco = Extracao.Extração["Vazão de Bagaço (ton/h)"];
    expect(bagaco - queimado).toBeCloseTo(46.21, 2);
  });
  it("eficiências sobre o PCI: 78,3% e 84,1% (TCC: 87,3% e 91,0%)", () => {
    expect(c1.Eficiencia.efiCaldeiraPCI_pct).toBeCloseTo(78.31, 2);
    expect(c2.Eficiencia.efiCaldeiraPCI_pct).toBeCloseTo(84.15, 2);
  });
  it("vapor de processo: 250 t/h no total (TCC: 22,25 e 36,19 kg/s, 210 t/h)", () => {
    expect(c1.Caldeira.vazaoVaporProcesso_kg_s).toBeCloseTo(25.93, 2);
    expect(c2.Caldeira.vazaoVaporProcesso_kg_s).toBeCloseTo(43.48, 2);
    expect(soma("vazaoVaporProcesso_kg_s") * 3.6).toBeCloseTo(249.9, 1);
  });
  it("energia: 47 MW em cogeração e 59 MW em condensação (TCC: 39 e 49)", () => {
    expect(soma("potEletricaCogeracao")).toBeCloseTo(46.8, 1);
    expect(soma("potEletricaCondensacao")).toBeCloseTo(58.5, 1);
  });
});
