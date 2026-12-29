import { useState, useEffect } from "react";
import {
  Home,
  BarChart,
  FileText,
  Route,
  ChartPie,
  Lollipop,
  TrendingUp,
  LibraryBig,
  Zap,
  Droplets,
} from "lucide-react";
import Menu_Button from "../components/Menu_Button";
import { useNavigate, useLocation } from "react-router-dom";

export default function SidebarMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const [userArea, setUserArea] = useState("");

  // Carrega a área do usuário do sessionStorage ao inicializar
  useEffect(() => {
    const usuarioLogado = sessionStorage.getItem("usuarioLogado");
    if (usuarioLogado) {
      try {
        const userData = JSON.parse(usuarioLogado);
        const area = userData.area || "";
        setUserArea(area);
      } catch {
        // Erro ao processar dados do usuário
      }
    }
  }, []);

  // Menu base com todas as opções
  const allMenuOptions = [
    {
      id: "home",
      label: "Início",
      icon: Home,
      path: "/home/inicio",
      areas: [
        "Fábrica de Açúcar",
        "Caldeira",
        "Destilaria",
        "Planejamento e Controle de Produção",
      ],
    },
    {
      id: "PrevAcucar",
      label: "Previsibilidade de Produção",
      icon: TrendingUp,
      path: "/home/previsibilidade-acucar",
      areas: ["Fábrica de Açúcar"],
    },
    {
      id: "PrevVap",
      label: "Previsibilidade de Vapor",
      icon: TrendingUp,
      path: "/home/previsibilidade-vapor",
      areas: ["Caldeira"],
    },
    {
      id: "prevDest",
      label: "Previsibilidade de Álcool",
      icon: TrendingUp,
      path: "/home/previsibilidade-destilaria",
      areas: ["Destilaria"],
    },
    {
      id: "oscilMix",
      label: "Oscilação de Mix",
      icon: ChartPie,
      path: "/home/oscilacao-mix",
      areas: ["Planejamento e Controle de Produção"],
    },
    {
      id: "planSafra",
      label: "Planejamento de Safra",
      icon: BarChart,
      path: "/home/planejamento-safra",
      areas: ["Planejamento e Controle de Produção"],
    },
  ];

  // Filtra as opções do menu baseado na área do usuário
  const menuOptions = allMenuOptions.filter((option) =>
    option.areas.includes(userArea),
  );

  const handleNavigation = (pageId, path) => {
    navigate(path);
  };

  return (
    <div>
      <nav className="mt-2">
        {menuOptions.map((option) => {
          const IconComponent = option.icon;
          const isActive = location.pathname === option.path;

          return (
            <Menu_Button
              key={option.id}
              onClick={() => handleNavigation(option.id, option.path)}
              icon={<IconComponent size={20} />}
              className={`mt-2 ${isActive ? "bg-gray-200 text-gray-800" : ""}`}
            >
              {option.label}
            </Menu_Button>
          );
        })}
      </nav>
    </div>
  );
}
