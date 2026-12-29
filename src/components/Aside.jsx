import Menu_Itens from "../Routes/Menu_Itens";
import Button from "./Button";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { sair } from "../services/conta";

export default function Sidebar() {
  const { perfil, vinculo, professor, admin, usuario } = useAuth();
  const papel = admin
    ? "Administrador"
    : professor
      ? "Professor"
      : vinculo.pedido === "pedido"
        ? "Professor, aguardando aprovação"
        : "Estudante" + (perfil.semestre ? `, ${perfil.semestre}º semestre` : "");
  const curso = [perfil.curso, perfil.ies].filter(Boolean).join(", ");

  return (
    <aside className="flex flex-col bg-white h-screen w-[20%] p-6 shadow-md sticky top-0">
      {/* Header - fixo no topo */}
      <div className="shrink-0">
        <img
          src="/img/Logo_Usina.png"
          alt="SimPAA"
          className="mb-4"
        />
        <div className="linha-horizontal w-full h-px bg-gray-300 my-4"></div>
      </div>

      {/* Informações do usuário */}
      <div className="shrink-0 mb-6">
        <div className="info-login text-sm text-gray-700 w-full bg-gray-200 rounded-2xl shadow p-4 font-bold">
          <div className="break-words">{perfil.nome}</div>
          <div className="font-normal">{papel}</div>
          {curso && <div className="font-normal break-words">{curso}</div>}
          <div className="break-all font-normal">{usuario.email}</div>
        </div>
      </div>

      {/* Área do menu com altura flexível e scroll se necessário */}
      <div className="flex-1 overflow-y-auto">
        <Menu_Itens />
      </div>

      {/* Logout - sempre fixo no final */}
      <div className="shrink-0 mt-auto pt-4 text-[14px]">
        <Button icon={<LogOut size={20} />} onClick={() => sair()}>
          Sair
        </Button>
      </div>
    </aside>
  );
}
