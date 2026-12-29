/** Os links abrem em outra aba, para não perder o que já foi preenchido. */
export default function CaixaDeAceite({ marcado, aoMudar }) {
  const link = (para, texto) => (
    <a href={para} target="_blank" rel="noopener noreferrer">
      {texto}
    </a>
  );
  return (
    <label className="aceite">
      <input
        type="checkbox"
        name="aceite"
        checked={marcado}
        onChange={(e) => aoMudar(e.target.checked)}
      />
      <span>
        Li e aceito os {link("/termos", "Termos de Uso")} e a{" "}
        {link("/privacidade", "Política de Privacidade")}.
      </span>
    </label>
  );
}
