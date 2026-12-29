import { useSyncExternalStore } from "react";

const CELULAR = "(max-width: 760px)"; // a mesma largura do simulador.css

const ouvir = (avisar) => {
  const tela = matchMedia(CELULAR);
  tela.addEventListener("change", avisar);
  return () => tela.removeEventListener("change", avisar);
};

/** Diz se a tela é de celular, e avisa quando a largura muda. */
export const useCelular = () =>
  useSyncExternalStore(ouvir, () => matchMedia(CELULAR).matches, () => false);
