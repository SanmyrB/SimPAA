import { useMemo } from "react";
import { numero, reais } from "../utils/numero";
import Grafico from "./Grafico";

const letra = () => (innerWidth < 760 ? 11 : 13);
const titulo = (text, extra) => ({ display: true, text, font: { size: letra() }, ...extra });
const eixoDoMix = () => ({
  ticks: { maxTicksLimit: 11, maxRotation: 0, font: { size: letra() } },
  title: titulo("Mix para o açúcar (%)"),
});
const nomes = (pontos) => pontos.map((p) => `${p.mix}%`);

const serie = (cor, dados, extra) => ({
  data: dados,
  borderColor: cor,
  backgroundColor: `${cor}1a`,
  borderWidth: 3,
  fill: true,
  tension: 0.35,
  ...extra,
});

/** Um resultado ao longo do mix, com o ponto escolhido em destaque. */
export function GraficoDoMix({ nome, unidade, campo, cor, pontos, visto }) {
  const config = useMemo(
    () => ({
      type: "line",
      data: {
        labels: nomes(pontos),
        datasets: [
          serie(cor, pontos.map((p) => p[campo]), {
            pointRadius: pontos.map((p) => (p.mix === visto ? 8 : 4)),
            pointBackgroundColor: pontos.map((p) => (p.mix === visto ? cor : "#fff")),
          }),
        ],
      },
      options: {
        plugins: {
          legend: { display: false },
          datalabels: { display: false },
          tooltip: { callbacks: { label: (c) => ` ${numero(c.raw)} ${unidade}` } },
        },
        scales: {
          x: eixoDoMix(),
          y: { beginAtZero: true, ticks: { font: { size: letra() } }, title: titulo(unidade) },
        },
      },
    }),
    [pontos, visto, campo, cor, unidade],
  );
  return <Grafico titulo={nome} config={config} />;
}

/** Açúcar e etanol juntos, cada um com o seu eixo. */
export function GraficoCombinado({ pontos }) {
  const config = useMemo(() => {
    const eixo = (position, text, color) => ({
      position,
      beginAtZero: true,
      title: titulo(text, { color }),
      ticks: { color, font: { size: letra() } },
      grid: { drawOnChartArea: position === "left" },
    });
    const linha = (label, campo, cor, yAxisID) =>
      serie(cor, pontos.map((p) => p[campo]), { label, yAxisID, pointRadius: 4 });
    return {
      type: "line",
      data: {
        labels: nomes(pontos),
        datasets: [
          linha("Açúcar (sacas/dia)", "sacas", "#10b981", "acucar"),
          linha("Etanol (m³/dia)", "alcool", "#3b82f6", "etanol"),
        ],
      },
      options: {
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { labels: { font: { size: letra() } } },
          datalabels: { display: false },
          tooltip: {
            callbacks: { label: (c) => ` ${c.dataset.label}: ${numero(c.raw, c.datasetIndex)}` },
          },
        },
        scales: {
          x: eixoDoMix(),
          acucar: eixo("left", "Açúcar (sacas/dia)", "#047857"),
          etanol: eixo("right", "Etanol (m³/dia)", "#1d4ed8"),
        },
      },
    };
  }, [pontos]);
  return <Grafico alto titulo="Produção de açúcar e etanol por mix" config={config} />;
}

/** Receita em cada mix, com a maior em destaque. */
export function GraficoDaReceita({ pontos, receitas }) {
  const config = useMemo(() => {
    const maior = Math.max(...receitas);
    return {
      type: "bar",
      data: {
        labels: nomes(pontos),
        datasets: [
          {
            data: receitas,
            backgroundColor: receitas.map((v) => (v === maior ? "#e8912d" : "#8ea1b4")),
            borderRadius: 3,
          },
        ],
      },
      options: {
        plugins: {
          legend: { display: false },
          datalabels: { display: false },
          tooltip: { callbacks: { label: (c) => ` ${reais(c.raw)}` } },
        },
        scales: {
          x: eixoDoMix(),
          y: { beginAtZero: true, ticks: { font: { size: letra() } }, title: titulo("R$ por dia") },
        },
      },
    };
  }, [pontos, receitas]);
  return <Grafico descricao="Receita por mix" config={config} />;
}
