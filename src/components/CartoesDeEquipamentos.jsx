import { numero } from "../utils/numero";
import GraficoDoProcesso from "./GraficoDoProcesso";
import Medidas from "./Medidas";
import Peca from "./Peca";
import RedeDeVapor from "./RedeDeVapor";

// Estas listas saem do cálculo em t/h, com o nome antigo em kg/h
const EM_TON =
  /^(Lista Consumo por Efeito|Lista Vapor Entrada por Efeito|Lista de Vapores Gerados|Vazão de Caldo em Cada Efeito|Lista de Sangrias em cada efeito) \(kg\/h\)$/;
const nomeDe = (chave) =>
  EM_TON.test(chave) ? chave.replace("kg/h", "t/h") : chave.replaceAll("_", " ");

function formatar(valor) {
  const n = Number(valor);
  if (valor === "" || !Number.isFinite(n)) return String(valor);
  const tamanho = Math.abs(n);
  return numero(n, Number.isInteger(n) ? 0 : tamanho < 10 ? 4 : tamanho < 1000 ? 2 : 1);
}

function TodosOsValores({ valores }) {
  const linhas = Object.entries(valores).filter(
    ([, v]) => v != null && v !== "" && (typeof v !== "object" || Array.isArray(v)),
  );
  return (
    <details className="tudo">
      <summary>Ver todos os valores</summary>
      <table>
        <tbody>
          {linhas.map(([chave, v]) => {
            const lista = Array.isArray(v) ? v.map(Number) : [];
            const resumir = lista.length > 1 && lista.every(Number.isFinite);
            const media = lista.reduce((a, b) => a + b, 0) / lista.length;
            return (
              <tr key={chave}>
                <th scope="row">{nomeDe(chave)}</th>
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

function Cartao({ equipamento: q, resultado, largura }) {
  const aviso = q.aviso?.(resultado);
  const tudo = q.tudo?.(resultado);
  return (
    <section className={`folha equip ${largura}`}>
      <header>
        <Peca id={q.desenho ?? q.id} />
        <div>
          <h3>{q.nome}</h3>
          <p>{q.faz}</p>
        </div>
      </header>
      <Medidas itens={q.mostra} resultado={resultado} />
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
    </section>
  );
}

/**
 * Cartões dos equipamentos. Os sem gráfico ficam dois por linha; o que sobra
 * sem par ocupa a linha toda, para não deixar área em branco.
 */
export default function CartoesDeEquipamentos({ equipamentos, resultado }) {
  let curtos = 0;
  return equipamentos.map((q, i) => {
    curtos = q.graficos ? 0 : curtos + 1;
    const proximo = equipamentos[i + 1];
    const temPar = curtos % 2 === 0 || (proximo && !proximo.graficos);
    return (
      <Cartao
        key={q.id}
        equipamento={q}
        resultado={resultado}
        largura={!q.graficos && temPar ? "curta" : ""}
      />
    );
  });
}
