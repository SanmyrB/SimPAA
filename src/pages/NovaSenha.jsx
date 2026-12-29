import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import CampoSenha from "../components/CampoSenha";
import Aviso from "../components/Aviso";
import TelaDeEntrada from "../components/TelaDeEntrada";
import VerificarCodigo from "../components/VerificarCodigo";
import { useAuth } from "../context/useAuth";
import { useEnvio } from "../hooks/useEnvio";
import { sair, salvarSenhaNova } from "../services/conta";
import { REGRA_DA_SENHA, senhaForte } from "../utils/senha";

// Só abre para quem chegou pelo link do e-mail
const NovaSenha = () => {
  const { carregando, recuperando, precisaCodigo, terminarRecuperacao } = useAuth();
  const navigate = useNavigate();
  const [senha, setSenha] = useState("");
  const { enviando, aviso, enviar } = useEnvio();

  if (carregando) return null;
  if (recuperando && precisaCodigo) return <VerificarCodigo />;

  const salvar = async (e) => {
    e.preventDefault();
    const salvou = await enviar(() => salvarSenhaNova(senha));
    if (!salvou) return;
    terminarRecuperacao();
    await sair();
    navigate("/", { replace: true });
  };

  return (
    <TelaDeEntrada titulo="Crie uma senha nova">
      {recuperando ? (
        <form onSubmit={salvar} className="mt-4 space-y-4">
          <CampoSenha
            label="Senha nova"
            name="senha"
            autoComplete="new-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
          <p className="text-sm text-gray-600">Use {REGRA_DA_SENHA}.</p>
          <Aviso aviso={aviso} />
          <Button type="submit" disabled={enviando || !senhaForte(senha)}>
            {enviando ? "Salvando..." : "Salvar e entrar de novo"}
          </Button>
          <button type="button" onClick={sair} className="w-full text-sm text-blue-600">
            Desistir
          </button>
        </form>
      ) : (
        <>
          <Aviso
            aviso={{
              erro: "Este link não abriu aqui. Ele pode ter vencido, já ter sido usado ou ter sido aberto em outro navegador.",
            }}
          />
          <p className="mt-4">
            <Link to="/redefinir-senha" className="text-blue-600 hover:text-blue-800">
              Pedir outro link
            </Link>
          </p>
        </>
      )}
    </TelaDeEntrada>
  );
};

export default NovaSenha;
