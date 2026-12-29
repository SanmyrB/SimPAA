import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { USINA_BASE } from "../calculos/cenarioBase";
import { EVAPORADORES_NOMES } from "../calculos/simulacao";
import { caldoEquivalente } from "../calculos/usina";
import { camposAtivos, FLUIDOS, GRUPOS, VAPORES } from "../usina/formulario";

const Campo = ({ nome, unidade, ...props }) => (
  <label className="campo">
    <span>{nome}</span>
    <span className="caixa">
      <input type="number" step="any" min="0" {...props} />
      <i>{unidade}</i>
    </span>
  </label>
);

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
 * Dados de entrada da usina, ou só dos `grupos` pedidos. `aoCalcular` recebe os dados e lança um
 * erro se eles não servem; com `campo` no erro, o cursor vai para ele.
 */
export default function FormularioDaUsina({
  dados,
  grupos = GRUPOS,
  botao = "Calcular produção",
  aberto,
  calculada,
  aoMudar,
  aoAbrir,
  aoCancelar,
  aoCalcular,
}) {
  const id = useId();
  const [erro, setErro] = useState(null);
  const mudar = (parte) => aoMudar({ ...dados, ...parte });
  const ligar = (campo) => ({
    name: campo,
    value: dados[campo],
    onChange: (e) => mudar({ [campo]: e.target.value }),
  });

  const enviar = (e) => {
    e.preventDefault();
    try {
      setErro(null);
      aoCalcular(dados);
    } catch (falha) {
      setErro(falha);
      e.target.elements[falha.campo]?.focus();
    }
  };

  const porMix = dados.modoEntradaFabrica === "mix";
  const extras = {
    mix: (
      <div className="alternar" role="group" aria-label="Como informar o caldo">
        {[["vazao", "Vazão (m³/h)"], ["mix", "Mix (%)"]].map(([modo, texto]) => (
          <button
            key={modo}
            type="button"
            aria-pressed={porMix === (modo === "mix")}
            onClick={() => mudar({ modoEntradaFabrica: modo, ...caldoEquivalente(dados) })}
          >
            {texto}
          </button>
        ))}
      </div>
    ),
    aquecimento: (
      <Escolha nome="Fluido quente" opcoes={FLUIDOS} {...ligar("fluidoRegeneradores")} />
    ),
  };

  return (
    <section>
      <button
        type="button"
        className="abrir"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => aoAbrir(!aberto)}
      >
        {calculada ? "Alterar os dados de produção" : "Dados de produção"}
        <ChevronDown size={22} aria-hidden="true" />
      </button>
      {aberto && (
        <form id={id} className="formulario" noValidate onSubmit={enviar}>
          {grupos.map((grupo) => (
            <fieldset key={grupo.id} className={grupo.metade ? "metade" : ""}>
              <legend>{grupo.nome}</legend>
              <div className="campos" style={{ "--colunas": grupo.colunas }}>
                {extras[grupo.id]}
                {camposAtivos(grupo, dados).map(([campo, nome, unidade]) => (
                  <Campo
                    key={campo}
                    nome={nome}
                    unidade={unidade}
                    aria-invalid={erro?.campo === campo}
                    {...ligar(campo)}
                  />
                ))}
              </div>
              {grupo.id === "evaporadores" && (
                <fieldset className="vapores">
                  <legend>Vapor de cada evaporador</legend>
                  <div className="campos">
                    {EVAPORADORES_NOMES.map((nome, i) => (
                      <Escolha
                        key={nome}
                        nome={nome}
                        opcoes={VAPORES.map((v) => [v, v])}
                        {...ligar(`seqEvaporador${i + 1}`)}
                      />
                    ))}
                  </div>
                </fieldset>
              )}
            </fieldset>
          ))}
          {erro && (
            <p className="erro" role="alert">
              {erro.message}
            </p>
          )}
          <footer>
            <button
              type="button"
              className="texto"
              onClick={() => {
                setErro(null);
                aoMudar(USINA_BASE);
              }}
            >
              Voltar ao cenário base
            </button>
            {calculada && (
              <button
                type="button"
                className="acao clara"
                onClick={() => {
                  setErro(null);
                  aoCancelar();
                }}
              >
                Cancelar
              </button>
            )}
            <button className="acao">{botao}</button>
          </footer>
        </form>
      )}
    </section>
  );
}
