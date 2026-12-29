import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { ultimoErro } from "../services/registroDeErros";
import { EMAIL_DE_CONTATO } from "../utils/legal";
import { descreverNavegador, VERSAO_DO_SITE } from "../utils/registroDeErros";
import { montarRelato, TIPOS_DE_RELATO } from "../utils/relato";

/** Janela "Problema ou sugestão". Só é montada enquanto está aberta. */
export default function RelatarProblema({ aoFechar }) {
  const janela = useRef(null);
  const [tipo, setTipo] = useState(TIPOS_DE_RELATO[0]);
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  useEffect(() => {
    janela.current.showModal();
  }, []);

  const usar = async (e) => {
    e.preventDefault();
    const caminho = e.nativeEvent.submitter?.value ?? "gmail";
    const titulo = document.querySelector("main h1")?.textContent ?? "";
    const relato = montarRelato({
      para: EMAIL_DE_CONTATO,
      tipo,
      texto,
      tela: `${titulo} (${location.pathname})`,
      navegador: descreverNavegador(navigator.userAgent),
      versao: VERSAO_DO_SITE,
      erro: ultimoErro(),
    });
    if (caminho === "copiar") {
      try {
        await navigator.clipboard.writeText(relato.copia);
        setAviso("Mensagem copiada. Cole num e-mail novo e envie.");
      } catch {
        setAviso(`Não deu para copiar. Escreva para ${EMAIL_DE_CONTATO}.`);
      }
      return;
    }
    if (caminho === "gmail") window.open(relato.gmail, "_blank", "noopener");
    else location.href = relato.programa;
    setAviso("Falta um passo: enviar a mensagem no seu e-mail.");
  };

  return (
    <dialog
      ref={janela}
      className="quem-faz relato"
      aria-labelledby="relato"
      onClose={aoFechar}
    >
      <form onSubmit={usar}>
        <header>
          <h2 id="relato">Problema ou sugestão</h2>
          <button type="button" aria-label="Fechar" onClick={() => janela.current.close()}>
            <X size={22} aria-hidden="true" />
          </button>
        </header>

        <fieldset>
          <legend>O que você quer contar?</legend>
          {TIPOS_DE_RELATO.map((t) => (
            <label key={t}>
              <input type="radio" name="tipo" checked={tipo === t} onChange={() => setTipo(t)} />
              {t}
            </label>
          ))}
        </fieldset>

        <label htmlFor="relato-texto">
          {tipo === "Problema" ? "O que aconteceu, e o que você esperava?" : "O que você mudaria?"}
        </label>
        <textarea
          id="relato-texto"
          name="relato"
          rows={6}
          maxLength={1000}
          required
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <p>
          A mensagem vai do seu e-mail, junto com a tela, a data, o navegador e a
          versão do site. Não escreva a sua senha.
        </p>

        <div className="envios">
          <button value="gmail">Abrir no Gmail</button>
          <button value="programa">Usar outro e-mail</button>
          <button value="copiar">Copiar mensagem</button>
        </div>
        <p role="status">{aviso}</p>
      </form>
    </dialog>
  );
}
