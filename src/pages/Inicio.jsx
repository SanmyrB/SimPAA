import { useMemo, useState } from "react";
import { simularUsina, sortearUsina } from "../calculos/usina";
import CartoesDeEquipamentos from "../components/CartoesDeEquipamentos";
import Fluxograma from "../components/Fluxograma";
import Medidas from "../components/Medidas";
import { PECAS } from "../usina/desenhos";
import {
  EQUIPAMENTOS,
  PECAS_DA_USINA,
  RESUMO,
  SORTEADOS,
} from "../usina/equipamentos";

const Inicio = () => {
  const [dados, setDados] = useState(() => sortearUsina());
  const [peca, setPeca] = useState("moenda");
  const resultado = useMemo(() => simularUsina(dados), [dados]);
  const equipamentos = PECAS_DA_USINA[peca].abre.map((id) =>
    EQUIPAMENTOS.find((q) => q.id === id),
  );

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
        <button type="button" className="acao" onClick={() => setDados(sortearUsina())}>
          Sortear outra usina
        </button>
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
        <h2>Dados sorteados</h2>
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
