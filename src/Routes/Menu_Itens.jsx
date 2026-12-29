import {
  House,
  ChartColumn,
  ChartPie,
  Factory,
  Users,
  ClipboardCheck,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/useAuth";

// O simulador é de todos; soProfessor e soAdmin aparecem só para eles.
// A conta abre pelo círculo com as iniciais (MenuDaConta.jsx).
const OPCOES = [
  { label: "Início", icon: House, path: "/home/inicio" },
  { label: "Simulação da Usina", icon: Factory, path: "/home/simulacao" },
  { label: "Oscilação de Mix", icon: ChartPie, path: "/home/oscilacao-mix" },
  { label: "Planejamento de Safra", icon: ChartColumn, path: "/home/planejamento-safra" },
  { label: "Minha Turma", icon: Users, path: "/home/turma", soProfessor: true },
  { label: "Pedidos de Professores", icon: ClipboardCheck, path: "/home/pedidos", soAdmin: true },
];

export default function SidebarMenu() {
  const { professor, admin } = useAuth();
  const visiveis = OPCOES.filter(
    (o) => (!o.soProfessor || professor) && (!o.soAdmin || admin),
  );

  return (
    <nav aria-label="Telas">
      {visiveis.map((o) => (
        <NavLink key={o.path} to={o.path}>
          <o.icon size={20} aria-hidden="true" />
          {o.label}
        </NavLink>
      ))}
    </nav>
  );
}
