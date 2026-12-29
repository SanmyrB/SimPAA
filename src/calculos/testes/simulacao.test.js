// Compara com referencia.json, gravado por `npm run referencia`. O primeiro saiu
// do código original da v1.0; cada correção o regrava no mesmo commit, e a
// diferença mostra o efeito dela.
import { describe, expect, it } from "vitest";
import { simularPontoMix } from "../oscilacaoMix";
import { colunaB } from "../PrevDestLib";
import { calcularBalaoFlash, consumoVapor } from "../PrevAcucarLib";
import { simularCaldeira } from "../PrevVapLib";
import { gerarSafra } from "../safra";
import {
  lerFormulario,
  polDoXarope,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "../simulacao";
import {
  CALDEIRAS,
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
    const moenda = simularExtracao(porVazao).Extração;
    // a vazão digitada tem 2 casas, e a massa pode mudar 0,01 t/h
    for (const [campo, valor] of Object.entries(Extracao.Extração)) {
      expect(moenda[campo], campo).toBeCloseTo(valor, 1);
    }
  });
});

describe("oscilação de mix", () => {
  it.each(referencia.mix)("mix de $mix%", (ponto) => {
    conferir(simularPontoMix(FORMULARIO, ponto.mix), ponto);
  });
  it.each([5, 52, 100])("em %i%, repete as telas de açúcar e de etanol", (mix) => {
    const e = lerFormulario({ ...FORMULARIO, mixFabrica: mix });
    const ext = simularExtracao(e);
    const fab = simularFabrica(e, ext);
    const dest = simularDestilaria(e, ext, fab);
    expect(simularPontoMix(FORMULARIO, mix)).toEqual({
      mix,
      sacas: fab.Cozedores.Cozedores["Total de Sacas"],
      melFinal: fab.Cozedores.Cozedores["Vazão de Mel Final"],
      vaporVE: fab.Evaporadores.Evaporadores["Injeção de Vapor VE (ton/h)"],
      alcool: dest.ColunaB["Coluna B"]["Total Produzido (m³/dia)"],
    });
  });
  it("em 0%, a fábrica não roda e todo o caldo vira etanol", () => {
    const e = lerFormulario({ ...FORMULARIO, mixFabrica: 0 });
    const ext = simularExtracao(e);
    const fab = simularFabrica(e, ext);
    expect(fab).toEqual({});
    const mosto = simularDestilaria(e, ext, fab).TanqueMistura["Tanque de Mistura"];
    expect(mosto["ºBrix do Mosto"]).toBeCloseTo(
      ext.Extração["Brix do Caldo Misto (º)"],
      6,
    );
    expect(mosto["Pureza do Mosto (%)"]).toBeCloseTo(
      (FORMULARIO.polCaldoPrimario / FORMULARIO.brixCaldoPrimario) * 100,
      6,
    );
    expect(simularPontoMix(FORMULARIO, 0)).toMatchObject({ sacas: 0, vaporVE: 0 });
  });
  it("o etanol cai de 0% a 100%, sem salto nas pontas", () => {
    const etanol = Array.from(
      { length: 101 },
      (_, mix) => simularPontoMix(FORMULARIO, mix).alcool,
    );
    expect(Math.max(...etanol)).toBe(etanol[0]);
    expect(Math.min(...etanol)).toBe(etanol[100]);
    expect(etanol[100]).toBeGreaterThan(0);
    for (let mix = 1; mix <= 100; mix++) {
      const salto = Math.abs(etanol[mix] - etanol[mix - 1]);
      expect(salto, `mix de ${mix}%`).toBeLessThan(30);
    }
  });
  it("campo vazio dá aviso", () => {
    const dados = { ...FORMULARIO, temperaturaCaldoPrimario: "" };
    expect(() => simularPontoMix(dados, 52)).toThrow("campo vazio");
  });
});

