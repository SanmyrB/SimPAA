import { useMemo, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import { calcularReceitas, simularOscilacao } from "../calculos/oscilacaoMix";
import Campo from "../components/Campo";
import Exportar from "../components/Exportar";
import FormularioDaUsina from "../components/FormularioDaUsina";
import {
  GraficoCombinado,
  GraficoDaReceita,
  GraficoDoMix,
} from "../components/GraficosDoMix";
import Limites from "../components/Limites";
import Medidas from "../components/Medidas";
import TabelaDoMix from "../components/TabelaDoMix";
import { abasDoMix, objetoDoMix } from "../usina/exportar";
import { useCelular } from "../hooks/useCelular";
import { conferir, GRUPOS_DO_MIX } from "../usina/formulario";
import { numero, reais } from "../utils/numero";

const PONTO = [
  ["Mix", "% para o açúcar", (p) => p.mix, 0],
  ["Açúcar", "sacas por dia", (p) => p.sacas, 0],
  ["Etanol", "m³ por dia", (p) => p.alcool, 1],
  ["Mel final", "t/h", (p) => p.melFinal, 1],
  ["Vapor VE", "t/h", (p) => p.vaporVE, 1],
];

const GRAFICOS = [
  { nome: "Produção de açúcar", unidade: "sacas/dia", campo: "sacas", cor: "#10b981" },
  { nome: "Produção de etanol", unidade: "m³/dia", campo: "alcool", cor: "#3b82f6" },
  { nome: "Mel final", unidade: "t/h", campo: "melFinal", cor: "#f59e0b" },
  { nome: "Injeção de vapor VE", unidade: "t/h", campo: "vaporVE", cor: "#ef4444" },
];

const PRECOS = [
  ["precoSaca", "Preço da saca de 50 kg", "R$"],
  ["precoEtanol", "Preço do etanol", "R$/m³"],
];

const Mix = () => {
  const { usina, mix, mudarMix } = useOutletContext();
  const { rascunho, dados, aberto, visto, precoSaca, precoEtanol } = mix;
  const resultados = useRef(null);
  const celular = useCelular();

  const pontos = useMemo(() => dados && simularOscilacao(dados), [dados]);
  const receitas = useMemo(
    () => pontos && calcularReceitas(pontos, parseFloat(precoSaca), parseFloat(precoEtanol)),
    [pontos, precoSaca, precoEtanol],
  );
  const melhor = receitas && receitas.indexOf(Math.max(...receitas));

  const ponto = pontos?.find((p) => p.mix === visto);
  const regua = (
    <input
      type="range"
      min="0"
      max="100"
      step="5"
      value={visto}
      aria-label="Mix para o açúcar"
      aria-valuetext={`${visto}%`}
      onChange={(e) => mudarMix({ visto: Number(e.target.value) })}
    />
  );

  const calcular = (novos) => {
    conferir(novos, GRUPOS_DO_MIX);
    const certos = simularOscilacao(novos).every((p) =>
      Object.values(p).every((v) => v >= 0 && v < Infinity),
    );
    if (!certos) {
      throw new Error("A conta não fecha com esses dados. Confira o caldo, o xarope e o mel final.");
    }
    mudarMix({ dados: novos, aberto: false });
    requestAnimationFrame(() => resultados.current?.scrollIntoView());
  };

  return (
    <div className="simulador">
      <header className="topo">
        <div>
          <h1>Oscilação de Mix</h1>
          <p>
            Varia o mix de 0% a 100%, de 5 em 5, e mostra o efeito em açúcar,
            etanol, mel final e vapor.
          </p>
        </div>
        {usina.dados && (
          <button
            type="button"
            className="acao clara"
            onClick={() => mudarMix({ rascunho: usina.dados, aberto: true })}
          >
            Usar os dados da Simulação da Usina
          </button>
        )}
      </header>

      <FormularioDaUsina
        dados={rascunho}
        grupos={GRUPOS_DO_MIX}
        botao="Simular de 0% a 100%"
        aberto={aberto}
        calculada={!!dados}
        aoMudar={(novo) => mudarMix({ rascunho: novo })}
        aoAbrir={(abrir) => mudarMix({ aberto: abrir })}
        aoCancelar={() => mudarMix({ rascunho: dados, aberto: false })}
        aoCalcular={calcular}
      />

      {pontos && (
        <section ref={resultados} className="resultados">
          <div className="cartoes do-mix">
            {/* No celular, a régua acompanha os gráficos e a tabela */}
            {celular && (
              <section className="regua presa">
                <h2 className="sr-only">Escolha um mix</h2>
                <p>
                  {PONTO.slice(0, 3).map(([nome, , valor, casas], i) => (
                    <span key={nome}>
                      {nome} <b>{numero(valor(ponto), casas)}{i === 0 && "%"}</b>
                    </span>
                  ))}
                </p>
                {regua}
              </section>
            )}
            <section className={celular ? "folha" : "folha regua"}>
              <h2>{celular ? `Com ${visto}% do caldo para o açúcar` : "Escolha um mix"}</h2>
              {!celular && regua}
              <Medidas itens={celular ? PONTO.slice(1) : PONTO} resultado={ponto} />
            </section>

            <div className="graficos soltos">
              {GRAFICOS.map((g) => (
                <GraficoDoMix key={g.campo} {...g} pontos={pontos} visto={visto} />
              ))}
            </div>
            <section className="folha">
              <GraficoCombinado pontos={pontos} />
            </section>

            <section className="folha">
              <h2>Receita por mix</h2>
              <p className="apoio">
                Informe os seus preços para ver o mix que rende mais. Não entram
                custos.
              </p>
              <div className="precos">
                {PRECOS.map(([campo, nome, unidade]) => (
                  <Campo
                    key={campo}
                    nome={nome}
                    unidade={unidade}
                    name={campo}
                    value={mix[campo]}
                    onChange={(e) => mudarMix({ [campo]: e.target.value })}
                  />
                ))}
              </div>
              {receitas && (
                <>
                  <p className="alerta" aria-live="polite">
                    Com esses preços, o mix de {pontos[melhor].mix}% para o açúcar
                    rende mais: {reais(receitas[melhor])} por dia.
                  </p>
                  <div className="graficos">
                    <GraficoDaReceita pontos={pontos} receitas={receitas} />
                  </div>
                </>
              )}
            </section>

            <TabelaDoMix pontos={pontos} visto={visto} />
          </div>

          <Limites tela="mix" />
          <Exportar
            nome="mix"
            texto="Vão os 21 pontos, os dados de entrada e, se você informou os preços, a receita de cada mix."
            criarAbas={() => abasDoMix(dados, pontos, receitas)}
            criarObjeto={() => objetoDoMix(dados, pontos, receitas)}
          />
        </section>
      )}
    </div>
  );
};

export default Mix;
