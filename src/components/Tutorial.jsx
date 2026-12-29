import { useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";

const FOLGA = 8; // entre a parte da tela e a moldura
const MARGEM = 16; // entre o cartão e a moldura ou a borda da tela

// Um seletor pode ter uma cópia escondida, como as ajudas no celular
const achar = (seletor) =>
  [...document.querySelectorAll(seletor)].find((parte) => parte.getClientRects().length);

/** Lugar da moldura e do cartão para a parte escolhida, sem sair da tela. */
function posicionar(parte, cartao) {
  const r = parte.getBoundingClientRect();
  const topo = Math.max(r.top - FOLGA, 4);
  const esquerda = Math.max(r.left - FOLGA, 4);
  let base = Math.min(r.bottom + FOLGA, innerHeight - 4);
  const direita = Math.min(r.right + FOLGA, document.documentElement.clientWidth - 4);
  const { offsetWidth: largura, offsetHeight: altura } = cartao;

  let y;
  if (base + MARGEM + altura < innerHeight) y = base + MARGEM;
  else if (topo - MARGEM - altura > 0) y = topo - MARGEM - altura;
  else {
    // Sem espaço livre, o cartão fica embaixo e a moldura termina antes dele
    y = innerHeight - altura - MARGEM;
    base = Math.min(base, y - MARGEM);
  }
  const x = Math.min(Math.max(esquerda, MARGEM), innerWidth - largura - MARGEM);
  return {
    moldura: {
      top: topo,
      left: esquerda,
      width: Math.max(direita - esquerda, 0),
      height: Math.max(base - topo, 0),
    },
    cartao: { top: Math.max(y, MARGEM), left: x },
  };
}

/** Visita guiada: destaca uma parte da tela por vez. passos: [seletor, título, texto]. */
export default function Tutorial({ passos, aoFechar }) {
  const janela = useRef(null);
  const cartao = useRef(null);
  const seguir = useRef(null);
  const [visiveis] = useState(() => passos.filter(([s]) => achar(s)));
  const [n, setN] = useState(0);
  const [lugar, setLugar] = useState(null);
  const [seletor, titulo, texto] = visiveis[n] ?? [];
  const ultimo = n === visiveis.length - 1;

  // Abre antes de medir: fechado, o cartão não tem altura
  useLayoutEffect(() => {
    janela.current?.showModal();
    seguir.current?.focus({ focusVisible: false });
  }, []);

  // close() devolve o foco a quem abriu; o Esc chega pelo onClose
  const fechar = () => {
    janela.current.close();
    aoFechar();
  };

  useLayoutEffect(() => {
    const parte = seletor && achar(seletor);
    if (!parte) return;
    const medir = () => setLugar(posicionar(parte, cartao.current));
    const alta = parte.offsetHeight + cartao.current.offsetHeight + 4 * MARGEM > innerHeight;
    parte.scrollIntoView({ block: alta ? "start" : "center", behavior: "instant" });
    if (alta) scrollBy({ top: -24, behavior: "instant" });
    medir();
    addEventListener("resize", medir);
    addEventListener("scroll", medir, true);
    return () => {
      removeEventListener("resize", medir);
      removeEventListener("scroll", medir, true);
    };
  }, [seletor]);

  if (!visiveis.length) return null;
  return (
    <dialog ref={janela} className="tutorial" aria-labelledby="passo" onClose={aoFechar}>
      <div className="moldura" style={lugar?.moldura} />
      <div ref={cartao} className="cartao" style={lugar?.cartao}>
        <button
          type="button"
          className="fechar"
          aria-label="Fechar o tutorial"
          onClick={fechar}
        >
          <X size={18} aria-hidden="true" />
        </button>
        <div key={n} className="passo" aria-live="polite">
          <h2 id="passo">{titulo}</h2>
          <p>{texto}</p>
        </div>
        <footer>
          <span>
            {n + 1} de {visiveis.length}
          </span>
          {n > 0 && (
            <button type="button" className="acao clara" onClick={() => setN(n - 1)}>
              Voltar
            </button>
          )}
          <button
            type="button"
            className="acao"
            ref={seguir}
            onClick={() => (ultimo ? fechar() : setN(n + 1))}
          >
            {ultimo ? "Concluir" : "Próximo"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
