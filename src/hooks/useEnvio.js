import { useState } from "react";
import { mensagemDoErro } from "../utils/erros";

// Envio de um formulário: trava o botão, e mostra o erro ou o texto que a
// ação devolver.
export function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const enviar = async (acao) => {
    setEnviando(true);
    setAviso(null);
    try {
      const certo = await acao();
      if (typeof certo === "string") setAviso({ certo });
      return true;
    } catch (erro) {
      console.error(erro);
      setAviso({ erro: mensagemDoErro(erro) });
      return false;
    } finally {
      setEnviando(false);
    }
  };
  return { enviando, aviso, enviar };
}
