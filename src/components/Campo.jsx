/** Campo de número, com a unidade à direita. */
export default function Campo({ nome, unidade, ...props }) {
  return (
    <label className="campo">
      <span>{nome}</span>
      <span className="caixa">
        <input type="number" inputMode="decimal" step="any" min="0" {...props} />
        <i>{unidade}</i>
      </span>
    </label>
  );
}
