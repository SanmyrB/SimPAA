import { numero } from "../utils/numero";
import { TOTAIS } from "../usina/safra";

const Linha = ({ nome, valores, className }) => {
  const balanco = valores.vaporGerado - valores.vaporVE;
  return (
    <tr className={className}>
      <th scope="row">{nome}</th>
      {TOTAIS.map(([campo]) => (
        <td key={campo}>{numero(valores[campo], 0)}</td>
      ))}
      <td className={balanco < 0 ? "falta" : "sobra"}>
        {balanco < 0 ? "" : "+"}
        {numero(balanco, 0)}
      </td>
    </tr>
  );
};

export default function TabelaDaSafra({ mensal, totais }) {
  return (
    <section className="folha tabela presa">
      <table>
        <thead>
          <tr>
            <th scope="col">Mês</th>
            {TOTAIS.map(([campo, nome, unidade]) => (
              <th key={campo} scope="col">
                {nome} ({unidade})
              </th>
            ))}
            <th scope="col">Balanço (t)</th>
          </tr>
        </thead>
        <tbody>
          {mensal.map((m) => (
            <Linha key={m.mes} nome={m.mes} valores={m} />
          ))}
          <Linha className="total" nome="Total da safra" valores={totais} />
        </tbody>
      </table>
      <p className="apoio">
        O balanço é o vapor gerado menos o vapor VE dos evaporadores. O vapor das
        colunas de destilação e dos cozedores não entra.
      </p>
    </section>
  );
}