describe("balanço de massa do caldo e do mel", () => {
  const CALDO = 625 + 192.03 - 168.26; // cana + embebição − bagaço, em t/h
  const ext = Extracao.Extração;
  const mosto = destilaria.TanqueMistura["Tanque de Mistura"];
  const cozedores = fabrica.Cozedores.Cozedores;

  it("volume é a massa dividida pela massa específica", () => {
    const brix = ext["Brix do Caldo Misto (º)"];
    const rho = 0.000028 * brix ** 2 + 0.002951 * brix + 1.01037; // TCC, eq. 16
    expect(ext["Vazão de Caldo Misto (m³/h)"]).toBeCloseTo(CALDO / rho, 1);
    expect(ext["Vazão de Caldo para a Fábrica (m³/h)"]).toBeCloseTo(
      (0.52 * CALDO) / rho,
      1,
    );
  });
  it("a caleação recebe 52% da massa de caldo da moenda", () => {
    const cal = fabrica.Caleacao.Caleacao;
    const entrada =
      cal["Vazão Caldo Saída (kg/h)"] -
      cal["Vazão de Água (kg/h)"] -
      cal["Vazão de Cal (kg/h)"];
    expect(entrada / 1000).toBeCloseTo(0.52 * CALDO, 1);
  });
  it("o balão flash recebe o caldo diluído pela caleação e só tira água", () => {
    const cal = fabrica.Caleacao.Caleacao;
    const flash = fabrica.Flash["Balao Flash"];
    const entra =
      (cal["Vazão Caldo Saída (kg/h)"] / 1000) * cal["Brix Saída (°Bx)"];
    const sai =
      flash["Vazão de Saída do Balão Flash (ton/h)"] *
      flash["Brix de Saída do Balão Flash (º)"];
    expect(sai).toBeCloseTo(entra, 6);
  });
  it("a destilaria recebe os outros 48%, mais o mel e o filtrado", () => {
    const filtrado = fabrica.FiltroPrensa["Filtro Prensa"];
    const caldo =
      mosto["Vazão do Mosto (ton/h)"] -
      mosto["Vazão de Água Adicionada (ton/h)"] -
      cozedores["Vazão de Mel Final"] -
      filtrado["Vazão de Filtrado (ton/h)"];
    expect(caldo).toBeCloseTo(0.48 * CALDO, 1);
  });
  it("os sólidos do xarope saem no açúcar e no mel", () => {
    const xarope =
      fabrica.Evaporadores.Evaporadores["Vazão de Caldo em Cada Efeito (kg/h)"];
    const saida =
      cozedores["Vazão de Açúcar Final"] +
      cozedores["Vazão de Mel Final"] * (FORMULARIO.brixMelF / 100);
    expect(saida).toBeCloseTo(xarope.at(-1) * 0.65, 6);
  });
  it.each([0, 5, 52, 100])("em %i%, não sai mais sólido nem sacarose do que entra", (mix) => {
    const e = lerFormulario({ ...FORMULARIO, mixFabrica: mix });
    const moenda = simularExtracao(e);
    const fab = simularFabrica(e, moenda);
    const tanque = simularDestilaria(e, moenda, fab).TanqueMistura;
    const m = tanque["Tanque de Mistura"];
    const caldo = moenda.Extração["Vazão de Caldo Misto (ton/h)"];
    const brixCaldo = moenda.Extração["Brix do Caldo Misto (º)"];
    const polCaldo = moenda.Extração["Pol do Caldo Misto (º)"];
    const acucar = fab.Cozedores?.Cozedores["Vazão de Açúcar Final"] ?? 0;
    const solidosMosto = m["Vazão do Mosto (ton/h)"] * (m["ºBrix do Mosto"] / 100);
    const sacaroseMosto = solidosMosto * (m["Pureza do Mosto (%)"] / 100);

    const solidos = (acucar + solidosMosto) / (caldo * (brixCaldo / 100));
    expect(solidos).toBeLessThan(1.0005);
    expect(solidos).toBeGreaterThan(0.995);
    // a perda vem dos valores de Pol do xarope e do filtrado, que são digitados
    const sacarose = (acucar + sacaroseMosto) / (caldo * (polCaldo / 100));
    expect(sacarose).toBeLessThan(1.0005);
    expect(sacarose).toBeGreaterThan(0.965);
  });
  it.each([700, -10])("fábrica com %i m³/h de caldo dá aviso", (vazao) => {
    const e = lerFormulario({
      ...FORMULARIO,
      modoEntradaFabrica: "vazao",
      vazaoCaldoPrimario: vazao,
    });
    expect(() => simularExtracao(e)).toThrow("entre 0 e 615");
  });
});

describe("disponibilidade", () => {
  it.each([
    "disponibilidadeAgricola",
    "disponibilidadeClimatica",
    "disponibilidadeIndustrial",
  ])("%s de 80% vale para o açúcar e para o etanol", (campo) => {
    const e = lerFormulario({ ...FORMULARIO, [campo]: 80 });
    const ext = simularExtracao(e);
    const fab = simularFabrica(e, ext);
    const { Cozedores } = fab.Cozedores;
    const coluna = simularDestilaria(e, ext, fab).ColunaB["Coluna B"];
    expect(Cozedores["Total de Sacas"]).toBeCloseTo(
      Cozedores["Vazão de Açúcar Final"] * 19.2 * 20,
      6,
    );
    expect(coluna["Total Produzido (m³/dia)"]).toBeCloseTo(
      coluna["Vazão de AEHC (m³/h)"] * 19.2,
      0,
    );
  });
});

