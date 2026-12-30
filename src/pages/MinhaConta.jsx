import { createElement, useState } from "react";
import Button from "../components/Button";
import Input from "../components/Input";
import CampoSenha from "../components/CampoSenha";
import CampoCodigo from "../components/CampoCodigo";
import Aviso from "../components/Aviso";
import { useAuth } from "../context/useAuth";
import { useEnvio } from "../hooks/useEnvio";
import { apagarConta, salvarPerfil, trocarSenha } from "../services/conta";
import {
  confirmarAtivacao,
  desativar,
  iniciarAtivacao,
} from "../services/doisFatores";
import { entrarNaTurma, sairDaTurma } from "../services/turmas";
import { codigoDoLink } from "../utils/convite";
import { temDoisFatores } from "../utils/doisFatores";
import { REGRA_DA_SENHA, senhaForte } from "../utils/senha";

const PEDIDO = {
  pedido:
    "O seu pedido de professor está com o administrador. Enquanto isso, você já pode usar o simulador.",
  recusado:
    "O seu pedido de professor não foi aprovado. A conta continua como estudante.",
};

// Um quadro com formulário: a explicação à esquerda e os campos à direita. campos: [{ nome, Campo, ...props do campo }].
// Os campos esvaziam quando dá certo.
function Quadro({ titulo, texto, campos, botao, perigo, podeEnviar, aoEnviar, inicial = {}, children }) {
  const vazio = () =>
    Object.fromEntries(campos.map((c) => [c.nome, inicial[c.nome] ?? ""]));
  const [valores, setValores] = useState(vazio);
  const { enviando, aviso, enviar } = useEnvio();

  const mandar = async (e) => {
    e.preventDefault();
    const certo = await enviar(() => aoEnviar(valores));
    if (certo && !Object.keys(inicial).length) setValores(vazio());
  };

  return (
    <section className="folha quadro">
      <div>
        <h2>{titulo}</h2>
        {texto && <p className="apoio">{texto}</p>}
        {children}
      </div>
      <form onSubmit={mandar}>
        {campos.map(({ nome, Campo, ...props }) =>
          createElement(Campo ?? Input, {
            key: nome,
            name: nome,
            id: `${titulo}-${nome}`,
            required: true,
            ...props,
            value: valores[nome],
            onChange: (e) => setValores((v) => ({ ...v, [nome]: e.target.value })),
          }),
        )}
        <Aviso aviso={aviso} />
        {botao && (
          <Button
            type="submit"
            className={perigo ? "perigo" : ""}
            disabled={enviando || (podeEnviar && !podeEnviar(valores))}
          >
            {enviando ? "Um momento..." : botao}
          </Button>
        )}
      </form>
    </section>
  );
}

