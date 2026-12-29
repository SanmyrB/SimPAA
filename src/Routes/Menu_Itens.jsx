import { NavLink } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { opcoesDe } from "./opcoes";

export default function SidebarMenu() {
  return (
    <nav aria-label="Telas">
      {opcoesDe(useAuth()).map((o) => (
        <NavLink key={o.path} to={o.path} className={o.curto ? "" : "so-computador"}>
          <o.icon size={20} aria-hidden="true" />
          <span className="so-computador">{o.label}</span>
          {o.curto && <span className="so-celular">{o.curto}</span>}
        </NavLink>
      ))}
    </nav>
  );
}
