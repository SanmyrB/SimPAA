// Compara com referencia.json, gravado por `npm run referencia`. O primeiro saiu
// do código original da v1.0; cada correção o regrava no mesmo commit, e a
// diferença mostra o efeito dela.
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

const entradas = lerFormulario(FORMULARIO);
const Extracao = simularExtracao(entradas);
const fabrica = simularFabrica(entradas, Extracao);
const destilaria = simularDestilaria(entradas, Extracao, fabrica);

describe("cenário base, etapa por etapa", () => {
  it("açúcar", () => {
    conferir({ Extracao, ...fabrica }, referencia.acucar);
  });
  it("etanol", () => {
    conferir(destilaria, referencia.alcool);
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
  it("em 52%, repete as telas de açúcar e de etanol", () => {
    expect(simularPontoMix(FORMULARIO, 52)).toEqual({
      mix: 52,
      sacas: fabrica.Cozedores.Cozedores["Total de Sacas"],
      melFinal: fabrica.Cozedores.Cozedores["Vazão de Mel Final"],
      vaporVE: fabrica.Evaporadores.Evaporadores["Injeção de Vapor VE (ton/h)"],
      alcool: destilaria.ColunaB["Coluna B"]["Total Produzido (m³/dia)"],
    });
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
  it("com todos os dias no cenário base, repete o mix de 50%", async () => {
    const fixo = (valor) => ({ min: valor, max: valor });
    const faixas = {
      ...SAFRA_FAIXAS,
      umidadeBagaco: fixo(FORMULARIO.umidadeBagaço),
      fibraCana: fixo(FORMULARIO.fibraCana),
      disponibilidadeGeral: fixo(100),
      brixCaldoPrimario: fixo(FORMULARIO.brixCaldoPrimario),
      polCaldoPrimario: fixo(FORMULARIO.polCaldoPrimario),
      brixLodo: fixo(FORMULARIO.brixLodo),
      polFiltrado: fixo(FORMULARIO.polFiltrado),
      polXarope: fixo(FORMULARIO.polXarope),
      brixMelFinal: fixo(FORMULARIO.brixMelF),
      purezMelFinal: fixo(FORMULARIO.purezMelF),
    };
    const meta = FORMULARIO.toneladaCana * 210;
    const { totais } = await gerarSafra(SAFRA_FIXOS, faixas, meta, () => {});
    const dia = simularPontoMix(FORMULARIO, 50);
    expect(totais.sacas / 210).toBeCloseTo(dia.sacas, 6);
    expect(totais.alcool / 210).toBeCloseTo(dia.alcool, 6);
    expect(totais.vaporVE / 210 / 24).toBeCloseTo(dia.vaporVE, 6);
  });
  it("mói a meta anual, qualquer que seja o sorteio", async () => {
    expect((await rodar(1)).totais.toneladaCana).toBeCloseTo(2e6, 3);
  });
});
