import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { USINA_BASE } from "../calculos/cenarioBase";
import { caldoEquivalente } from "../calculos/usina";
import { GRUPOS } from "../usina/formulario";
import { useFocoNoErro } from "../hooks/useFocoNoErro";
import GruposDeCampos from "./GruposDeCampos";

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
  const formulario = useFocoNoErro(erro);
  const mudar = (parte) => aoMudar({ ...dados, ...parte });

  const enviar = (e) => {
    e.preventDefault();
    try {
      setErro(null);
      aoCalcular(dados);
    } catch (falha) {
      setErro(falha);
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
        <form ref={formulario} id={id} className="formulario" noValidate onSubmit={enviar}>
          <GruposDeCampos
            grupos={grupos}
            dados={dados}
            extras={extras}
            invalido={erro?.campo}
            aoMudar={mudar}
          />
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
            <div className="enviar">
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
            </div>
          </footer>
        </form>
      )}
    </section>
  );
}