describe("embebição", () => {
  const simular = (toneladaCana) => {
    const e = lerFormulario({ ...FORMULARIO, toneladaCana });
    const ext = simularExtracao(e);
    const fab = simularFabrica(e, ext);
    const colunaB = simularDestilaria(e, ext, fab).ColunaB["Coluna B"];
    return {
      moenda: ext.Extração,
      sacas: fab.Cozedores.Cozedores["Total de Sacas"],
      etanol: colunaB["Total Produzido (m³/dia)"],
    };
  };
  const base = simular(15000);

  it("com 117,17% da fibra, são os 90 t/h de água do TCC", () => {
    const e = { ...lerFormulario(FORMULARIO), embebicaoFibra: 117.17 };
    expect(
      simularExtracao(e).Extração["Vazão de Água de Embebição (ton/h)"],
    ).toBeCloseTo(90, 1);
  });
  it.each([500, 5000, 30000])("em %i t por dia, a água, o açúcar e o etanol acompanham a cana", (cana) => {
    const { moenda, sacas, etanol } = simular(cana);
    const fibra = (cana / 24) * (FORMULARIO.fibraCana / 100);
    expect(moenda["Embebição (%)"]).toBe(250);
    expect(moenda["Vazão de Água de Embebição (ton/h)"]).toBeCloseTo(
      fibra * 2.5,
      1,
    );
    expect(sacas / base.sacas / (cana / 15000)).toBeCloseTo(1, 2);
    expect(etanol / base.etanol / (cana / 15000)).toBeCloseTo(1, 2);
  });
  it("sem cana, dá aviso", () => {
    expect(() => simular(0)).toThrow("maior que zero");
  });
});

const moer = (dados) => simularExtracao({ ...entradas, ...dados }).Extração;
const solidos = (moenda) =>
  (moenda["Vazão de Caldo Misto (ton/h)"] * moenda["Brix do Caldo Misto (º)"]) /
  100;

describe("calor latente do vapor", () => {
  it("repete o aquecedor de Hugot (p. 512): 6,5 t/h levam 100 t/h de 30 a 67 ºC", () => {
    // cp 0,9 é o do caldo a 16,7 ºBrix; o vapor está a 92 ºC
    expect(consumoVapor(100000 * 0.9 * (67 - 30), 92) / 6540).toBeCloseTo(1, 1);
  });
  it("a perda de 5% aumenta o consumo", () => {
    expect(consumoVapor(1e6, 100)).toBeCloseTo(1e6 / (537 * 0.95), 6);
  });
  it("o balão flash usa o calor latente da temperatura de saída", () => {
    const flash = calcularBalaoFlash(100, 10, 105, 99)["Balao Flash"];
    const agua = (100 * 0.94 * 6) / (607 - 0.7 * 99);
    expect(flash["Vazão de Saída do Balão Flash (ton/h)"]).toBeCloseTo(100 - agua, 6);
  });
});

