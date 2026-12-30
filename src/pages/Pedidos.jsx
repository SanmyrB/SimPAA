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
      try {
        await decidirProfessor(pedido, liberar);
      } finally {
        // também quando o banco recusa: a pessoa pode ter mudado o perfil
        setPedidos(await buscarPedidos());
      }
      if (pedido.user_id === usuario.id) await reler();
    });

  if (!ativou)
    return (
      <div className="simulador">
        <header className="topo">
          <div>
            <h1>Pedidos de professores</h1>
            <p>
              Para responder pedidos, a sua conta precisa da verificação em duas
              etapas.
            </p>
          </div>
          <Link to="/home/conta" className="acao">
            Ativar em Minha conta
          </Link>
        </header>
      </div>
    );

  return (
    <div className="simulador">
      <header className="topo">
        <div>
          <h1>Pedidos de professores</h1>
          <p>
            Antes de aprovar, confira se a pessoa dá aula nessa instituição e
            confirme com ela, por outro meio, que o pedido é dela.
          </p>
        </div>
      </header>
      <Aviso aviso={aviso} />
      {!pedidos && enviando && <span className="osso h-72" />}
      {pedidos?.length === 0 && <p className="folha">Nenhum pedido ainda.</p>}
      {pedidos?.length > 0 && (
        <div className="folha tabela lista">
          <table>
            <thead>
              <tr>
                {["Pessoa", "Curso", "Instituição", "Pedido em", "Situação", ""].map((t) => (
                  <th key={t} scope="col">
                    {t || <span className="sr-only">Ação</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pedidos.map((p) => (
                <tr key={p.user_id}>
                  <th scope="row">
                    {p.nome}
                    <small>{p.email}</small>
                  </th>
                  <td data-nome="Curso">{p.curso}</td>
                  <td data-nome="Instituição">{p.ies}</td>
                  <td data-nome="Pedido em">
                    {new Date(p.pedido_em).toLocaleDateString("pt-BR")}
                  </td>
                  <td data-nome="Situação">{SITUACAO[p.situacao]}</td>
                  <td>
                    {p.situacao !== "liberado" && (
                      <button
                        type="button"
                        disabled={enviando}
                        onClick={() => decidir(p, true)}
                        className="aprovar"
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
                        className="recusar"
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
