import {
  House,
  ChartColumn,
  ChartPie,
  Factory,
  Users,
  ClipboardCheck,
} from "lucide-react";

// As telas do menu. `curto` é o nome na barra do celular, onde só cabem as do
// simulador: as outras ficam no círculo com as iniciais (MenuDaConta.jsx).
// soProfessor e soAdmin aparecem só para eles.
const OPCOES = [
  { label: "Início", curto: "Início", icon: House, path: "/home/inicio" },
  { label: "Simulação da Usina", curto: "Usina", icon: Factory, path: "/home/simulacao" },
  { label: "Oscilação de Mix", curto: "Mix", icon: ChartPie, path: "/home/oscilacao-mix" },
  { label: "Planejamento de Safra", curto: "Safra", icon: ChartColumn, path: "/home/planejamento-safra" },
  { label: "Minha Turma", icon: Users, path: "/home/turma", soProfessor: true },
  { label: "Pedidos de Professores", icon: ClipboardCheck, path: "/home/pedidos", soAdmin: true },
];

export const opcoesDe = ({ professor, admin }) =>
  OPCOES.filter((o) => (!o.soProfessor || professor) && (!o.soAdmin || admin));