describe("aquecimento do caldo", () => {
  const aquecer = (dados) => {
    const e = { ...entradas, ...dados };
    const Moenda = simularExtracao(e);
    const f = simularFabrica(e, Moenda);
    return {
      regen: f.Regeneradores.Aquecedor,
      troc: f.TrocadorCalor.TrocadorCalor,
      flash: f.Flash["Balao Flash"],
      evap: f.Evaporadores.Evaporadores,
      sacas: f.Cozedores.Cozedores["Total de Sacas"],
      f,
      Moenda,
      e,
    };
  };
  const SAIDA = "Lista de Temperaturas (ºC)";
  const VAPOR = "Consumo de vapor (t/h)";
  const SANGRIA = "Lista de Sangrias em cada efeito (kg/h)"; // em t/h
  const GERADO = "Lista de Vapores Gerados (kg/h)"; // em t/h

  it("repete a área do aquecedor 1 de Hugot (p. 513): 648 kcal/m²h°C e 126 m²", () => {
    const { regen, troc } = aquecer();
    const cp = 1 - 0.006 * fabrica.Caleacao.Caleacao["Brix Saída (°Bx)"];
    const vazao = fabrica.Caleacao.Caleacao["Vazão Caldo Saída (kg/h)"];
    const [Tv, to] = [troc["Temperatura do Vapor (ºC)"], regen[SAIDA].at(-1)];
    const area = (m, c, k, T, t0, t) => ((m * c) / k) * Math.log((T - t0) / (T - t));
    expect(area(100000, 0.9, 92 * 7.04, 92, 30, 67)).toBeCloseTo(126, 0);
    expect(
      area(vazao, cp, Tv * (5 + troc["Velocidade (m/s)"]), Tv, to, 105),
    ).toBeCloseTo(troc["Área Necessária (m²)"], 0);
  });
  it("o caldo sai dos trocadores na temperatura pedida, e o balão flash evapora", () => {
    const { troc, flash, f } = aquecer();
    expect(troc[SAIDA].at(-1)).toBe(105);
    expect(flash["Vazão de Saída do Balão Flash (ton/h)"]).toBeLessThan(
      f.Caleacao.Caleacao["Vazão Caldo Saída (kg/h)"] / 1000 - 3,
    );
  });
  it("sem regenerador, a demanda de vapor cresce na proporção da temperatura", () => {
    const [com, sem] = [50, 27].map((t) => aquecer({ tempRegeneradores: t }));
    expect(sem.troc[VAPOR] / com.troc[VAPOR]).toBeCloseTo((105 - 27) / (105 - 50), 2);
    expect(sem.sacas).toBeCloseTo(com.sacas, 6);
  });
  it.each(["vinhaca", "condensado"])("a %s perde o calor que o caldo ganha", (fluido) => {
    const { regen, Moenda } = aquecer({ fluidoRegeneradores: fluido });
    const m = Moenda.Extração;
    const ganho =
      m["Vazão de Caldo para a Fábrica (ton/h)"] *
      (1 - 0.006 * m["Brix do Caldo Misto (º)"]) *
      (regen[SAIDA][1] - regen[SAIDA][0]);
    const perda =
      regen["Vazão do Fluido Quente (ton/h)"] *
      (85 - regen["Temperatura de Saída do Fluido Quente (ºC)"]);
    expect(perda / ganho).toBeCloseTo(1, 2);
  });
  it("usa a vinhaça que a destilaria produz", () => {
    const { regen, e, Moenda, f } = aquecer();
    expect(regen["Vazão do Fluido Quente (ton/h)"]).toBeCloseTo(
      simularDestilaria(e, Moenda, f).ColunaAA1["Coluna AA1"]["S3 (ton/h)"],
      1,
    );
  });
  it("sem vinhaça bastante, o caldo sai mais frio e o vapor completa", () => {
    const pouca = aquecer({ mix: 100 });
    const muita = aquecer({ mix: 100, fluidoRegeneradores: "condensado" });
    expect(pouca.regen[SAIDA].at(-1)).toBeLessThan(40);
    expect(muita.regen[SAIDA].at(-1)).toBe(50);
    expect(pouca.troc[VAPOR]).toBeGreaterThan(muita.troc[VAPOR]);
  });
  it.each([20, 52, 100])("com mix de %i%, a sangria do 1º efeito é o vapor dos trocadores", (mix) => {
    const { troc, evap } = aquecer({ mix });
    expect(evap[SANGRIA][0]).toBeCloseTo(troc[VAPOR], 2);
    expect(evap[SANGRIA].slice(1).every((s) => s === 0)).toBe(true);
    // o que sobra do 1º efeito basta para o 2º
    expect(evap[GERADO][0] - evap[SANGRIA][0]).toBeGreaterThan(
      evap["Lista Consumo por Efeito (kg/h)"][1],
    );
  });
  it("a sangria muda onde a água evapora, e não o total nem o xarope", () => {
    const { evap } = aquecer();
    const caldo = evap["Vazão de Caldo em Cada Efeito (kg/h)"];
    const brix = evap["Brix Efeitos (º)"];
    caldo.forEach((v, i) => expect((v * brix[i]) / (caldo[0] * brix[0])).toBeCloseTo(1, 3));
    expect(brix.at(-1)).toBe(65);
  });
  it.each([
    [{ tempTrocador: 130 }, "Aumente a pressão"],
    [{ pressaoVapor: 0.2 }, "Aumente a pressão"],
    [{ tempRegeneradores: 20 }, "precisam subir"],
    [{ tempRegeneradores: 106 }, "precisam subir"],
    [{ tempRegeneradores: NaN }, "precisam subir"],
    [{ tempFluidoQuente: 45 }, "mais quente"],
    [{ numRegeneradores: 0 }, "1 ou mais"],
    [{ fluidoRegeneradores: "água" }, "Escolha"],
  ])("%o dá aviso", (dados, aviso) => {
    expect(() => aquecer(dados)).toThrow(aviso);
  });
});

describe("bagaço", () => {
  const BAGACO = "Vazão de Bagaço (ton/h)";

  it("é a fibra, os sólidos que a moenda deixou e a água da umidade", () => {
    const moenda = moer();
    const fibra = 625 * 0.1229;
    const solidosDaCana = (625 - 1.25 * fibra) * 0.1708;
    const agua = moenda[BAGACO] * 0.522;
    expect(fibra + solidosDaCana - solidos(moenda) + agua).toBeCloseTo(
      moenda[BAGACO],
      1,
    );
  });
  it("fica na faixa de Hugot (p. 948 e 950)", () => {
    const moenda = moer();
    const porCana = moenda[BAGACO] / 625;
    expect(porCana).toBeGreaterThan(0.24);
    expect(porCana).toBeLessThan(0.3);
    const dissolvidos = 1 - 0.522 - (625 * 0.1229) / moenda[BAGACO];
    expect(dissolvidos).toBeGreaterThan(0.02);
    expect(dissolvidos).toBeLessThan(0.04);
  });
  it("mais úmido, pesa mais e deixa menos caldo", () => {
    const [seco, umido] = [48, 54].map((umidadeBagaco) => moer({ umidadeBagaco }));
    const caldo = "Vazão de Caldo Misto (ton/h)";
    expect(umido[BAGACO]).toBeGreaterThan(seco[BAGACO] + 15);
    expect(umido[BAGACO] - seco[BAGACO]).toBeCloseTo(seco[caldo] - umido[caldo], 1);
  });
  it.each([
    ["umidadeBagaco", -5],
    ["umidadeBagaco", 80],
    ["umidadeBagaco", 100],
    ["umidadeBagaco", 120],
    ["brixCaldo", 0],
  ])("%s de %i, que não fecha a conta, dá aviso", (campo, valor) => {
    expect(() => moer({ [campo]: valor })).toThrow("umidade do bagaço");
  });
});

