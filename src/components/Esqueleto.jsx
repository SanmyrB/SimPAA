/** Lugar guardado da tela enquanto o código dela chega. */
export default function Esqueleto() {
  return (
    <div className="esqueleto">
      <p className="sr-only" role="status">
        Carregando
      </p>
      <span className="osso h-9 w-72 max-w-[70%]" />
      <span className="osso h-4 w-[480px] max-w-[90%]" />
      <span className="osso h-[540px]" />
    </div>
  );
}
