// Formulário, sensibilidade e exportação da Simulação da Usina
import { describe, expect, it } from "vitest";
import { USINA_BASE } from "../cenarioBase";
import { caldoEquivalente, simularUsina } from "../usina";
import { EQUIPAMENTOS, INDICES, PARTES } from "../../usina/equipamentos";
import { abasDaUsina, objetoDaUsina } from "../../usina/exportar";
import { conferir, GRUPOS, listarEntradas } from "../../usina/formulario";
import { ALVOS, calcularSensibilidade, maiores } from "../../usina/sensibilidade";
import { criarExcel } from "../../utils/arquivos";

const base = simularUsina(USINA_BASE);

describe("formulário", () => {
  it("todo dado do cálculo tem um campo na tela", () => {
    const naTela = GRUPOS.flatMap((g) => g.campos.map(([campo]) => campo));
    const outros = /^(seqEvaporador\d|fluidoRegeneradores|modoEntradaFabrica)$/;
    // polCaldo nunca entrou na conta: o cálculo lê polCaldoPrimario
    const faltam = Object.keys(USINA_BASE).filter(
      (c) => !naTela.includes(c) && !outros.test(c) && c !== "polCaldo",
    );
    expect(faltam).toEqual([]);
    expect(naTela.filter((c) => !(c in USINA_BASE))).toEqual([]);
  });

  it("aceita o cenário base, também com os campos em texto", () => {
    const texto = Object.fromEntries(Object.entries(USINA_BASE).map(([k, v]) => [k, String(v)]));
    expect(() => conferir(texto)).not.toThrow();
    expect(simularUsina(texto)).toEqual(base);
  });

  it.each([
    ["", "fibraCana", /Preencha o campo Fibra da cana/],
    ["-1", "tempGasesCald3", /não pode ser negativo/],
    ["101", "purgaCald4", /0% a 100%/],
  ])("recusa %s em %s e diz qual é", (valor, campo, mensagem) => {
    let erro;
    try {
      conferir({ ...USINA_BASE, [campo]: valor });
    } catch (e) {
      erro = e;
    }
    expect(erro.message).toMatch(mensagem);
    expect(erro.campo).toBe(campo);
  });

  it("trocar mix por vazão não muda a usina", () => {
    const vazao = { ...USINA_BASE, ...caldoEquivalente(USINA_BASE), modoEntradaFabrica: "vazao" };
    expect(simularUsina(vazao).sacas / base.sacas).toBeCloseTo(1, 3);
    expect(caldoEquivalente(vazao).mixFabrica).toBeCloseTo(52, 1);
  });
});

describe("sensibilidade", () => {
  const lista = calcularSensibilidade(USINA_BASE, base);

  it("5% a menos de cana dá 5% a menos de tudo", () => {
    const cana = lista.find((x) => x.nome === "Cana do dia");
    for (const [alvo] of ALVOS) expect(cana[alvo]).toBeCloseTo(-5, 0);
  });

  it("cada barra tem um nome só dela", () => {
    expect(new Set(lista.map((x) => x.nome)).size).toBe(lista.length);
    for (const [alvo] of ALVOS) expect(maiores(lista, alvo).length).toBeGreaterThan(2);
  });
});

describe("mix nos extremos", () => {
  it.each([0, 100])("com %s%%, os números são possíveis e a exportação sai", (mixFabrica) => {
    const dados = { ...USINA_BASE, mixFabrica };
    const r = simularUsina(dados);
    for (const [nome, , valor] of INDICES) expect(valor(r), nome).toSatisfy(Number.isFinite);
    expect(() => [abasDaUsina(dados, r), objetoDaUsina(dados, r)]).not.toThrow();
  });
});

describe("exportação", () => {
  const abas = Object.fromEntries(abasDaUsina(USINA_BASE, base));
  const objeto = objetoDaUsina(USINA_BASE, base);

  it("leva as entradas, os totais e os evaporadores", () => {
    expect(abas.Resumo[1]).toEqual(["Açúcar", base.sacas, "sacas por dia"]);
    expect(abas.Entradas).toContainEqual(["Entrada de cana", "Cana do dia", 15000, "t"]);
    expect(abas.Entradas).toHaveLength(1 + listarEntradas(USINA_BASE).flatMap(([, l]) => l).length);
    expect(abas.Evaporadores).toHaveLength(7);
    expect(abas.Evaporadores[6]).toEqual(["Caixa 6", "Parado"]);
    expect(objeto.totais["Etanol (m³ por dia)"]).toBe(base.etanol);
    expect(Object.keys(objeto.resultados)).toEqual(EQUIPAMENTOS.map((q) => q.nome));
  });

  it("não perde valor no JSON por nome repetido", () => {
    for (const q of EQUIPAMENTOS)
      expect(Object.keys(objeto.resultados[q.nome]), q.nome).toHaveLength(q.mostra.length);
  });

  it("o Excel é um zip com uma folha por aba", async () => {
    const bytes = new Uint8Array(await criarExcel(Object.entries(abas)).arrayBuffer());
    const texto = new TextDecoder("latin1").decode(bytes);
    expect(texto.startsWith("PK\x03\x04")).toBe(true);
    expect(texto.match(/xl\/worksheets\/sheet\d\.xml/g).length).toBeGreaterThanOrEqual(10);
  });
});

it("todo equipamento aparece em alguma parte da simulação", () => {
  const ids = new Set(PARTES.flatMap(([, , equipamentos]) => equipamentos));
  expect([...ids].sort()).toEqual(EQUIPAMENTOS.map((q) => q.id).sort());
});
