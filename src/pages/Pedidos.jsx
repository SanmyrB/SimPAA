import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Aviso from "../components/Aviso";
import { useAuth } from "../context/useAuth";
import { useEnvio } from "../hooks/useEnvio";
import { buscarPedidos, decidirProfessor } from "../services/turmas";
import { temDoisFatores } from "../utils/doisFatores";

const SITUACAO = { pedido: "Esperando", liberado: "Aprovado", recusado: "Recusado" };

const Pedidos = () => {
  const { usuario, reler } = useAuth();
  const ativou = temDoisFatores(usuario);
  const [pedidos, setPedidos] = useState(null);
  const [tirando, setTirando] = useState(null); // professor à espera do segundo clique
  const { enviando, aviso, enviar } = useEnvio();

  useEffect(() => {
    if (ativou) enviar(async () => setPedidos(await buscarPedidos()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativou]);

  const decidir = (pedido, liberar) =>
    enviar(async () => {
      setTirando(null);
      await decidirProfessor(pedido.user_id, liberar);
      setPedidos(await buscarPedidos());
      if (pedido.user_id === usuario.id) await reler();
    });

  if (!ativou)
    return (
      <div className="max-w-xl p-6">
        <h1 className="mb-2 text-2xl font-bold">Pedidos de professores</h1>
        <p>
          Para responder pedidos, a sua conta precisa da verificação em duas
          etapas.{" "}
          <Link to="/home/conta" className="text-blue-600 hover:text-blue-800">
            Ativar em Minha conta
          </Link>
        </p>
      </div>
    );

  return (
    <div className="p-6">
      <h1 className="mb-2 text-2xl font-bold">Pedidos de professores</h1>
      <p className="mb-4 text-gray-700">
        Antes de aprovar, confira se a pessoa dá aula nessa instituição. Um
        e-mail da própria faculdade ajuda.
      </p>
      <Aviso aviso={aviso} />
      {pedidos?.length === 0 && <p>Nenhum pedido ainda.</p>}
      {pedidos?.length > 0 && (
        <div className="overflow-x-auto rounded-md bg-white shadow">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-200">
              <tr>
                {["Pessoa", "Curso", "Instituição", "Pedido em", "Situação", ""].map((t) => (
                  <th key={t} className="p-3">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {pedidos.map((p) => (
                <tr key={p.user_id}>
                  <td className="p-3">
                    <div className="font-medium">{p.nome}</div>
                    <div className="text-gray-600">{p.email}</div>
                  </td>
                  <td className="p-3">{p.curso}</td>
                  <td className="p-3">{p.ies}</td>
                  <td className="p-3">
                    {new Date(p.pedido_em).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="p-3">{SITUACAO[p.situacao]}</td>
                  <td className="space-x-4 p-3 whitespace-nowrap">
                    {p.situacao !== "liberado" && (
                      <button
                        type="button"
                        disabled={enviando}
                        onClick={() => decidir(p, true)}
                        className="font-medium text-green-700"
                      >
                        Aprovar
                      </button>
                    )}
                    {p.situacao !== "recusado" && (
                      <button
                        type="button"
                        disabled={enviando}
                        onClick={() =>
                          p.situacao === "pedido" || tirando === p.user_id
                            ? decidir(p, false)
                            : setTirando(p.user_id)
                        }
                        className="font-medium text-red-700"
                      >
                        {p.situacao === "pedido"
                          ? "Recusar"
                          : tirando === p.user_id
                            ? "Confirmar: a turma se desfaz"
                            : "Tirar professor"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Pedidos;
