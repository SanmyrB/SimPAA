import { Link } from "react-router-dom";
import { LogOut } from "lucide-react";
import Menu_Itens from "../Routes/Menu_Itens";
import { useAuth } from "../context/useAuth";
import { sair } from "../services/conta";

const iniciais = (nome = "") => {
  const partes = nome.trim().split(/\s+/);
  const ultimo = partes.length > 1 ? partes.at(-1) : "";
  return ((partes[0]?.[0] ?? "") + (ultimo[0] ?? "")).toUpperCase();
};

export default function Sidebar() {
  const { perfil, vinculo, professor, admin } = useAuth();
  const papel = admin
    ? "Administrador"
    : professor
      ? "Professor"
      : vinculo.pedido === "pedido"
        ? "Professor, aguardando aprovação"
        : "Estudante" + (perfil.semestre ? `, ${perfil.semestre}º semestre` : "");
  const curso = [perfil.curso, perfil.ies].filter(Boolean).join(", ");

  return (
    <aside className="menu">
      <Link to="/home/inicio" className="assina">
        <img src="/img/marca.svg" alt="" />
        <span>
          <b>SimPAA</b>
          <small>Simulador de Produção de Açúcar e Álcool</small>
        </span>
      </Link>

      <Link to="/home/conta" className="quem">
        <i aria-hidden="true">{iniciais(perfil.nome)}</i>
        <span>
          <b>{perfil.nome}</b>
          <span>{papel}</span>
          {curso && <span>{curso}</span>}
          <span className="ver">Ver e editar perfil</span>
        </span>
      </Link>

      <Menu_Itens />

      <button type="button" className="sair" onClick={() => sair()}>
        <LogOut size={20} aria-hidden="true" />
        Sair
      </button>
    </aside>
  );
}
