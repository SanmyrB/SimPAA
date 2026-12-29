// Mensagem embaixo de um formulário. aviso: { erro } ou { certo }
export default function Aviso({ aviso }) {
  if (!aviso) return null;
  return aviso.erro ? (
    <p role="alert" className="mt-3 text-sm text-red-600">
      {aviso.erro}
    </p>
  ) : (
    <p role="status" className="mt-3 text-sm font-medium text-green-700">
      {aviso.certo}
    </p>
  );
}
