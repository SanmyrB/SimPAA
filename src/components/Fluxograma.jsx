import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { CANOS, CHAO, DESENHOS, PECAS } from "../usina/desenhos";
import { PECAS_DA_USINA } from "../usina/equipamentos";

/** A usina desenhada, com o número de cada equipamento. Clicar numa peça a escolhe. */
export default function Fluxograma({ resultado, escolhida, aoEscolher }) {
  const caixa = useRef(null);
  const [parado, setParado] = useState(false);
  const [longe, setLonge] = useState(false);

  // A animação para quando o desenho sai da tela
  useEffect(() => {
    const olho = new IntersectionObserver(([e]) => setLonge(!e.isIntersecting));
    olho.observe(caixa.current);
    return () => olho.disconnect();
  }, []);

  const teclar = (e, id) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    aoEscolher(id);
  };

  return (
    <div ref={caixa} className={parado || longe ? "parado" : undefined}>
      <div className="rola">
        <svg
          className="usina"
          viewBox="0 66 1340 600"
          role="group"
          aria-label="Fluxo da usina"
        >
          <g dangerouslySetInnerHTML={{ __html: CHAO + CANOS }} />
          <g className="corre" dangerouslySetInnerHTML={{ __html: CANOS }} />
          <g
            transform="translate(14 250)"
            dangerouslySetInnerHTML={{ __html: DESENHOS.cana }}
          />
          {Object.entries(PECAS).map(([id, p]) => {
            const [x, y, largura, altura] = p.caixa;
            const meio = x + largura / 2;
            const valor = PECAS_DA_USINA[id].valor(resultado);
            return (
              <g
                key={id}
                className="peca"
                role="button"
                tabIndex={0}
                aria-label={`${p.nome}: ${valor}`}
                aria-pressed={id === escolhida}
                onClick={() => aoEscolher(id)}
                onKeyDown={(e) => teclar(e, id)}
              >
                <rect className="alvo" x={x} y={y} width={largura} height={altura + 44} rx="8" />
                <g
                  transform={`translate(${p.x} ${p.y})`}
                  dangerouslySetInnerHTML={{ __html: DESENHOS[p.peca ?? id] }}
                />
                <text className="nome" x={meio} y={p.y + 23} textAnchor="middle">
                  {p.nome}
                </text>
                <text className="valor" x={meio} y={p.y + 43} textAnchor="middle">
                  {valor}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <ul className="fluxos">
        <li className="c-caldo">Caldo, mel, açúcar e etanol</li>
        <li className="c-vapor">Vapor</li>
        <li className="c-bagaco">Bagaço</li>
        <li className="c-agua">Vinhaça</li>
        <li className="pausar">
          <button
            type="button"
            aria-label={parado ? "Continuar animação" : "Pausar animação"}
            title={parado ? "Continuar animação" : "Pausar animação"}
            onClick={() => setParado(!parado)}
          >
            {parado ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </li>
      </ul>
    </div>
  );
}
