import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useCelular } from "../hooks/useCelular";

/**
 * Grupo de campos. No celular o nome abre e fecha o grupo, e um campo com erro
 * o mantém aberto. No computador fica sempre aberto.
 */
export default function Grupo({ nome, metade, comecaAberto = false, comErro, children }) {
  const id = useId();
  const celular = useCelular();
  const [aberto, setAberto] = useState(comecaAberto);
  const visivel = !celular || aberto || comErro;

  return (
    <fieldset className={`grupo ${metade ? "metade" : ""}`}>
      <legend>
        {celular ? (
          <button
            type="button"
            aria-expanded={visivel}
            aria-controls={id}
            onClick={() => setAberto(!visivel)}
          >
            {nome}
            <ChevronDown size={20} aria-hidden="true" />
          </button>
        ) : (
          nome
        )}
      </legend>
      <div id={id} hidden={!visivel}>
        {children}
      </div>
    </fieldset>
  );
}
