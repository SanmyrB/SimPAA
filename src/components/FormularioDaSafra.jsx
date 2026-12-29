import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { SAFRA_BASE } from "../calculos/cenarioBase";
import { FAIXAS, GRUPO_DA_META, GRUPOS_DA_SAFRA, PERIODOS } from "../usina/safra";
import { useFocoNoErro } from "../hooks/useFocoNoErro";
import Grupo from "./Grupo";
import GruposDeCampos from "./GruposDeCampos";

const LIMITES = [["min", "mín.", "mínimo"], ["max", "máx.", "máximo"]];

/** Dados da safra: meta, faixas do sorteio e parâmetros fixos. */
export default function FormularioDaSafra({
  dados,
  erro,
  aberto,
  calculada,
  simulando,
  aoMudar,
  aoAbrir,
  aoCancelar,
  aoGerar,
}) {
  const id = useId();
  const formulario = useFocoNoErro(erro);
  const mudar = (parte) => aoMudar({ ...dados, ...parte });
  const mudarFixos = (parte) => mudar({ fixos: { ...dados.fixos, ...parte } });
  const mudarFaixa = (campo, parte) =>
    mudar({ faixas: { ...dados.faixas, [campo]: { ...dados.faixas[campo], ...parte } } });

  const enviar = (e) => {
    e.preventDefault();
    aoGerar(dados);
  };

  const [moenda, ...demais] = GRUPOS_DA_SAFRA;
  return (
    <section>
      <button
        type="button"
        className="abrir"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => aoAbrir(!aberto)}
      >
        {calculada ? "Alterar os parâmetros da safra" : "Parâmetros da safra"}
        <ChevronDown size={22} aria-hidden="true" />
      </button>
      {aberto && (
        <form ref={formulario} id={id} className="formulario" noValidate onSubmit={enviar}>
          <GruposDeCampos
            grupos={[GRUPO_DA_META]}
            dados={dados}
            invalido={erro?.campo}
            aoMudar={mudar}
          />
          <GruposDeCampos
            grupos={[moenda]}
            fechados
            dados={dados.fixos}
            invalido={erro?.campo}
            aoMudar={mudarFixos}
          />

          <Grupo
            nome="Faixas operacionais"
            comErro={FAIXAS.some(([campo]) => erro?.campo?.startsWith(`${campo}.`))}
          >
            <div className="campos faixas">
              {FAIXAS.map(([campo, nome, unidade]) => (
                <div key={campo} className="faixa campo" role="group" aria-label={nome}>
                  <span>
                    {nome} ({unidade})
                  </span>
                  {LIMITES.map(([limite, curto, inteiro]) => (
                    <span key={limite} className="caixa">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min="0"
                        name={`${campo}.${limite}`}
                        aria-label={`${nome}, ${inteiro}`}
                        aria-invalid={erro?.campo === `${campo}.${limite}`}
                        value={dados.faixas[campo][limite]}
                        onChange={(e) => mudarFaixa(campo, { [limite]: e.target.value })}
                      />
                      <i>{curto}</i>
                    </span>
                  ))}
                </div>
              ))}
              <p className="apoio">
                O Brix e a Pol do caldo sobem e descem juntos. A Pol do xarope sai
                deles.
              </p>
            </div>
            <div className="periodos">
              {PERIODOS.map(([nome, ...regras]) => (
                <div key={nome}>
                  <strong>{nome}</strong>
                  {regras.map((regra) => (
                    <p key={regra}>{regra}</p>
                  ))}
                </div>
              ))}
            </div>
          </Grupo>

          <GruposDeCampos
            grupos={demais}
            fechados
            dados={dados.fixos}
            invalido={erro?.campo}
            aoMudar={mudarFixos}
          />

          {erro && (
            <p className="erro" role="alert">
              {erro.message}
            </p>
          )}
          <footer>
            <button type="button" className="texto" onClick={() => aoMudar(SAFRA_BASE)}>
              Voltar ao cenário base
            </button>
            <div className="enviar">
              {calculada && (
                <button type="button" className="acao clara" onClick={aoCancelar}>
                  Cancelar
                </button>
              )}
              <button className="acao" disabled={simulando}>
                Gerar safra (210 dias)
              </button>
            </div>
          </footer>
        </form>
      )}
    </section>
  );
}