// O Brix e a Pol digitados são do caldo primário; a água dilui o caldo misto
describe("extração da moenda e diluição do caldo", () => {
  it("repete a composição da cana de Rein (p. 45): 15 t de sólidos em 100 t", () => {
    const cana = { toneladaCana: 2400, fibraCana: 14, extracaoMoenda: 100 };
    expect(solidos(moer({ ...cana, brixCaldo: 1500 / 82.5 }))).toBeCloseTo(15, 2);
  });
  it("repete a moenda de Rein (p. 154), com até 2% de diferença", () => {
    const moenda = moer({
      toneladaCana: 2400,
      fibraCana: 15,
      umidadeBagaco: 50,
      embebicaoFibra: 280,
      brixCaldo: 19.7,
      extracaoMoenda: 95.8,
    });
    // a diferença: no livro, 0,28 t/h de fibra fina sai com o caldo
    const livro = {
      "Vazão de Bagaço (ton/h)": 30.79,
      "Vazão de Caldo Misto (ton/h)": 111.21,
      "Brix do Caldo Misto (º)": 13.8,
    };
    for (const [campo, valor] of Object.entries(livro)) {
      expect(moenda[campo] / valor, campo).toBeGreaterThan(0.98);
      expect(moenda[campo] / valor, campo).toBeLessThan(1.02);
    }
  });
  it("mais água dá mais caldo, mas os sólidos são os mesmos", () => {
    const [pouca, muita] = [117.17, 250].map((embebicaoFibra) =>
      moer({ embebicaoFibra }),
    );
    const caldo = "Vazão de Caldo Misto (ton/h)";
    expect(muita[caldo] - pouca[caldo]).toBeCloseTo(102.03, 1);
    expect(solidos(muita)).toBeCloseTo(solidos(pouca), 2);
  });
  it("o caldo leva a parte extraída dos sólidos, com a mesma pureza", () => {
    const [toda, parte] = [100, 96].map((extracaoMoenda) =>
      moer({ extracaoMoenda }),
    );
    expect(solidos(parte) / solidos(toda)).toBeCloseTo(0.96, 4);
    expect(
      parte["Pol do Caldo Misto (º)"] / parte["Brix do Caldo Misto (º)"],
    ).toBeCloseTo(entradas.polCaldo / entradas.brixCaldo, 6);
  });
  it("com mais água, a evaporação gasta mais vapor", () => {
    const vapor = (embebicaoFibra) => {
      const e = { ...entradas, embebicaoFibra };
      const evap = simularFabrica(e, simularExtracao(e)).Evaporadores;
      return evap.Evaporadores["Injeção de Vapor VE (ton/h)"];
    };
    expect(vapor(250)).toBeGreaterThan(vapor(117.17) * 1.2);
  });
  it("vale nas telas de mix e de safra", async () => {
    const menor = { extracaoMoenda: 48 };
    const mix = (dados) => simularPontoMix({ ...FORMULARIO, ...dados }, 52);
    const safra = async (dados) => {
      const fixos = { ...SAFRA_FIXOS, ...dados };
      const sorteio = sorteioFixo(1);
      return (await gerarSafra(fixos, SAFRA_FAIXAS, 2e6, () => {}, sorteio)).totais;
    };
    for (const [baixa, normal] of [
      [mix(menor), mix()],
      [await safra(menor), await safra()],
    ]) {
      expect(baixa.sacas).toBeLessThan(normal.sacas * 0.6);
      expect(baixa.alcool).toBeLessThan(normal.alcool * 0.6);
    }
  });
  it.each([0, -5, 101])("extração de %i% dá aviso", (extracaoMoenda) => {
    expect(() => moer({ extracaoMoenda })).toThrow("extração da moenda");
  });
  it("extração vazia dá aviso", () => {
    const dados = { ...FORMULARIO, extracaoMoenda: "" };
    expect(() => lerFormulario(dados)).toThrow("campo vazio");
  });
});

