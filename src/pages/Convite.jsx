import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Button from "../components/Button";
import Aviso from "../components/Aviso";
import CadastroDeConta from "../components/CadastroDeConta";
import TelaDeEntrada from "../components/TelaDeEntrada";
import VerificarCodigo from "../components/VerificarCodigo";
import { useAuth } from "../context/useAuth";
import { useEnvio } from "../hooks/useEnvio";
import { entrarNaTurma, verConvite } from "../services/turmas";
import { codigoDoLink } from "../utils/convite";
import { mensagemDoErro } from "../utils/erros";

const estiloDoLink = "font-bold text-blue-600 hover:text-blue-800";

// Quem já tem conta entra na turma com um clique
function EntrarNaTurma({ codigo }) {
  const { reler } = useAuth();
  const navigate = useNavigate();
  const { enviando, aviso, enviar } = useEnvio();

  const entrar = async () => {
    const entrou = await enviar(() => entrarNaTurma(codigo));
    if (!entrou) return;
    await reler();
    navigate("/home/conta", { replace: true });
  };

  return (
    <div className="mt-4 space-y-4">
      <p className="text-sm text-gray-600">
        O professor vê o seu nome, o seu semestre e a data de entrada. A
        instituição do seu perfil passa a ser a dele.
      </p>
      <Aviso aviso={aviso} />
      <Button onClick={entrar} disabled={enviando}>
        {enviando ? "Entrando..." : "Entrar na turma"}
      </Button>
      <p className="text-center">
        <Link to="/home" className={estiloDoLink}>
          Voltar ao simulador
        </Link>
      </p>
    </div>
  );
}

// Endereço do link que o professor manda: /convite#código
const Convite = () => {
  const { configurado, carregando, usuario, recuperando, precisaCodigo } = useAuth();
  const codigo = codigoDoLink(useLocation().hash);
  const [resposta, setResposta] = useState(null); // { codigo, professor } ou { codigo, erro }

  useEffect(() => {
    if (!configurado || !codigo) return;
    let ativo = true;
    verConvite(codigo).then(
      (professor) => ativo && setResposta({ codigo, professor }),
      (erro) => ativo && setResposta({ codigo, erro: mensagemDoErro(erro) }),
    );
    return () => {
      ativo = false;
    };
  }, [configurado, codigo]);

  const atual = resposta?.codigo === codigo ? resposta : null;
  if (carregando || (configurado && codigo && !atual))
    return <p className="p-6">Carregando...</p>;
  if (recuperando) return <Navigate to="/nova-senha" replace />;
  if (precisaCodigo) return <VerificarCodigo />;

  const professor = atual?.professor;
  if (!professor)
    return (
      <TelaDeEntrada titulo="Este link não funciona">
        <Aviso
          aviso={{
            erro:
              atual?.erro ??
              "O seu professor pode ter trocado o link ou fechado os cadastros. Peça o link novo a ele.",
          }}
        />
        <p className="mt-4 text-center">
          <Link to={usuario ? "/home" : "/signup"} className={estiloDoLink}>
            {usuario ? "Voltar ao simulador" : "Criar uma conta sem turma"}
          </Link>
        </p>
      </TelaDeEntrada>
    );

  return (
    <TelaDeEntrada titulo={usuario ? "Entrar na turma" : "Cadastro de estudante"}>
      <div className="mt-4 rounded-md bg-gray-200 p-4 text-sm">
        <p>
          Turma de <b>{professor.professor}</b>
        </p>
        <p>{[professor.curso, professor.ies].filter(Boolean).join(", ")}</p>
      </div>
      {usuario ? (
        <EntrarNaTurma codigo={codigo} />
      ) : (
        <>
          <CadastroDeConta tipo="estudante" convite={{ codigo, curso: professor.curso }} />
          <p className="mt-4 text-center">
            Já tem uma conta?{" "}
            <Link to="/" className={estiloDoLink}>
              Entre
            </Link>{" "}
            e abra este link de novo.
          </p>
        </>
      )}
    </TelaDeEntrada>
  );
};

export default Convite;
