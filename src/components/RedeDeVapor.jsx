import { EVAPORADORES_NOMES } from "../calculos/simulacao";
import { numero } from "../utils/numero";
import Peca from "./Peca";

const Selo = ({ tipo }) => <b className={`selo selo-${tipo}`}>{tipo}</b>;

/** Que vapor cada evaporador recebe e o que ele devolve. */
export default function RedeDeVapor({ resultado }) {
  const { sistemaVapor: sistema, evaporadores } = resultado;
  if (!sistema || !evaporadores) return null;

  const { sequenciaAtiva: ativos, distribuicaoVapor } = sistema;
  const ultimo = ativos.length - 1;
  const vapores = ["VE", ...ativos.slice(0, -1).map((_, i) => `V${i + 1}`)];
  const quemRecebe = (vapor) =>
    ativos.filter((nome) => distribuicaoVapor[nome] === vapor);
  // As listas saem do cálculo em t/h, apesar do "kg/h" no nome
  const ler = (lista, i) => evaporadores[lista]?.[i];

  return (
    <section className="rede">
      <h4>Distribuição de vapor</h4>
      <p className="apoio">Caldo: {ativos.join(" → ")}</p>
      <div className="rola">
        <ol>
          {EVAPORADORES_NOMES.map((nome) => {
            const i = ativos.indexOf(nome);
            if (i < 0)
              return (
                <li key={nome} className="parado">
                  <Peca id="corpo" />
                  <strong>{nome}</strong>
                  <span>Parado</span>
                </li>
              );
            const sangria = ler("Lista de Sangrias em cada efeito (kg/h)", i);
            return (
              <li key={nome}>
                <Selo tipo={distribuicaoVapor[nome]} />
                <span>entra {numero(ler("Lista Vapor Entrada por Efeito (kg/h)", i), 1)} t/h</span>
                <Peca id="corpo" />
                <strong>{nome}</strong>
                <span>{numero(ler("Brix Efeitos (º)", i + 1), 1)} °Bx</span>
                <span>{sangria > 0 ? `sangria ${numero(sangria, 1)} t/h` : "sem sangria"}</span>
                <span>sai {numero(ler("Lista de Vapores Gerados (kg/h)", i), 1)} t/h</span>
                <Selo tipo={i === ultimo ? "Condensado" : `V${i + 1}`} />
              </li>
            );
          })}
        </ol>
      </div>
      <ul className="rotas">
        {vapores
          .filter((vapor) => quemRecebe(vapor).length)
          .map((vapor) => (
            <li key={vapor}>
              <Selo tipo={vapor} /> vai para {quemRecebe(vapor).join(", ")}
            </li>
          ))}
        <li>
          <Selo tipo="Condensado" /> de {ativos[ultimo]} vai para o barométrico
        </li>
      </ul>
    </section>
  );
}
