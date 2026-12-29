// Conteúdo de uma tela antes do login, dentro da MolduraDeEntrada
export default function TelaDeEntrada({ titulo, children }) {
  return (
    <div className="tela-de-entrada">
      <h1>{titulo}</h1>
      {children}
    </div>
  );
}
