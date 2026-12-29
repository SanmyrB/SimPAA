import { useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { CircleHelp, MessageSquareWarning } from "lucide-react";
import Menu_Itens from "../Routes/Menu_Itens";
import { EMAIL_DE_CONTATO } from "../utils/legal";
import LinksLegais from "./LinksLegais";
import RelatarProblema from "./RelatarProblema";

/** Marca, telas, tutorial, relato de problema e, no pé, o canavial com os links legais. */
export default function Sidebar({ aoAbrirTutorial }) {
  const [relatando, setRelatando] = useState(false);
  return (
    <aside className="menu">
      <Link to="/home/inicio" className="assina">
        <img src="/img/marca.svg" alt="" />
        <span>
          <b>SimPAA</b>
          <small>Simulador de Produção de Açúcar e Álcool</small>
        </span>
      </Link>

      <Menu_Itens />

      <div className="ajudas">
        <button type="button" className="ajuda" onClick={aoAbrirTutorial}>
          <CircleHelp size={18} aria-hidden="true" />
          Como usar esta tela
        </button>
        {EMAIL_DE_CONTATO && (
          <button type="button" className="ajuda" onClick={() => setRelatando(true)}>
            <MessageSquareWarning size={18} aria-hidden="true" />
            Problema ou sugestão
          </button>
        )}
      </div>

      <div className="canavial" aria-hidden="true" />
      <LinksLegais />
      {relatando &&
        createPortal(<RelatarProblema aoFechar={() => setRelatando(false)} />, document.body)}
    </aside>
  );
}
