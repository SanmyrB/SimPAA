import { useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import QuemFaz from "./QuemFaz";
import "../legal.css";

/** Termos, Privacidade e Quem faz: no pé da entrada, do menu e dos dois textos. */
export default function LinksLegais() {
  const [vendo, setVendo] = useState(false);
  return (
    <>
      <div className="links-legais">
        <button type="button" onClick={() => setVendo(true)}>
          Quem faz
        </button>
        <Link to="/termos">Termos</Link>
        <Link to="/privacidade">Privacidade</Link>
      </div>
      {/* Fora da tela atual, para não herdar o estilo dela */}
      {vendo && createPortal(<QuemFaz aoFechar={() => setVendo(false)} />, document.body)}
    </>
  );
}
