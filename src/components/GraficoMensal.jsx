import { useMemo } from "react";
import { numero } from "../utils/numero";
import Grafico from "./Grafico";

/** Colunas por mês. series: [[nome, campo, cor], ...] */
export default function GraficoMensal({ titulo, unidade, casas = 0, series, mensal }) {
  const config = useMemo(() => {
    const font = { size: innerWidth < 760 ? 11 : 13 };
    return {
      type: "bar",
      data: {
        labels: mensal.map((m) => m.mes),
        datasets: series.map(([label, campo, cor]) => ({
          label,
          data: mensal.map((m) => m[campo]),
          backgroundColor: `${cor}cc`,
          borderColor: cor,
          borderWidth: 1,
          borderRadius: 3,
        })),
      },
      options: {
        plugins: {
          legend: { display: series.length > 1, labels: { font } },
          datalabels: { display: false },
          tooltip: {
            callbacks: {
              label: (c) => ` ${c.dataset.label}: ${numero(c.raw, casas)} ${unidade}`,
            },
          },
        },
        scales: {
          x: {
            ticks: {
              font,
              maxRotation: 0,
              // Abr, Mai... O nome inteiro fica na dica do gráfico
              callback: (_, i) => mensal[i].mes.slice(0, 3),
            },
            grid: { display: false },
          },
          y: { beginAtZero: true, ticks: { font }, title: { display: true, text: unidade, font } },
        },
      },
    };
  }, [mensal, series, unidade, casas]);
  return <Grafico titulo={titulo} config={config} />;
}
