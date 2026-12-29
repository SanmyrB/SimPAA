import { useState } from "react";
import { useEnvio } from "../hooks/useEnvio";
import { aceitarTermos, sair } from "../services/conta";
import Aviso from "./Aviso";
import Button from "./Button";
import CaixaDeAceite from "./CaixaDeAceite";
import TelaDeEntrada from "./TelaDeEntrada";

// Para quem já tinha conta, ou quando os textos mudam. Ao aceitar, a sessão
// muda e a tela sai sozinha.
export default function AceiteDosTermos() {
  const [aceito, setAceito] = useState(false);
  const { enviando, aviso, enviar } = useEnvio();

  const continuar = (e) => {
    e.preventDefault();
    enviar(async () => {
      await aceitarTermos();
    });
  };

  return (
    <TelaDeEntrada titulo="Termos de Uso e Privacidade">
      <form onSubmit={continuar} className="mt-4 space-y-4">
        <p>
          Estes textos explicam quais dados o SimPAA guarda, para quê, quem vê e
          como você corrige ou apaga os seus. Para continuar, leia e aceite.
        </p>
        <div>
          <CaixaDeAceite marcado={aceito} aoMudar={setAceito} />
        </div>
        <Aviso aviso={aviso} />
        <Button type="submit" disabled={!aceito || enviando}>
          {enviando ? "Um momento..." : "Continuar"}
        </Button>
        <button type="button" onClick={sair}>
          Sair
        </button>
      </form>
    </TelaDeEntrada>
  );
}
