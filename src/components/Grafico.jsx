import { useEffect, useRef, useState } from "react";
import { Chart, registerables } from "chart.js";
import ChartDataLabels from "chartjs-plugin-datalabels";

Chart.register(...registerables);
// A mesma letra e o mesmo cinza da tela
Chart.defaults.font.family = "system-ui, 'Segoe UI', sans-serif";
Chart.defaults.color = "#4b5563";
Chart.defaults.borderColor = "#e5e7eb";

const menosMovimento = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Gráfico do Chart.js, com os valores escritos. Só é montado perto de aparecer
 * na tela, e só a primeira aparição é animada. `config` precisa vir de useMemo.
 */
export default function Grafico({ titulo, descricao = titulo, config, alto = false }) {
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
    if (!perto || !config) return;
    const animar = !visto.current && !menosMovimento();
    const chart = new Chart(canvas.current, {
      ...config,
      plugins: [ChartDataLabels],
      options: {
        maintainAspectRatio: false,
        animation: animar ? { duration: 350, easing: "easeOutCubic" } : false,
        ...config.options,
      },
    });
    visto.current = true;
    return () => chart.destroy();
  }, [perto, config]);

  return (
    <figure className="grafico">
      {titulo && <figcaption>{titulo}</figcaption>}
      <div className={`tela ${alto ? "alta" : ""} ${perto ? "" : "espera"}`}>
        <canvas ref={canvas} role="img" aria-label={descricao} />
      </div>
    </figure>
  );
}
