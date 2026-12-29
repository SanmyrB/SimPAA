import { Link } from "react-router-dom";
import Menu_Itens from "../Routes/Menu_Itens";
import Ajudas from "./Ajudas";
import LinksLegais from "./LinksLegais";

/**
 * Marca, telas, ajudas e, no pé, o canavial com os links legais. No celular
 * ficam só a marca, no topo, e as telas, numa barra embaixo.
 */
export default function Sidebar(ajudas) {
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
      <Ajudas {...ajudas} />

      <div className="canavial" aria-hidden="true" />
      <LinksLegais />
    </aside>
  );
}
