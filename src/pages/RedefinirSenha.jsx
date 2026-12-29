import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/Button";
import Input from "../components/Input";
import Aviso from "../components/Aviso";
import TelaDeEntrada from "../components/TelaDeEntrada";
import { useEnvio } from "../hooks/useEnvio";
import { useAuth } from "../context/useAuth";
import { pedirLinkDeSenha } from "../services/conta";

const RedefinirSenha = () => {
  const { configurado } = useAuth();
  const [email, setEmail] = useState("");
  const { enviando, aviso, enviar } = useEnvio();

  const pedir = (e) => {
    e.preventDefault();
    enviar(async () => {
      await pedirLinkDeSenha(email);
      // A mesma frase com ou sem conta
      return "Se esse e-mail tiver conta, enviamos um link para criar uma senha nova. Abra-o neste navegador. Confira também o spam.";
    });
  };

  return (
    <TelaDeEntrada titulo="Esqueceu a senha?">
      <form onSubmit={pedir} className="mt-4 space-y-4">
        <Input
          label="E-mail da sua conta"
          type="email"
          name="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Aviso aviso={aviso} />
        <Button type="submit" disabled={enviando || !configurado}>
          {enviando ? "Enviando..." : "Enviar link"}
        </Button>
      </form>
      <p className="mt-4 text-center">
        <Link to="/" className="text-blue-600 hover:text-blue-800">
          Voltar para o login
        </Link>
      </p>
    </TelaDeEntrada>
  );
};

export default RedefinirSenha;
