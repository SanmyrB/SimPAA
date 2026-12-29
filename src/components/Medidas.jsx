import { numero } from "../utils/numero";

/** Quanto o valor mudou em relação ao do cenário A. */
function Mudanca({ valor, antes, casas }) {
  if (!Number.isFinite(valor) || !Number.isFinite(antes)) return null;
  let mudou = "igual";
  if (valor !== antes) {
    const pct = ((valor - antes) / Math.abs(antes)) * 100;
    // De zero para algum valor não há porcentagem
    if (!Number.isFinite(pct)) mudou = "";
    else if (Math.abs(pct) >= 0.05) mudou = `${pct > 0 ? "+" : ""}${numero(pct, 1)}%`;
  }
  return (
    <small>
      A: {numero(antes, casas)} <b>{mudou}</b>
    </small>
  );
}

/**
 * Números de um resultado. itens: [nome, unidade, valor, casas].
 * Com `anterior` (o cenário A), mostra também o valor dele e a diferença.
 */
export default function Medidas({ itens, resultado, anterior, className = "" }) {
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
            {anterior && (
              <Mudanca valor={valor(resultado)} antes={valor(anterior)} casas={casas} />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
