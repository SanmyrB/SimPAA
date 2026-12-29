import { useEffect, useRef, useState } from "react";
import { Chart, registerables } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";
import { numero } from "../utils/numero";

Chart.register(...registerables);

const menosMovimento = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

function configurar({ tipo, un, cor, cores, casas = 1 }, valores, rotulos, animar) {
  const ehLinha = tipo === "line";
  const solida = `rgb(${cor})`;
  const letra = innerWidth < 760 ? 11 : 13.5;
  return {
    type: tipo,
    plugins: [ChartDataLabels],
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
      maintainAspectRatio: false,
      animation: animar ? { duration: 350, easing: "easeOutCubic" } : false,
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

/**
 * Linha ou barras ao longo do processo (veja usina/equipamentos.js). Só é
 * montado perto de aparecer na tela, e só a primeira aparição é animada.
 */
export default function GraficoDoProcesso({ grafico, resultado }) {
  const canvas = useRef(null);
  const visto = useRef(false);
  const [perto, setPerto] = useState(false);

  useEffect(() => {
    const olho = new IntersectionObserver(
      ([e]) => e.isIntersecting && setPerto(true),
      { rootMargin: "200px" },
    );
    olho.observe(canvas.current);
    return () => olho.disconnect();
  }, []);

  useEffect(() => {
    const valores = grafico.f(resultado)?.map(Number);
    if (!perto || !valores?.length) return;
    const chart = new Chart(
      canvas.current,
      configurar(
        grafico,
        valores,
        grafico.rot(resultado),
        !visto.current && !menosMovimento(),
      ),
    );
    visto.current = true;
    return () => chart.destroy();
  }, [perto, grafico, resultado]);

  return (
    <figure className="grafico">
      <figcaption>{grafico.titulo}</figcaption>
      <div className={perto ? "tela" : "tela espera"}>
        <canvas ref={canvas} role="img" aria-label={grafico.titulo} />
      </div>
    </figure>
  );
}
