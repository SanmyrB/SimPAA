import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { simularUsina, sortearUsina } from "../calculos/usina";
import CartoesDeEquipamentos from "../components/CartoesDeEquipamentos";
import Fluxograma from "../components/Fluxograma";
import Medidas from "../components/Medidas";
import { useCelular } from "../hooks/useCelular";
import { PECAS } from "../usina/desenhos";
import {
  buscarEquipamentos,
  PECAS_DA_USINA,
  RESUMO,
  SORTEADOS,
} from "../usina/equipamentos";
import { tutorialVisto } from "../usina/tutorial";

const Inicio = () => {
  const [dados, setDados] = useState(() => sortearUsina());
  const [peca, setPeca] = useState("moenda");
  const resultado = useMemo(() => simularUsina(dados), [dados]);
  const detalhes = useRef(null);
  // No celular, o desenho vem primeiro e os dados sorteados ficam recolhidos
  const celular = useCelular();
  const equipamentos = buscarEquipamentos(PECAS_DA_USINA[peca].abre);

  const { mudarUsina, abrirTutorial } = useOutletContext();
  // No primeiro acesso, o tutorial abre sozinho
  useEffect(() => {
    if (!tutorialVisto()) abrirTutorial();
  }, [abrirTutorial]);

  const navigate = useNavigate();
  const usarNaSimulacao = () => {
    mudarUsina({ rascunho: dados, aberto: true });
    navigate("/home/simulacao");
  };

  const usar = (
    <button type="button" className="acao clara" onClick={usarNaSimulacao}>
      Usar estes dados na simulação
    </button>
  );
  const sorteados = (
    <dl>
      {SORTEADOS.map(([campo, nome, unidade]) => (
        <div key={campo}>
          <dt>{nome}</dt>
          <dd>
            {dados[campo].toLocaleString("pt-BR")}
            {/[%°]/.test(unidade) ? unidade : ` ${unidade}`}
          </dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div className="simulador inicio">
      <header className="topo">
        <div>
          <h1>Uma usina por dentro</h1>
          <p>
            O sistema sorteou uma usina e fez as contas. Escolha um equipamento
            para conhecer.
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

      {!celular && (
        <section className="folha sorteados">
          <div className="topo">
            <h2>Dados sorteados</h2>
            {usar}
          </div>
          {sorteados}
        </section>
      )}

      <section className="painel">
        <Fluxograma resultado={resultado} escolhida={peca} aoEscolher={setPeca} />
        {celular && (
          <button
            type="button"
            className="escolhido"
            onClick={() => detalhes.current.scrollIntoView()}
          >
            <span>
              <b>{PECAS[peca].nome}</b>
              {PECAS_DA_USINA[peca].valor(resultado)}
            </span>
            <span>
              Ver detalhes
              <ChevronDown size={18} aria-hidden="true" />
            </span>
          </button>
        )}
        <div aria-live="polite">
          <Medidas itens={RESUMO} resultado={resultado} className="resumo" />
        </div>
      </section>

      {celular && (
        <details className="folha sorteados">
          <summary>
            <h2>Dados sorteados</h2>
            <ChevronDown size={20} aria-hidden="true" />
          </summary>
          {sorteados}
          {usar}
        </details>
      )}

      {/* A chave refaz o quadro a cada peça, com a entrada curta do CSS */}
      <div key={peca} ref={detalhes} className="cartoes">
        <h2>{PECAS[peca].nome}</h2>
        <CartoesDeEquipamentos equipamentos={equipamentos} resultado={resultado} />
      </div>
    </div>
  );
};

export default Inicio;
