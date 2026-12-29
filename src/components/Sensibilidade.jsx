import { useMemo, useState } from "react";
import { ALVOS, calcularSensibilidade, maiores } from "../usina/sensibilidade";
import { numero } from "../utils/numero";
import Grafico from "./Grafico";

const porcento = (v, casas) => `${v > 0 ? "+" : ""}${numero(v, casas)}%`;

function configurar(lista, alvo, nomeDoAlvo) {
  const valores = lista.map((x) => x[alvo]);
  const lado = (menos, mais) => (c) => (valores[c.dataIndex] < 0 ? menos : mais);
  return {
    type: "bar",
    data: {
      labels: lista.map((x) => x.nome),
      datasets: [
        {
          data: valores,
          backgroundColor: valores.map((v) => (v < 0 ? "#1f3a56" : "#e8912d")),
          borderRadius: 3,
          maxBarThickness: 24,
        },
      ],
    },
    options: {
      indexAxis: "y",
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: (c) => ` ${porcento(c.parsed.x, 2)} em ${nomeDoAlvo}` },
        },
        datalabels: {
          formatter: (v) => porcento(v, 1),
          anchor: lado("start", "end"),
          align: lado("left", "right"),
          color: "#374151",
          font: { weight: "bold", size: 12 },
        },
      },
      scales: {
        x: {
          grace: innerWidth < 760 ? "75%" : "20%", // lugar para os rótulos
          title: { display: true, text: `Mudança em ${nomeDoAlvo[0].toLowerCase()}${nomeDoAlvo.slice(1)} (%)` },
        },
        y: { grid: { display: false }, ticks: { font: { size: innerWidth < 760 ? 11 : 13 } } },
      },
    },
  };
}

/** Quanto cada resultado muda quando uma entrada cai 5%. */
export default function Sensibilidade({ dados, resultado }) {
  const [alvo, setAlvo] = useState("sacas");
  const lista = useMemo(() => calcularSensibilidade(dados, resultado), [dados, resultado]);
  const config = useMemo(() => {
    const principais = maiores(lista, alvo);
    const [, nome] = ALVOS.find(([id]) => id === alvo);
    return principais.length ? configurar(principais, alvo, nome) : null;
  }, [lista, alvo]);

  return (
    <section className="folha">
      <div className="topo">
        <div>
          <h2>O que mais mexe no resultado</h2>
          <p>
            Cada barra mostra o que acontece quando só aquela entrada cai 5%. O
            Brix e a Pol mudam separados, então a pureza muda junto.
          </p>
        </div>
        <div className="alternar" role="group" aria-label="Resultado">
          {ALVOS.map(([id, nome]) => (
            <button key={id} type="button" aria-pressed={id === alvo} onClick={() => setAlvo(id)}>
              {nome}
            </button>
          ))}
        </div>
      </div>
      {config ? (
        <Grafico alto config={config} descricao="Efeito de cada entrada no resultado" />
      ) : (
        <p className="apoio">Este resultado é zero nesta simulação.</p>
      )}
    </section>
  );
}
