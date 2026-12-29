import { useEffect, useState } from "react";
import Input from "../components/Input";
import Aviso from "../components/Aviso";
import { useEnvio } from "../hooks/useEnvio";
import {
  abrirConvite,
  buscarAlunos,
  buscarConvite,
  removerAluno,
  trocarConvite,
} from "../services/turmas";
import { linkDoConvite } from "../utils/convite";

// Só para professor aprovado: o link de cadastro e a lista de alunos
const MinhaTurma = () => {
  const [turma, setTurma] = useState(null); // { convite, alunos }
  const { enviando, aviso, enviar } = useEnvio();

  const ler = async () => {
    const [convite, alunos] = await Promise.all([buscarConvite(), buscarAlunos()]);
    setTurma({ convite, alunos });
  };
  useEffect(() => {
    enviar(ler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fazer = (acao, certo) =>
    enviar(async () => {
      await acao();
      await ler();
      return certo;
    });

  const link = turma && linkDoConvite(turma.convite.codigo);
  const copiar = () =>
    enviar(async () => {
      try {
        await navigator.clipboard.writeText(link);
        return "Link copiado.";
      } catch {
        return "Selecione o link e copie com Ctrl+C.";
      }
    });

  return (
    <div className="simulador">
      <header className="topo">
        <div>
          <h1>Minha turma</h1>
          <p>O link de cadastro e os alunos que entraram por ele.</p>
        </div>
      </header>
      <Aviso aviso={aviso} />
      {!turma && enviando && <span className="osso h-72" />}
      {turma && (
        <div className="cartoes conta">
          <section className="folha quadro">
            <div>
              <h2>Link de cadastro dos alunos</h2>
              <p className="apoio">
                {turma.convite.aberto
                  ? "Envie este link para a turma. Quem se cadastra por ele entra como seu aluno. Se o link vazar, troque: o antigo para de funcionar na hora, e quem já entrou continua."
                  : "Os cadastros estão fechados. Ninguém entra pelo link até você abrir de novo."}
              </p>
            </div>
            {turma.convite.aberto ? (
              <div>
                <Input
                  name="link"
                  aria-label="Link de cadastro"
                  readOnly
                  value={link}
                  onFocus={(e) => e.target.select()}
                />
                <div className="acoes mt-4">
                  <button type="button" className="acao" onClick={copiar} disabled={enviando}>
                    Copiar link
                  </button>
                  <button
                    type="button"
                    className="acao clara"
                    disabled={enviando}
                    onClick={() => fazer(trocarConvite, "Link trocado. O antigo não funciona mais.")}
                  >
                    Trocar link
                  </button>
                  <button
                    type="button"
                    className="acao clara"
                    disabled={enviando}
                    onClick={() => fazer(() => abrirConvite(false), "Cadastros fechados.")}
                  >
                    Fechar cadastros
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  className="acao"
                  disabled={enviando}
                  onClick={() => fazer(() => abrirConvite(true), "Cadastros abertos.")}
                >
                  Abrir cadastros
                </button>
              </div>
            )}
          </section>

          <section className="folha tabela lista">
            <h2>Meus alunos ({turma.alunos.length})</h2>
            {turma.alunos.length === 0 ? (
              <p className="apoio">
                Ninguém entrou ainda. O aluno aparece aqui depois de confirmar o e-mail.
              </p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th scope="col">Nome</th>
                    <th scope="col">Semestre</th>
                    <th scope="col">Entrou em</th>
                    <th scope="col">
                      <span className="sr-only">Ação</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {turma.alunos.map((a) => (
                    <tr key={a.aluno_id}>
                      <th scope="row">{a.nome}</th>
                      <td>{a.semestre ? `${a.semestre}º` : "não informado"}</td>
                      <td>{new Date(a.entrou_em).toLocaleDateString("pt-BR")}</td>
                      <td>
                        <button
                          type="button"
                          className="recusar"
                          disabled={enviando}
                          aria-label={`Remover ${a.nome} da turma`}
                          onClick={() =>
                            fazer(
                              () => removerAluno(a.aluno_id),
                              `${a.nome} saiu da turma. A conta continua, agora sem professor.`,
                            )
                          }
                        >
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default MinhaTurma;
