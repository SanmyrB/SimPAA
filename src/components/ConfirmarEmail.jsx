import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "./Button";
import CampoCodigo from "./CampoCodigo";
import Aviso from "./Aviso";
import { useEnvio } from "../hooks/useEnvio";
import { confirmarConta, pedirOutroCodigo } from "../services/conta";

// Último passo do cadastro: o código que chegou por e-mail. É um código, e não
// um link, para ninguém confirmar com um clique a conta que outra pessoa abriu
// com o e-mail dela. conta: { email, senha, dados }.
export default function ConfirmarEmail({ conta, professor }) {
  const navigate = useNavigate();
  const [codigo, setCodigo] = useState("");
  const { enviando, aviso, enviar } = useEnvio();

  const confirmar = (e) => {
    e.preventDefault();
    enviar(async () => {
      if ((await confirmarConta(conta, codigo)) === "entrou")
        return navigate("/home", { replace: true });
      setCodigo("");
      return "Alguém já tinha começado um cadastro com este e-mail e outra senha. Apagamos aquele e refizemos com os seus dados. Digite o código novo que acabou de chegar.";
    });
  };

  const pedirOutro = () =>
    enviar(async () => {
      await pedirOutroCodigo(conta.email);
      return "Se este e-mail espera confirmação, outro código está a caminho. Dá para pedir um por minuto.";
    });

  return (
    <form onSubmit={confirmar} className="mt-4 space-y-4">
      <p>
        Enviamos um código para <b className="break-words">{conta.email}</b>.
        Confira também o spam.
      </p>
      <CampoCodigo
        label="Código do e-mail"
        maxLength={12}
        autoFocus
        value={codigo}
        onChange={(e) => setCodigo(e.target.value)}
      />
      <Aviso aviso={aviso} />
      <Button type="submit" disabled={enviando}>
        {enviando ? "Um momento..." : "Confirmar e entrar"}
      </Button>
      <button type="button" onClick={pedirOutro} disabled={enviando}>
        Enviar outro código
      </button>
      <p className="text-sm text-gray-600">
        {professor &&
          "Depois disso, o administrador confere o seu pedido. Quando ele aprovar, o link da sua turma aparece em Minha Turma. "}
        Não chegou nada? Talvez este e-mail já tenha conta: tente entrar ou crie
        uma senha nova.
      </p>
    </form>
  );
}
