import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useCelular } from "../hooks/useCelular";
import { DESENHOS, PECAS } from "../usina/desenhos";
import { PECAS_DA_USINA } from "../usina/equipamentos";
import { DEITADO, EM_PE } from "../usina/fluxograma";

/** A usina desenhada, com o número de cada equipamento. Tocar numa peça a escolhe. */
export default function Fluxograma({ resultado, escolhida, aoEscolher }) {
  const caixa = useRef(null);
  const celular = useCelular();
  const arranjo = celular ? EM_PE : DEITADO;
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
          className={celular ? "usina em-pe" : "usina"}
          viewBox={arranjo.viewBox}
          role="group"
          aria-label="Fluxo da usina"
        >
          <g dangerouslySetInnerHTML={{ __html: arranjo.chao + arranjo.canos }} />
          <g className="corre" dangerouslySetInnerHTML={{ __html: arranjo.canos }} />
          <g transform={arranjo.cana} dangerouslySetInnerHTML={{ __html: DESENHOS.cana }} />
          {arranjo.pecas.map(({ id, lugar, meio, nomeEm, valorEm, alvo }) => {
            const { nome, peca = id } = PECAS[id];
            const [x, y, width, height] = alvo;
            const valor = PECAS_DA_USINA[id].valor(resultado);
            return (
              <g
                key={id}
                className="peca"
                role="button"
                tabIndex={0}
                aria-label={`${nome}: ${valor}`}
                aria-pressed={id === escolhida}
                onClick={() => aoEscolher(id)}
                onKeyDown={(e) => teclar(e, id)}
              >
                <rect className="alvo" x={x} y={y} width={width} height={height} rx="8" />
                <g transform={lugar} dangerouslySetInnerHTML={{ __html: DESENHOS[peca] }} />
                <text className="nome" x={meio} y={nomeEm} textAnchor="middle">
                  {nome}
                </text>
                <text className="valor" x={meio} y={valorEm} textAnchor="middle">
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
