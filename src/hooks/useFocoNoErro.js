import { useEffect, useRef } from "react";

/** Referência para o formulário: a cada erro novo, o cursor vai para o campo dele. */
export function useFocoNoErro(erro) {
  const formulario = useRef(null);
  useEffect(() => {
    // Depois do desenho, porque o grupo do campo pode estar fechado no celular
    if (erro?.campo) formulario.current?.elements[erro.campo]?.focus();
  }, [erro]);
  return formulario;
}
