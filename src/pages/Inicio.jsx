import { useMemo, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { simularUsina, sortearUsina } from "../calculos/usina";
import CartoesDeEquipamentos from "../components/CartoesDeEquipamentos";
import Fluxograma from "../components/Fluxograma";
import Medidas from "../components/Medidas";
import { PECAS } from "../usina/desenhos";
import {
  buscarEquipamentos,
  PECAS_DA_USINA,
  RESUMO,
  SORTEADOS,
} from "../usina/equipamentos";

const Inicio = () => {
  const [dados, setDados] = useState(() => sortearUsina());
  const [peca, setPeca] = useState("moenda");
  const resultado = useMemo(() => simularUsina(dados), [dados]);
  const equipamentos = buscarEquipamentos(PECAS_DA_USINA[peca].abre);

  const { mudarUsina } = useOutletContext();
  const navigate = useNavigate();
  const usarNaSimulacao = () => {
    mudarUsina({ rascunho: dados, aberto: true });
    navigate("/home/simulacao");
  };

  return (
    <div className="simulador">
      <header className="topo">
        <div>
          <h1>Uma usina por dentro</h1>
          <p>
            O sistema sorteou uma usina e fez as contas. Clique num equipamento
            para ver o que acontece nele.
          </p>
        </div>
        <div className="acoes">
          <button type="button" className="acao clara" onClick={() => setDados(sortearUsina())}>
            Sortear outra usina
          </button>
          <Link to="/home/simulacao" className="acao">
            Simular a minha usina
          </Link>
        </div>
      </header>

      <section className="painel">
        <Fluxograma resultado={resultado} escolhida={peca} aoEscolher={setPeca} />
        <div aria-live="polite">
          <Medidas itens={RESUMO} resultado={resultado} className="resumo" />
        </div>
      </section>

      {/* A chave refaz o quadro a cada peça, com a entrada curta do CSS */}
      <div key={peca} className="cartoes">
        <h2>{PECAS[peca].nome}</h2>
        <CartoesDeEquipamentos equipamentos={equipamentos} resultado={resultado} />
      </div>

      <section className="folha sorteados">
        <div className="topo">
          <h2>Dados sorteados</h2>
          <button type="button" className="acao clara" onClick={usarNaSimulacao}>
            Usar estes dados na simulação
          </button>
        </div>
        <dl>
          {SORTEADOS.map(([campo, nome, unidade]) => (
            <div key={campo}>
              <dt>{nome}</dt>
              <dd>
                {dados[campo].toLocaleString("pt-BR")} {unidade}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
};

export default Inicio;
