import { numero } from "../utils/numero";

// [campo, nome, casas, sentido]: 1 quanto mais, melhor; -1 quanto menos, melhor
const COLUNAS = [
  ["sacas", "Açúcar (sacas/dia)", 0, 1],
  ["alcool", "Etanol (m³/dia)", 2, 1],
  ["melFinal", "Mel final (t/h)", 2, 0],
  ["vaporVE", "Vapor VE (t/h)", 2, -1],
];
const DICA = { 1: "maior é melhor", "-1": "menor é melhor" };

// Do vermelho (0) ao verde (1)
const calor = (nota) => `hsla(${Math.round(nota * 120)}, 70%, 88%, 0.9)`;

/** Os 21 pontos, com um mapa de calor em cada coluna. */
export default function TabelaDoMix({ pontos, visto }) {
  const corDe = (valor, campo, sentido) => {
    const valores = pontos.map((p) => p[campo]);
    const [menor, maior] = [Math.min(...valores), Math.max(...valores)];
    if (!sentido || menor === maior) return undefined;
    const parte = (valor - menor) / (maior - menor);
    return calor(sentido > 0 ? parte : 1 - parte);
  };

  return (
    <section className="folha tabela cabe">
      <table>
        <thead>
          <tr>
            <th scope="col">Mix (%)</th>
            {COLUNAS.map(([campo, nome, , sentido]) => (
              <th key={campo} scope="col">
                {nome}
                {sentido !== 0 && <small>{DICA[sentido]}</small>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pontos.map((p) => (
            <tr key={p.mix} className={p.mix === visto ? "visto" : undefined}>
              <th scope="row">{p.mix}%</th>
              {COLUNAS.map(([campo, , casas, sentido]) => (
                <td key={campo} style={{ background: corDe(p[campo], campo, sentido) }}>
                  {numero(p[campo], casas)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="legenda">
        Legenda: <i style={{ background: calor(0) }}>pior</i>
        <i style={{ background: calor(0.5) }}>intermediário</i>
        <i style={{ background: calor(1) }}>melhor</i>
      </p>
    </section>
  );
}
