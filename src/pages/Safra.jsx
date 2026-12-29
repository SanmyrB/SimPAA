import { useRef } from "react";
import { useOutletContext } from "react-router-dom";
import { gerarSafras, MIX_ACUCAR, SAFRAS } from "../calculos/safra";
import Exportar from "../components/Exportar";
import FormularioDaSafra from "../components/FormularioDaSafra";
import GraficoMensal from "../components/GraficoMensal";
import Limites from "../components/Limites";
import Medidas from "../components/Medidas";
import TabelaDaSafra from "../components/TabelaDaSafra";
import { abasDaSafra, objetoDaSafra } from "../usina/exportar";
import { conferirSafra, FAIXAS } from "../usina/safra";
import { numero } from "../utils/numero";

const RESUMO = [
  ["Cana moída", "toneladas", (r) => r.totais.toneladaCana, 0],
  ["Moagem média", "t/h", (r) => r.totais.tch, 1],
  ["Açúcar", "sacas de 50 kg", (r) => r.totais.sacas, 0],
  ["Etanol", "m³", (r) => r.totais.alcool, 0],
  ["Vapor gerado", "toneladas", (r) => r.totais.vaporGerado, 0],
];

const GRAFICOS = [
  {
    titulo: "Produção de açúcar por mês",
    unidade: "sacas",
    series: [["Açúcar", "sacas", "#10b981"]],
  },
  {
    titulo: "Produção de etanol por mês",
    unidade: "m³",
    series: [["Etanol", "alcool", "#3b82f6"]],
  },
  {
    titulo: "Balanço de vapor por mês",
    unidade: "t",
    series: [
      ["Vapor gerado (caldeiras)", "vaporGerado", "#f97316"],
      ["Vapor VE consumido", "vaporVE", "#ef4444"],
    ],
  },
  {
    titulo: "Disponibilidade geral média por mês",
    unidade: "%",
    casas: 1,
    series: [["Disponibilidade", "disponMediaPct", "#8b5cf6"]],
  },
];

const AMPLITUDE = [
  ["Açúcar", "sacas", "sacas"],
  ["Etanol", "alcool", "m³"],
  ["Vapor VE", "vaporVE", "t"],
];

/** Onde a safra mostrada fica entre a menor e a maior das 13. */
const Amplitude = ({ nome, campo, unidade, resultado }) => {
  const valores = resultado.todas.map((t) => t[campo]);
  const [menor, maior] = [Math.min(...valores), Math.max(...valores)];
  const lugar =
    menor === maior ? 50 : ((resultado.totais[campo] - menor) / (maior - menor)) * 100;
  return (
    <li>
      <strong>{nome}</strong>
      <span>{numero(menor, 0)}</span>
      <i aria-hidden="true">
        <b style={{ left: `${lugar}%` }} />
      </i>
      <span>
        {numero(maior, 0)} {unidade}
      </span>
    </li>
  );
};

const Safra = () => {
  const { safra, mudarSafra } = useOutletContext();
  const { rascunho, dados, resultado, aberto, andamento, erro } = safra;
  const resultados = useRef(null);
  const simulando = andamento !== null;

  /** Simula e guarda o resultado. Devolve o erro, se houver. */
  const gerar = async (novos) => {
    mudarSafra({ erro: null, andamento: 0 });
    try {
      conferirSafra(novos);
      const feito = await gerarSafras(novos, (pct) => mudarSafra({ andamento: pct }));
      mudarSafra({ rascunho: novos, dados: novos, resultado: feito, aberto: false });
      return null;
    } catch (falha) {
      mudarSafra({ erro: falha });
      return falha;
    } finally {
      mudarSafra({ andamento: null });
    }
  };

  const gerarDoFormulario = async (novos) => {
    const falha = await gerar(novos);
    if (!falha) requestAnimationFrame(() => resultados.current?.scrollIntoView());
    return falha;
  };

  return (
    <div className="simulador">
      <header className="topo">
        <div>
          <h1>Planejamento de Safra</h1>
          <p>
            Simula 210 dias, de abril a outubro, com {FAIXAS.length} parâmetros
            sorteados dentro das faixas. Mix fixo: {MIX_ACUCAR}% açúcar e{" "}
            {100 - MIX_ACUCAR}% etanol.
          </p>
        </div>
      </header>

      <FormularioDaSafra
        dados={rascunho}
        erro={erro}
        aberto={aberto}
        calculada={!!dados}
        simulando={simulando}
        aoMudar={(novo) => mudarSafra({ rascunho: novo })}
        aoAbrir={(abrir) => mudarSafra({ aberto: abrir })}
        aoCancelar={() => mudarSafra({ rascunho: dados, aberto: false, erro: null })}
        aoGerar={gerarDoFormulario}
      />
      {erro && !aberto && (
        <p className="erro mt-4" role="alert">
          {erro.message}
        </p>
      )}

      {simulando && (
        <div className="progresso">
          Simulando {SAFRAS} safras: {Math.round(andamento)}%
          <div
            role="progressbar"
            aria-label="Andamento da simulação"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow={Math.round(andamento)}
          >
            <i style={{ transform: `scaleX(${andamento / 100})` }} />
          </div>
        </div>
      )}

      {resultado && (
        <section
          ref={resultados}
          className={`resultados ${simulando ? "refazendo" : ""}`}
          aria-busy={simulando}
        >
          <header className="topo">
            <h2>Safra do sorteio {dados.sorteio}</h2>
            <button
              type="button"
              className="acao clara"
              disabled={simulando}
              onClick={() => gerar({ ...dados, sorteio: Number(dados.sorteio) + 1 })}
            >
              Sortear outra safra
            </button>
          </header>

          <div className="cartoes">
            <section className="folha">
              <Medidas itens={RESUMO} resultado={resultado} />
            </section>

            <section className="folha">
              <h2>Quanto o sorteio muda o total</h2>
              <p className="apoio">
                Menor e maior total em {SAFRAS} safras com as mesmas faixas. O
                ponto é a safra desta tela.
              </p>
              <ul className="amplitude">
                {AMPLITUDE.map(([nome, campo, unidade]) => (
                  <Amplitude key={campo} {...{ nome, campo, unidade, resultado }} />
                ))}
              </ul>
            </section>

            <div className="graficos soltos">
              {GRAFICOS.map((g) => (
                <GraficoMensal key={g.titulo} {...g} mensal={resultado.mensal} />
              ))}
            </div>

            <TabelaDaSafra {...resultado} />
          </div>

          <Limites tela="safra" />
          <Exportar
            nome="safra"
            texto={`Vão os sete meses, os totais das ${SAFRAS} safras, as faixas e os parâmetros fixos.`}
            criarAbas={() => abasDaSafra(dados, resultado)}
            criarObjeto={() => objetoDaSafra(dados, resultado)}
          />
        </section>
      )}
    </div>
  );
};

export default Safra;
