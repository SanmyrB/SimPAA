import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

// A estrada do canavial com a usina ao fundo. O desenho (assets/cena.html e
// public/img/cena) chega depois do formulário e só aparece completo.
export default function Cena() {
  const caixa = useRef(null);
  const [desenho, setDesenho] = useState("");
  const [pronta, setPronta] = useState(false);
  const [parada, setParada] = useState(false);
  const [longe, setLonge] = useState(false);

  useEffect(() => {
    let ativo = true;
    import("../assets/cena.html?raw").then(
      (m) => ativo && setDesenho(m.default),
      console.error,
    );
    // No celular, a animação para quando a paisagem sai da tela
    const olho = new IntersectionObserver(([e]) => setLonge(!e.isIntersecting));
    olho.observe(caixa.current);
    return () => {
      ativo = false;
      olho.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!desenho) return;
    let ativo = true;
    const camadas = [...caixa.current.querySelectorAll("img")];
    Promise.allSettled(camadas.map((i) => i.decode())).then(
      () => ativo && setPronta(true),
    );
    return () => {
      ativo = false;
    };
  }, [desenho]);

  const classes = ["cena", !pronta && "carregando", parada && "parada", longe && "longe"];
  return (
    <div ref={caixa} className={classes.filter(Boolean).join(" ")}>
      <div
        role="img"
        aria-label="Estrada no meio do canavial, com a usina e o sol ao fundo"
        className="absolute inset-0"
        dangerouslySetInnerHTML={{ __html: desenho }}
      />
      <button
        type="button"
        className="pausa"
        aria-label={parada ? "Continuar animação" : "Pausar animação"}
        title={parada ? "Continuar animação" : "Pausar animação"}
        onClick={() => setParada(!parada)}
      >
        {parada ? <Play size={16} /> : <Pause size={16} />}
      </button>
    </div>
  );
}
