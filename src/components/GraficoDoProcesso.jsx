import { useMemo } from "react";
import { numero } from "../utils/numero";
import Grafico from "./Grafico";

function configurar({ tipo, un, cor, cores, casas = 1 }, valores, rotulos) {
  const ehLinha = tipo === "line";
  const solida = `rgb(${cor})`;
  const letra = innerWidth < 760 ? 11 : 13.5;
  return {
    type: tipo,
    data: {
      labels: rotulos,
      datasets: [
        {
          data: valores,
          borderColor: cores ?? solida,
          backgroundColor: cores ?? (ehLinha ? `rgba(${cor},.12)` : solida),
          fill: ehLinha,
          tension: 0.1,
          borderWidth: 3,
          borderRadius: ehLinha ? 0 : 3,
          pointBackgroundColor: solida,
          pointBorderColor: "#fff",
          pointBorderWidth: 2,
          pointRadius: 6,
          maxBarThickness: 84,
        },
      ],
    },
    options: {
      layout: { padding: { right: 14 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: (c) => ` ${numero(c.parsed.y, Math.max(casas, 2))} ${un}` },
        },
        datalabels: {
          color: "#374151",
          backgroundColor: "rgba(255,255,255,.85)",
          borderRadius: 4,
          padding: 3,
          font: { weight: "bold", size: letra },
          formatter: (v) => numero(v, casas),
          align: "top",
          anchor: "end",
        },
      },
      scales: {
        y: {
          beginAtZero: !ehLinha,
          // Folga no topo para o rótulo do maior valor
          suggestedMax: Math.max(...valores) * (ehLinha ? 1.12 : 1.2) || 1,
          ticks: { maxTicksLimit: 7, font: { size: letra - 1 } },
          title: { display: true, text: un, font: { size: letra } },
        },
        x: {
          offset: true,
          ticks: { font: { size: letra } },
          grid: { display: ehLinha, offset: false },
        },
      },
    },
  };
}

/** Linha ou barras ao longo do processo (veja usina/equipamentos.js). */
export default function GraficoDoProcesso({ grafico, resultado }) {
  const config = useMemo(() => {
    const valores = grafico.f(resultado)?.map(Number);
    return valores?.length
      ? configurar(grafico, valores, grafico.rot(resultado))
      : null;
  }, [grafico, resultado]);
  return <Grafico titulo={grafico.titulo} config={config} />;
}
