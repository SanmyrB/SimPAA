import { useMemo, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { simularUsina } from "../calculos/usina";
import CartoesDeEquipamentos from "../components/CartoesDeEquipamentos";
import Exportar from "../components/Exportar";
import FormularioDaUsina from "../components/FormularioDaUsina";
import Limites from "../components/Limites";
import Medidas from "../components/Medidas";
import Sensibilidade from "../components/Sensibilidade";
import { buscarEquipamentos, INDICES, PARTES, RESUMO } from "../usina/equipamentos";
import { abasDaUsina, objetoDaUsina } from "../usina/exportar";
import { conferir } from "../usina/formulario";

const Simulacao = () => {
  const { usina, mudarUsina } = useOutletContext();
  const { rascunho, dados, cenarioA, aberto } = usina;
  const [aba, setAba] = useState("resumo");
  const resultados = useRef(null);

  const resultado = useMemo(() => dados && simularUsina(dados), [dados]);
  const anterior = useMemo(() => cenarioA && simularUsina(cenarioA), [cenarioA]);
  const parte = PARTES.find(([id]) => id === aba);
  const equipamentos = parte && buscarEquipamentos(parte[2]);

  const calcular = (novos) => {
    conferir(novos);
    const r = simularUsina(novos);
    if (![r.sacas, r.etanol, r.vapor, r.energia, r.vaporVE].every((v) => v >= 0 && v < Infinity)) {
      throw new Error("A conta não fecha com esses dados. Confira o caldo, o xarope e o mel final.");
    }
    mudarUsina({ dados: novos, aberto: false });
    requestAnimationFrame(() => resultados.current?.scrollIntoView());
  };

  return (
    <div className="simulador">
      <header className="topo">
        <div>
          <h1>Simulação da Usina</h1>
          <p>Preencha os dados, calcule e exporte tudo no final.</p>
        </div>
      </header>

      <FormularioDaUsina
        dados={rascunho}
        aberto={aberto}
        calculada={!!dados}
        aoMudar={(novo) => mudarUsina({ rascunho: novo })}
        aoAbrir={(abrir) => mudarUsina({ aberto: abrir })}
        aoCancelar={() => mudarUsina({ rascunho: dados, aberto: false })}
        aoCalcular={calcular}
      />

      {resultado && (
        <section ref={resultados} className="resultados">
          <div className="topo">
            <h2>Resultados da simulação</h2>
            <button
              type="button"
              className="acao clara"
              onClick={() => mudarUsina({ cenarioA: cenarioA ? null : dados })}
            >
              {cenarioA ? "Soltar o cenário A" : "Guardar como cenário A"}
            </button>
          </div>
          <div className="painel" aria-live="polite">
            <Medidas itens={RESUMO} resultado={resultado} anterior={anterior} className="resumo" />
          </div>

          <div className="abas" role="group" aria-label="Parte da usina">
            {[["resumo", "Resumo"], ...PARTES].map(([id, nome]) => (
              <button key={id} type="button" aria-pressed={id === aba} onClick={() => setAba(id)}>
                {nome}
              </button>
            ))}
          </div>

          <div key={aba} className="cartoes">
            {parte ? (
              <>
                <nav className="indice" aria-label="Equipamentos">
                  {equipamentos.map((q) => (
                    <a key={q.id} href={`#equip-${q.id}`}>
                      {q.nome}
                    </a>
                  ))}
                </nav>
                <CartoesDeEquipamentos
                  equipamentos={equipamentos}
                  resultado={resultado}
                  anterior={anterior}
                />
              </>
            ) : (
              <>
                <section className="folha indices">
                  <h2>Índices da usina</h2>
                  <p className="apoio">
                    Servem para comparar com outras usinas e com a literatura.
                  </p>
                  <Medidas itens={INDICES} resultado={resultado} anterior={anterior} />
                </section>
                <Sensibilidade dados={dados} resultado={resultado} />
              </>
            )}
          </div>

          <Limites tela="usina" />
          <Exportar
            nome="usina"
            texto="Vai a simulação inteira: dados de entrada, resultados, evaporadores efeito por efeito, índices e todos os valores calculados."
            criarAbas={() => abasDaUsina(dados, resultado)}
            criarObjeto={() => objetoDaUsina(dados, resultado)}
          />
        </section>
      )}
    </div>
  );
};

export default Simulacao;