// °INPM é % em massa e °GL é % em volume: 93,2 °INPM são 95,6 °GL
describe("destilação", () => {
  const RHO_ETANOL = 0.789; // t/m³
  const VINHACA = FORMULARIO.etanolVinhaca / 100;
  const FLEGMACA = FORMULARIO.etanolFlegmaca / 100;
  const destilar = (dados) => {
    const e = lerFormulario({ ...FORMULARIO, ...dados });
    const ext = simularExtracao(e);
    return simularDestilaria(e, ext, simularFabrica(e, ext));
  };
  const eficiencia = (dados) =>
    destilar(dados).Destilaria["Eficiência da Destilaria (%)"];
  const vazoes = (coluna) =>
    ["S1 (ton/h)", "S2 (ton/h)", "S3 (ton/h)"].map((s) => coluna[s]);

  it("a coluna AA1 recebe o vinho em massa, com o teor em °INPM", () => {
    const vinho = destilaria.Fermentacao.Fermentacao;
    const massa =
      (vinho["Vazão do Vinho Fermentado (m³/h)"] *
        vinho["Densidade do Vinho (kg/m³)"]) /
      1000;
    const etanol = vinho["Vazão de Etanol Disponível (m³/h)"] * RHO_ETANOL;
    expect(vinho["INPM do Vinho (% m/m)"]).toBeCloseTo((etanol / massa) * 100, 1);

    const [S1, S2, S3] = vazoes(destilaria.ColunaAA1["Coluna AA1"]);
    expect(S1 + S2 + S3).toBeCloseTo(massa, 1);
    expect(S1 * 0.92 + S2 * 0.07 + S3 * VINHACA).toBeCloseTo(etanol, 1);
  });
  it.each([0, 52, 100])("em %i%, o hidratado sai a 93,2 °INPM, que são 95,6 °GL", (mix) => {
    const b = destilar({ mixFabrica: mix }).ColunaB["Coluna B"];
    const emMassa = b["S1 (ton/h)"] * 0.932;
    const emVolume = b["Vazão de AEHC (m³/h)"] * 0.956 * RHO_ETANOL;
    expect(emVolume / emMassa).toBeCloseTo(1, 2);
  });
  it("a corrente intermediária da coluna B é o óleo fúsel, de 10 a 15 kg por t de etanol", () => {
    const [S1, S2] = vazoes(destilaria.ColunaB["Coluna B"]);
    const kgPorTonelada = (S2 * 1000) / (S1 * 0.932);
    expect(kgPorTonelada).toBeGreaterThan(10);
    expect(kgPorTonelada).toBeLessThan(15);
  });
  it.each([0, 5, 52, 100])("em %i%, o etanol que sai da coluna AA1 é o que entra na B", (mix) => {
    const dest = destilar({ mixFabrica: mix });
    const a = vazoes(dest.ColunaAA1["Coluna AA1"]);
    const b = vazoes(dest.ColunaB["Coluna B"]);
    const flegma = a[0] * 0.92 + a[1] * 0.07;
    const saidasB = b[0] * 0.932 + b[1] * 0.058 + b[2] * FLEGMACA;
    expect(saidasB).toBeCloseTo(flegma, 2);

    const vinho = dest.Fermentacao.Fermentacao;
    expect(saidasB + a[2] * VINHACA).toBeCloseTo(
      vinho["Vazão de Etanol Disponível (ton/h)"],
      1,
    );
  });
  it("na coluna B, a massa e o etanol que entram são os que saem", () => {
    const [S1, S2, S3] = vazoes(
      colunaB({
        vazIn: 100,
        fracEtIn: 0.15,
        fracEtTopo: 0.932,
        fracEtLiq: 0.058,
        fracEtFundo: 0.01,
        oleoFusel: 0.0125,
      })["Coluna B"],
    );
    expect(S1 + S2 + S3).toBeCloseTo(100, 1);
    expect(S1 * 0.932 + S2 * 0.058 + S3 * 0.01).toBeCloseTo(15, 1);
  });
  it("com os teores que a tela abre, a eficiência é de 99%", () => {
    expect(eficiencia()).toBeCloseTo(99, 1);
  });
  it("a eficiência é o etanol do vinho menos o que sai na vinhaça, na flegmaça e no óleo fúsel", () => {
    const dest = destilar({ etanolVinhaca: 0.3, etanolFlegmaca: 0.6 });
    const vinho = dest.Fermentacao.Fermentacao;
    const a = vazoes(dest.ColunaAA1["Coluna AA1"]);
    const b = vazoes(dest.ColunaB["Coluna B"]);
    const perdido = a[2] * 0.003 + b[2] * 0.006 + b[1] * 0.058;
    const etanol = vinho["Vazão de Etanol Disponível (ton/h)"];
    expect(dest.Destilaria["Eficiência da Destilaria (%)"]).toBeCloseTo(
      (1 - perdido / etanol) * 100,
      1,
    );
  });
  it.each(["etanolVinhaca", "etanolFlegmaca"])("%s maior dá eficiência menor", (campo) => {
    const valores = [0, 0.02, 0.058, 0.5, 2].map((teor) =>
      eficiencia({ [campo]: teor }),
    );
    valores.reduce((anterior, atual) => {
      expect(atual).toBeLessThan(anterior);
      return atual;
    });
  });
  it.each([
    ["etanolVinhaca", -0.1, "vinhaça"],
    ["etanolVinhaca", 7.8, "vinhaça"],
    ["etanolFlegmaca", 14, "flegmaça"],
    ["etanolFlegmaca", "", "campo vazio"],
  ])("%s de '%s' dá aviso", (campo, teor, aviso) => {
    expect(() => destilar({ [campo]: teor })).toThrow(aviso);
  });
  it("os teores digitados valem nas telas de mix e de safra", async () => {
    const perdas = { etanolVinhaca: 1, etanolFlegmaca: 1 };
    const mix = (dados) => simularPontoMix({ ...FORMULARIO, ...dados }, 52).alcool;
    expect(mix(perdas)).toBeLessThan(mix() * 0.9);

    const safra = async (dados) => {
      const fixos = { ...SAFRA_FIXOS, ...dados };
      const { totais } = await gerarSafra(
        fixos,
        SAFRA_FAIXAS,
        2e6,
        () => {},
        sorteioFixo(1),
      );
      return totais.alcool;
    };
    expect(await safra(perdas)).toBeLessThan((await safra()) * 0.9);
  });
  it("a tela de açúcar não precisa informar os teores", () => {
    const dados = { ...FORMULARIO };
    delete dados.etanolVinhaca;
    delete dados.etanolFlegmaca;
    expect(() => lerFormulario(dados)).not.toThrow();
  });
});

