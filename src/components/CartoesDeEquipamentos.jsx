import { listarValores } from "../usina/valores";
import { numero } from "../utils/numero";
import GraficoDoProcesso from "./GraficoDoProcesso";
import Medidas from "./Medidas";
import Peca from "./Peca";
import RedeDeVapor from "./RedeDeVapor";

function formatar(valor) {
  if (typeof valor !== "number") return String(valor);
  const tamanho = Math.abs(valor);
  const casas = tamanho < 10 ? 4 : tamanho < 1000 ? 2 : 1;
  return numero(valor, Number.isInteger(valor) ? 0 : casas);
}

function TodosOsValores({ valores }) {
  return (
    <details className="tudo">
      <summary>Ver todos os valores</summary>
      <table>
        <tbody>
          {listarValores(valores).map(([nome, v]) => {
            const lista = Array.isArray(v) ? v : [];
            const resumir = lista.length > 1 && lista.every(Number.isFinite);
            const media = lista.reduce((a, b) => a + b, 0) / lista.length;
            return (
              <tr key={nome}>
                <th scope="row">{nome}</th>
                <td>
                  {Array.isArray(v) ? v.map(formatar).join(" → ") : formatar(v)}
                  {resumir && (
                    <small>
                      mín. {formatar(Math.min(...lista))}, máx.{" "}
                      {formatar(Math.max(...lista))}, média {formatar(media)}
                    </small>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}

function Perdas({ grafico, resultado }) {
  const partes = grafico.f(resultado);
  return (
    <figure className="grafico largo">
      <figcaption>{grafico.titulo}</figcaption>
      <div className="pilha" aria-hidden="true">
        {partes.map(([nome, pct, cor]) => (
          <i key={nome} style={{ width: `${pct}%`, background: cor }} />
        ))}
      </div>
      <ul className="chave">
        {partes.map(([nome, pct, cor]) => (
          <li key={nome}>
            <i style={{ background: cor }} />
            {nome} <b>{numero(pct, 1)}%</b>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function Cartao({ equipamento: q, resultado, anterior, largura }) {
  const aviso = q.aviso?.(resultado);
  const tudo = q.tudo?.(resultado);
  const parado = q.tudo && !tudo; // sem caldo para o açúcar, a fábrica não roda
  return (
    <section id={`equip-${q.id}`} className={`folha equip ${largura}`}>
      <header>
        <Peca id={q.desenho ?? q.id} />
        <div>
          <h3>{q.nome}</h3>
          <p>{q.faz}</p>
        </div>
      </header>
      {parado ? (
        <p className="alerta">Parado: com mix de 0%, não vai caldo para o açúcar.</p>
      ) : (
        <>
          <Medidas itens={q.mostra} resultado={resultado} anterior={anterior} />
          {aviso && <p className="alerta">{aviso}</p>}
          {q.graficos && (
            <div className="graficos">
              {q.graficos.map((g) => {
                const Grafico = g.tipo === "perdas" ? Perdas : GraficoDoProcesso;
                return <Grafico key={g.titulo} grafico={g} resultado={resultado} />;
              })}
            </div>
          )}
          {q.rede && <RedeDeVapor resultado={resultado} />}
          {tudo && <TodosOsValores valores={tudo} />}
        </>
      )}
    </section>
  );
}

/**
 * Cartões dos equipamentos. Os curtos ficam dois por linha; o que sobra
 * sem par ocupa a linha toda, para não deixar área em branco. `anterior` é o
 * resultado do cenário A, para comparar.
 */
export default function CartoesDeEquipamentos({ equipamentos, resultado, anterior }) {
  const inteiro = (q) => q.largo || q.graficos;
  let curtos = 0;
  return equipamentos.map((q, i) => {
    curtos = inteiro(q) ? 0 : curtos + 1;
    const proximo = equipamentos[i + 1];
    const temPar = curtos % 2 === 0 || (proximo && !inteiro(proximo));
    return (
      <Cartao
        key={q.id}
        equipamento={q}
        resultado={resultado}
        anterior={anterior}
        largura={!inteiro(q) && temPar ? "curta" : ""}
      />
    );
  });
}
