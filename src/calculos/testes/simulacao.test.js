// Compara com referencia.json, gerado pelo código original da branch v1.0.
// A referência inclui os erros conhecidos: ao corrigir um deles, ela muda
// no mesmo commit, e a diferença mostra o efeito da correção.
import { describe, expect, it } from "vitest";
import { simularPontoMix } from "../oscilacaoMix";
import { gerarSafra } from "../safra";
import {
  lerFormulario,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "../simulacao";
import {
  FORMULARIO,
  SAFRA_FAIXAS,
  SAFRA_FIXOS,
  sorteioFixo,
} from "./cenarioBase";
import referencia from "./referencia.json";

// Tolerância mínima: o último dígito pode variar entre versões do Node
const conferir = (obtido, esperado, caminho = "") => {
  if (typeof esperado === "number") {
    expect(obtido, caminho).toBeCloseTo(esperado, 6);
  } else if (esperado !== null && typeof esperado === "object") {
    for (const chave of Object.keys(esperado)) {
      conferir(obtido[chave], esperado[chave], `${caminho} > ${chave}`);
    }
  } else {
    expect(obtido, caminho).toBe(esperado);
  }
};

describe("cenário base, etapa por etapa", () => {
  const entradas = lerFormulario(FORMULARIO);
  const Extracao = simularExtracao(entradas);
  const fabrica = simularFabrica(entradas, Extracao);

  it("açúcar", () => {
    conferir({ Extracao, ...fabrica }, referencia.acucar);
  });
  it("etanol", () => {
    conferir(simularDestilaria(entradas, Extracao, fabrica), referencia.alcool);
  });
  it("aceita os campos em texto, como o navegador entrega", () => {
    const texto = Object.fromEntries(
      Object.entries(FORMULARIO).map(([campo, valor]) => [campo, `${valor}`]),
    );
    expect(lerFormulario(texto)).toEqual(entradas);
  });
  it("entrada por vazão equivale à entrada por mix", () => {
    const vazao = Extracao.Extração["Vazão de Caldo para a Fábrica (m³/h)"];
    const porVazao = lerFormulario({
      ...FORMULARIO,
      modoEntradaFabrica: "vazao",
      vazaoCaldoPrimario: vazao,
    });
    expect(simularExtracao(porVazao)).toEqual(Extracao);
  });
});

describe("oscilação de mix", () => {
  it.each(referencia.mix)("mix de $mix%", (ponto) => {
    conferir(simularPontoMix(FORMULARIO, ponto.mix), ponto);
  });
  it("sequência de vapor impossível não trava a tela", () => {
    const dados = { ...FORMULARIO, seqEvaporador2: "V2" };
    expect(simularPontoMix(dados, 52)).toMatchObject({ sacas: 0, vaporVE: 0 });
  });
});

describe("planejamento de safra", () => {
  const rodar = (semente) =>
    gerarSafra(SAFRA_FIXOS, SAFRA_FAIXAS, 2e6, () => {}, sorteioFixo(semente));

  it("210 dias com sorteio fixo", async () => {
    conferir(await rodar(2026), referencia.safra);
  });
  it("mói a meta anual, qualquer que seja o sorteio", async () => {
    expect((await rodar(1)).totais.toneladaCana).toBeCloseTo(2e6, 3);
  });
});
