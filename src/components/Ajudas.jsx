import { CircleHelp, MessageSquareWarning } from "lucide-react";
import { EMAIL_DE_CONTATO } from "../utils/legal";

/** Tutorial e relato: no menu lateral e, no celular, dentro do círculo da conta. */
export default function Ajudas({ aoAbrirTutorial, aoRelatar }) {
  return (
    <div className="ajudas">
      <button type="button" className="ajuda" onClick={aoAbrirTutorial}>
        <CircleHelp size={18} aria-hidden="true" />
        Como usar esta tela
      </button>
      {EMAIL_DE_CONTATO && (
        <button type="button" className="ajuda" onClick={aoRelatar}>
          <MessageSquareWarning size={18} aria-hidden="true" />
          Problema ou sugestão
        </button>
      )}
    </div>
  );
}