// V1 é o vapor do primeiro evaporador ativo, V2 o do segundo, e assim por diante
describe("vapor dos evaporadores", () => {
  const simular = (...tiposVapor) =>
    simularFabrica({ ...entradas, tiposVapor }, Extracao);
  const P = "Parado";

  it("todos parados dá aviso", () => {
    expect(() => simular(P, P, P, P, P, P)).toThrow("Todos os evaporadores");
  });
  it.each([
    ["o próprio vapor", ["VE", "V2", "V2", "V3", "V4", P], "Pré 3000"],
    ["vapor de um posterior", ["V2", "VE", "V2", "V3", "V4", P], "Pré 3500"],
    ["vapor que não existe", ["VE", "V1", P, P, "V4", P], "Caixa 5"],
    ["numeração antiga com um parado", ["VE", "V1", P, "V3", "V4", P], "Caixa 4"],
  ])("%s dá aviso", (_, tipos, evaporador) => {
    expect(() => simular(...tipos)).toThrow(`${evaporador} não pode receber`);
  });
  it.each([
    ["dois no escape", ["VE", "VE", "V1", "V2", "V3", P]],
    ["um parado no meio", ["VE", "V1", P, "V2", "V3", P]],
    ["só um ativo", [P, P, P, P, P, "VE"]],
  ])("%s é aceito", (_, tipos) => {
    const evap = simular(...tipos).Evaporadores.Evaporadores;
    expect(evap["Injeção de Vapor VE (ton/h)"]).toBeGreaterThan(0);
  });
  it("o aviso chega às telas de mix e de safra", async () => {
    const mix = { ...FORMULARIO, seqEvaporador2: "V2" };
    expect(() => simularPontoMix(mix, 52)).toThrow("Pré 3000 não pode");
    const fixos = { ...SAFRA_FIXOS, seqEvap2: "V2" };
    await expect(
      gerarSafra(fixos, SAFRA_FAIXAS, 2e6, () => {}),
    ).rejects.toThrow("Pré 3000 não pode");
  });
});