const MinhaConta = () => {
  const { usuario, perfil, vinculo, professor, admin, reler } = useAuth();
  const [ativacao, setAtivacao] = useState(null); // { id, qrCode, chave }
  const { email, id } = usuario;
  const ativou = temDoisFatores(usuario);

  const naTurma = !!vinculo.professor;
  const pediuProfessor = professor || vinculo.pedido === "pedido";
  // O banco trava a instituição nestes casos (supabase/03-acessos.sql)
  const iesTravada = naTurma || pediuProfessor;
  // De professor aprovado, trava também o nome e o curso, que o link da turma mostra
  const conferido = professor ? " (conferido pelo administrador)" : "";

  const senhaAtual = {
    nome: "senha",
    Campo: CampoSenha,
    label: "Senha atual",
    autoComplete: "current-password",
  };
  // Quem ativou as duas etapas confirma também com o código
  const identidade = ativou ? [senhaAtual, { nome: "codigo", Campo: CampoCodigo }] : [senhaAtual];

  return (
    <div className="simulador">
      <header className="topo">
        <div>
          <h1>Minha conta</h1>
          <p>{email}</p>
        </div>
      </header>
      <div className="cartoes conta">
        {PEDIDO[vinculo.pedido] && <p className="alerta">{PEDIDO[vinculo.pedido]}</p>}

        <Quadro
          key={vinculo.entrou_em ?? "sem turma"}
          titulo="Meu perfil"
          texto={
            professor
              ? "O link da sua turma mostra estes dados, conferidos na aprovação. Para mudar algum, fale com o administrador."
              : "O nome e o curso aparecem no círculo do canto direito. Se você está numa turma, o professor vê o nome e o semestre."
          }
          campos={[
            { nome: "nome", label: `Nome${conferido}`, maxLength: 80, readOnly: professor },
            {
              nome: "ies",
              label: iesTravada
                ? `Instituição (${naTurma ? "vem do seu professor" : "conferida pelo administrador"})`
                : "Instituição de ensino (IES)",
              maxLength: 80,
              readOnly: iesTravada,
              required: !admin && !iesTravada,
            },
            { nome: "curso", label: `Curso${conferido}`, maxLength: 80, readOnly: professor, required: !admin },
            ...(pediuProfessor || admin
              ? []
              : [{ nome: "semestre", label: "Semestre (opcional)", type: "number", min: 1, max: 12, required: false }]),
          ]}
          inicial={perfil}
          botao={professor ? null : "Salvar perfil"}
          podeEnviar={(v) => v.nome.trim()}
          aoEnviar={async (v) => {
            await salvarPerfil(id, v);
            await reler();
            return "Perfil salvo.";
          }}
        />

        {!pediuProfessor &&
          (naTurma ? (
            <Quadro
              key="sair"
              titulo={`Turma de ${vinculo.professor}`}
              texto="O professor vê o seu nome, o seu semestre e a data de entrada. As suas simulações são só suas."
              campos={[]}
              botao="Sair da turma"
              aoEnviar={() => sairDaTurma().then(reler)}
            />
          ) : (
            <Quadro
              key="entrar"
              titulo="Entrar numa turma (opcional)"
              texto="A sua conta funciona sem turma. Se um professor enviou um link, cole-o aqui."
              campos={[{ nome: "link", label: "Link do professor", autoComplete: "off" }]}
              botao="Entrar na turma"
              aoEnviar={(v) => entrarNaTurma(codigoDoLink(v.link)).then(reler)}
            />
          ))}

        <Quadro
          titulo="Trocar a senha"
          texto={`Use ${REGRA_DA_SENHA}.`}
          campos={[
            ...identidade,
            { nome: "nova", Campo: CampoSenha, label: "Senha nova", autoComplete: "new-password" },
          ]}
          botao="Trocar senha"
          podeEnviar={(v) => senhaForte(v.nova)}
          aoEnviar={async (v) => {
            await trocarSenha(email, v.senha, v.nova, v.codigo);
            return "Senha trocada.";
          }}
        />

        {ativou ? (
          <Quadro
            key="desativar"
            titulo="Verificação em duas etapas: ativa"
            texto="O login pede o código do app autenticador depois da senha."
            campos={identidade}
            botao="Desativar"
            aoEnviar={(v) => desativar(email, v.senha, v.codigo).then(() => undefined)}
          />
        ) : ativacao ? (
          <Quadro
            key="confirmar"
            titulo="Verificação em duas etapas: falta confirmar"
            texto="Leia o QR code com um app autenticador (Google Authenticator, Microsoft Authenticator) e digite o código que aparecer."
            campos={[{ nome: "codigo", Campo: CampoCodigo }]}
            botao="Ativar"
            aoEnviar={async (v) => {
              await confirmarAtivacao(ativacao.id, v.codigo);
              setAtivacao(null);
            }}
          >
            <img src={ativacao.qrCode} alt="QR code para o app autenticador" className="qr" />
            <p className="apoio chave-do-app">
              Sem câmera? Digite esta chave no app: <code>{ativacao.chave}</code>
            </p>
          </Quadro>
        ) : (
          <Quadro
            key="ativar"
            titulo="Verificação em duas etapas: desativada"
            texto="Recomendada: mesmo com a sua senha, ninguém entra sem o código do seu celular."
            campos={[senhaAtual]}
            botao="Ativar"
            aoEnviar={async (v) => setAtivacao(await iniciarAtivacao(email, v.senha))}
          />
        )}

        <Quadro
          titulo="Apagar a conta"
          texto="Apaga o seu perfil e o seu e-mail. Não dá para desfazer."
          campos={[
            ...identidade,
            { nome: "certeza", label: 'Digite "apagar" para confirmar', autoComplete: "off" },
          ]}
          botao="Apagar minha conta"
          perigo
          podeEnviar={(v) => v.certeza.trim().toLowerCase() === "apagar"}
          aoEnviar={(v) => apagarConta(email, v.senha, v.codigo)}
        />
      </div>
    </div>
  );
};

export default MinhaConta;
