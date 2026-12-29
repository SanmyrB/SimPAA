import { numero } from "../utils/numero";

/** Números de um resultado. itens: [nome, unidade, valor, casas] */
export default function Medidas({ itens, resultado, className = "" }) {
  return (
    <dl className={`medidas ${className}`}>
      {itens.map(([nome, unidade, valor, casas], i) => (
        <div key={i} className="medida">
          <dt>{nome}</dt>
          <dd>
            <strong>{numero(valor(resultado), casas)}</strong>{" "}
            <span>
              {typeof unidade === "function" ? unidade(resultado) : unidade}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