describe("planejamento de safra", () => {
  const rodar = (semente, fixos = SAFRA_FIXOS, meta = 2e6) =>
    gerarSafra(fixos, SAFRA_FAIXAS, meta, () => {}, sorteioFixo(semente));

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
      brixMelFinal: fixo(FORMULARIO.brixMelF),
      purezMelFinal: fixo(FORMULARIO.purezMelF),
    };
    const meta = FORMULARIO.toneladaCana * 210;
    const { totais } = await gerarSafra(SAFRA_FIXOS, faixas, meta, () => {});
    const { brixCaldoPrimario, polCaldoPrimario, brixXarope } = FORMULARIO;
    const polXarope = polDoXarope(brixCaldoPrimario, polCaldoPrimario, brixXarope);
    expect(polXarope).toBeCloseTo(FORMULARIO.polXarope, 1);
    const dia = simularPontoMix({ ...FORMULARIO, polXarope }, 50);
    expect(totais.sacas / 210).toBeCloseTo(dia.sacas, 6);
    expect(totais.alcool / 210).toBeCloseTo(dia.alcool, 6);
    expect(totais.vaporVE / 210 / 24).toBeCloseTo(dia.vaporVE, 6);
  });
  it("campo digitado, que chega como texto, dá o mesmo resultado", async () => {
    const texto = Object.fromEntries(
      Object.entries(SAFRA_FIXOS).map(([campo, valor]) => [campo, `${valor}`]),
    );
    expect(await rodar(2026, texto, "2000000")).toEqual(await rodar(2026));
  });
  it.each(["brixXarope", "pressaoVapor", "temperaturaCaldo", "tempSupCal1"])(
    "%s vazio dá aviso",
    async (campo) => {
      const fixos = { ...SAFRA_FIXOS, [campo]: "" };
      await expect(rodar(2026, fixos)).rejects.toThrow("campo vazio");
    },
  );
  it("gera o mesmo vapor que a tela de vapor, com as mesmas caldeiras", async () => {
    const { caldeira1, caldeira2 } = CALDEIRAS;
    const fixo = (valor) => ({ min: valor, max: valor });
    const { totais } = await gerarSafra(
      SAFRA_FIXOS,
      {
        ...SAFRA_FAIXAS,
        fibraCana: fixo(FORMULARIO.fibraCana),
        brixCaldoPrimario: fixo(FORMULARIO.brixCaldoPrimario),
        disponibilidadeGeral: fixo(100),
        umidadeBagaco: fixo(caldeira1.umidade_pct),
        vazBagCal1: fixo(caldeira1.vazBagaco),
        vazBagCal2: fixo(caldeira2.vazBagaco),
      },
      2e6,
      () => {},
    );
    const brix_pct = Extracao.Extração["Brix do Bagaço (%)"];
    const esperado = [caldeira1, caldeira2]
      .map((c) => simularCaldeira({ ...c, brix_pct }).Caldeira.vazaoVapor_kg_s * 3.6)
      .reduce((a, b) => a + b);
    expect(totais.vaporGerado / 210 / 24).toBeCloseTo(esperado, 6);
  });
  // Hugot (p. 974): 2 a 2,7; Rein (p. 768): 1,9 a 2,4; TCC: 1,72
  it("cada kg de bagaço dá de 1,9 a 2,4 kg de vapor", async () => {
    const vazao = { min: 37.5, max: 37.5 };
    const faixas = { ...SAFRA_FAIXAS, vazBagCal1: vazao, vazBagCal2: vazao };
    const { totais } = await gerarSafra(SAFRA_FIXOS, faixas, 2e6, () => {}, sorteioFixo(1));
    const razao = totais.vaporGerado / (75 * (totais.toneladaCana / totais.tch));
    expect(razao).toBeGreaterThan(1.9);
    expect(razao).toBeLessThan(2.4);
  });
  it("vapor mais quente leva mais energia, e sai em menor quantidade", async () => {
    const frio = (await rodar(1)).totais;
    const quente = (await rodar(1, { ...SAFRA_FIXOS, tempSupCal2: 480 })).totais;
    expect(quente.vaporGerado).toBeLessThan(frio.vaporGerado);
    expect(quente.sacas).toBe(frio.sacas);
  });
  it.each([
    ["pressaoVaporCal1", 10],
    ["pressaoVaporCal2", 100],
    ["tempSupCal1", 200],
    ["tempSupCal2", 600],
    ["tempAguaAlim", 200],
    ["tempGasesCal1", 60],
    ["excessoArCal2", 300],
    ["cinzaBagaco", 40],
  ])("%s de %i, fora do que o cálculo aceita, dá aviso", async (campo, valor) => {
    await expect(rodar(1, { ...SAFRA_FIXOS, [campo]: valor })).rejects.toThrow("caldeiras");
  });
  it("meta vazia dá aviso", async () => {
    await expect(rodar(2026, SAFRA_FIXOS, "")).rejects.toThrow("campo vazio");
  });
  it("nenhum dia produz açúcar negativo: a pureza do xarope vem do caldo", async () => {
    // O pior caso das faixas: cana verde e mel com a maior pureza
    const { brixCaldoPrimario: brix, polCaldoPrimario: pol, purezMelFinal } = SAFRA_FAIXAS;
    for (const ponta of ["min", "max"]) {
      const pureza = polDoXarope(brix[ponta], pol[ponta], 65) / 0.65;
      expect(pureza).toBeGreaterThan(purezMelFinal.max);
    }
  });
  it("mel com pureza maior que a do xarope dá aviso", async () => {
    const faixas = { ...SAFRA_FAIXAS, purezMelFinal: { min: 85, max: 90 } };
    await expect(gerarSafra(SAFRA_FIXOS, faixas, 2e6, () => {}, sorteioFixo(1))).rejects.toThrow("pureza");
  });
  it("mói a meta anual, qualquer que seja o sorteio", async () => {
    expect((await rodar(1)).totais.toneladaCana).toBeCloseTo(2e6, 3);
  });
});
