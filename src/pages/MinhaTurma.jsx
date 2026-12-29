import { useEffect, useState } from "react";
import Button from "../components/Button";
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
    <div className="max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Minha turma</h1>
      <Aviso aviso={aviso} />
      {turma && (
        <>
          <section className="rounded-md bg-white p-6 shadow">
            <h2 className="text-lg font-bold">Link de cadastro dos alunos</h2>
            {turma.convite.aberto ? (
              <>
                <p className="mt-1 mb-4 text-sm text-gray-600">
                  Envie este link para a turma. Quem se cadastra por ele entra
                  como seu aluno. Se o link vazar, troque: o antigo para de
                  funcionar na hora, e quem já entrou continua.
                </p>
                <Input
                  name="link"
                  aria-label="Link de cadastro"
                  readOnly
                  value={link}
                  onFocus={(e) => e.target.select()}
                />
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <Button onClick={copiar} disabled={enviando}>
                    Copiar link
                  </Button>
                  <Button
                    disabled={enviando}
                    onClick={() => fazer(trocarConvite, "Link trocado. O antigo não funciona mais.")}
                  >
                    Trocar link
                  </Button>
                  <Button
                    disabled={enviando}
                    onClick={() => fazer(() => abrirConvite(false), "Cadastros fechados.")}
                  >
                    Fechar cadastros
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 mb-4 text-sm text-gray-600">
                  Os cadastros estão fechados. Ninguém entra pelo link até você
                  abrir de novo.
                </p>
                <Button
                  disabled={enviando}
                  onClick={() => fazer(() => abrirConvite(true), "Cadastros abertos.")}
                >
                  Abrir cadastros
                </Button>
              </>
            )}
          </section>

          <section className="overflow-x-auto rounded-md bg-white p-6 shadow">
            <h2 className="text-lg font-bold">Meus alunos ({turma.alunos.length})</h2>
            {turma.alunos.length === 0 ? (
              <p className="mt-1 text-sm text-gray-600">
                Ninguém entrou ainda. O aluno aparece aqui depois de confirmar o e-mail.
              </p>
            ) : (
              <table className="mt-4 w-full text-left text-sm">
                <thead className="bg-gray-200">
                  <tr>
                    {["Nome", "Semestre", "Entrou em", ""].map((t) => (
                      <th key={t} className="p-3">
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {turma.alunos.map((a) => (
                    <tr key={a.aluno_id}>
                      <td className="p-3 font-medium">{a.nome}</td>
                      <td className="p-3">{a.semestre ? `${a.semestre}º` : "não informado"}</td>
                      <td className="p-3">{new Date(a.entrou_em).toLocaleDateString("pt-BR")}</td>
                      <td className="p-3">
                        <button
                          type="button"
                          disabled={enviando}
                          aria-label={`Remover ${a.nome} da turma`}
                          onClick={() =>
                            fazer(
                              () => removerAluno(a.aluno_id),
                              `${a.nome} saiu da turma. A conta continua, agora sem professor.`,
                            )
                          }
                          className="font-medium text-red-700"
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
        </>
      )}
    </div>
  );
};

export default MinhaTurma;
