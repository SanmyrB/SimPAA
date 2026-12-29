import { useState } from "react";
import Button from "./Button";
import CampoCodigo from "./CampoCodigo";
import Aviso from "./Aviso";
import TelaDeEntrada from "./TelaDeEntrada";
import { useEnvio } from "../hooks/useEnvio";
import { sair } from "../services/conta";
import { verificarCodigo } from "../services/doisFatores";

// Segunda etapa do login. Aparece no lugar de qualquer página até a pessoa
// digitar o código; ao acertar, a sessão muda e a tela sai sozinha.
export default function VerificarCodigo() {
  const [codigo, setCodigo] = useState("");
  const { enviando, aviso, enviar } = useEnvio();

  const confirmar = async (e) => {
    e.preventDefault();
    if (!(await enviar(() => verificarCodigo(codigo)))) setCodigo("");
  };

  return (
    <TelaDeEntrada titulo="Verificação em duas etapas">
      <form onSubmit={confirmar} className="mt-4 space-y-4">
        <CampoCodigo autoFocus value={codigo} onChange={(e) => setCodigo(e.target.value)} />
        <Aviso aviso={aviso} />
        <Button type="submit" disabled={enviando}>
          {enviando ? "Conferindo..." : "Confirmar"}
        </Button>
        <button type="button" onClick={sair} className="w-full text-sm text-blue-600">
          Sair
        </button>
        <p className="text-sm text-gray-600">
          Perdeu o celular? Peça ao administrador para desligar a verificação
          da sua conta.
        </p>
      </form>
    </TelaDeEntrada>
  );
}
