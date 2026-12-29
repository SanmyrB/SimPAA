import { useState } from "react";
import { EMAIL_DE_CONTATO } from "../utils/legal";
import RelatarProblema from "./RelatarProblema";
import "../legal.css";

/** Aviso no lugar de uma tela que quebrou (LimiteDeErro.jsx). */
export default function TelaDeErro({ numero }) {
  const [relatando, setRelatando] = useState(false);
  return (
    <section className="tela-de-erro" role="alert">
      <h1>Esta tela não abriu</h1>
      <p>
        Recarregar a página costuma resolver, mas apaga os dados que não foram
        exportados.
      </p>
      {numero && <p>O erro foi registrado com o número {numero}.</p>}
      <div className="envios">
        <button type="button" onClick={() => location.reload()}>
          Recarregar a página
        </button>
        {EMAIL_DE_CONTATO && (
          <button type="button" onClick={() => setRelatando(true)}>
            Contar o que aconteceu
          </button>
        )}
      </div>
      {relatando && <RelatarProblema aoFechar={() => setRelatando(false)} />}
    </section>
  );
}
