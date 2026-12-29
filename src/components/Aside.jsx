import { Link } from "react-router-dom";
import { CircleHelp } from "lucide-react";
import Menu_Itens from "../Routes/Menu_Itens";
import LinksLegais from "./LinksLegais";

/** Marca, telas, tutorial e, no pé, o canavial com os links legais. */
export default function Sidebar({ aoAbrirTutorial }) {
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

      <button type="button" className="ajuda" onClick={aoAbrirTutorial}>
        <CircleHelp size={18} aria-hidden="true" />
        Como usar esta tela
      </button>

      <div className="canavial" aria-hidden="true" />
      <LinksLegais />
    </aside>
  );
}
