import {
  Home,
  BarChart,
  ChartPie,
  TrendingUp,
  Users,
  ClipboardCheck,
  UserRound,
} from "lucide-react";
import Menu_Button from "../components/Menu_Button";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";

// O simulador é de todos; soProfessor e soAdmin aparecem só para eles
const OPCOES = [
  { label: "Início", icon: Home, path: "/home/inicio" },
  { label: "Previsibilidade de Produção", icon: TrendingUp, path: "/home/previsibilidade-acucar" },
  { label: "Previsibilidade de Vapor", icon: TrendingUp, path: "/home/previsibilidade-vapor" },
  { label: "Previsibilidade de Álcool", icon: TrendingUp, path: "/home/previsibilidade-destilaria" },
  { label: "Oscilação de Mix", icon: ChartPie, path: "/home/oscilacao-mix" },
  { label: "Planejamento de Safra", icon: BarChart, path: "/home/planejamento-safra" },
  { label: "Minha Turma", icon: Users, path: "/home/turma", soProfessor: true },
  { label: "Pedidos de Professores", icon: ClipboardCheck, path: "/home/pedidos", soAdmin: true },
  { label: "Minha Conta", icon: UserRound, path: "/home/conta" },
];

export default function SidebarMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const { professor, admin } = useAuth();

  const menuOptions = OPCOES.filter(
    (o) => (!o.soProfessor || professor) && (!o.soAdmin || admin),
  );

  return (
    <nav className="mt-2">
      {menuOptions.map((option) => {
        const IconComponent = option.icon;
        const isActive = location.pathname === option.path;

        return (
          <Menu_Button
            key={option.path}
            onClick={() => navigate(option.path)}
            icon={<IconComponent size={20} />}
            className={`mt-2 ${isActive ? "bg-gray-200 text-gray-800" : ""}`}
          >
            {option.label}
          </Menu_Button>
        );
      })}
    </nav>
  );
}
