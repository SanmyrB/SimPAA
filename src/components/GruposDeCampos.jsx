import { EVAPORADORES_NOMES } from "../calculos/simulacao";
import { camposAtivos, FLUIDOS, VAPORES } from "../usina/formulario";
import Campo from "./Campo";
import Grupo from "./Grupo";

const Escolha = ({ nome, opcoes, ...props }) => (
  <label className="campo">
    <span>{nome}</span>
    <select {...props}>
      {opcoes.map(([valor, texto]) => (
        <option key={valor} value={valor}>
          {texto}
        </option>
      ))}
    </select>
  </label>
);

/**
 * Os grupos de campos de um formulário. `extras` traz o que vai antes dos campos
 * de um grupo, pelo id dele, e `invalido` é o nome do campo com erro. No celular,
 * só o primeiro começa aberto, ou nenhum com `fechados`.
 */
export default function GruposDeCampos({ grupos, dados, extras = {}, invalido, fechados, aoMudar }) {
  const ligar = (campo) => ({
    name: campo,
    value: dados[campo],
    onChange: (e) => aoMudar({ [campo]: e.target.value }),
  });

  return grupos.map((grupo, i) => (
    <Grupo
      key={grupo.id}
      nome={grupo.nome}
      metade={grupo.metade}
      comecaAberto={i === 0 && !fechados}
      comErro={camposAtivos(grupo, dados).some(([campo]) => campo === invalido)}
    >
      <div className="campos" style={{ "--colunas": grupo.colunas }}>
        {extras[grupo.id]}
        {grupo.id === "aquecimento" && (
          <Escolha nome="Fluido quente" opcoes={FLUIDOS} {...ligar("fluidoRegeneradores")} />
        )}
        {camposAtivos(grupo, dados).map(([campo, nome, unidade]) => (
          <Campo
            key={campo}
            nome={nome}
            unidade={unidade}
            aria-invalid={invalido === campo}
            {...ligar(campo)}
          />
        ))}
      </div>
      {grupo.dica && <p className="apoio dica">{grupo.dica}</p>}
      {grupo.vapores && (
        <fieldset className="vapores">
          <legend>Vapor de cada evaporador</legend>
          <div className="campos">
            {EVAPORADORES_NOMES.map((nome, i) => (
              <Escolha
                key={nome}
                nome={nome}
                opcoes={VAPORES.map((v) => [v, v])}
                {...ligar(`${grupo.vapores}${i + 1}`)}
              />
            ))}
          </div>
        </fieldset>
      )}
    </Grupo>
  ));
}
