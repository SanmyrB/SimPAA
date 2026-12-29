import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { LogOut, UserRound } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { opcoesDe } from "../Routes/opcoes";
import { sair } from "../services/conta";
import Ajudas from "./Ajudas";

const iniciais = (nome = "") => {
  const partes = nome.trim().split(/\s+/);
  const ultimo = partes.length > 1 ? partes.at(-1) : "";
  return ((partes[0]?.[0] ?? "") + (ultimo[0] ?? "")).toUpperCase();
};

/**
 * Círculo com as iniciais, no canto direito: abre os dados da pessoa, o perfil e
 * o Sair. No celular, também as telas que não cabem na barra e as ajudas.
 */
export default function MenuDaConta({ aoAbrirTutorial, aoRelatar }) {
  const { perfil, vinculo, professor, admin } = useAuth();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);
  const botao = useRef(null);

  // Fecha com Esc, com um clique fora ou quando o foco sai dele
  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => !caixa.current.contains(e.target) && setAberto(false);
    const tecla = (e) => {
      if (e.key !== "Escape") return;
      setAberto(false);
      botao.current.focus();
    };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("focusin", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("focusin", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberto]);

  const papel = admin
    ? "Administrador"
    : professor
      ? "Professor"
      : vinculo.pedido === "pedido"
        ? "Professor, aguardando aprovação"
        : "Estudante" + (perfil.semestre ? `, ${perfil.semestre}º semestre` : "");
  const curso = [perfil.curso, perfil.ies].filter(Boolean).join(", ");

  return (
    <div ref={caixa} className="menu-da-conta">
      <button
        ref={botao}
        type="button"
        className="avatar"
        aria-label="Sua conta"
        aria-expanded={aberto}
        onClick={() => setAberto(!aberto)}
      >
        {iniciais(perfil.nome) || <UserRound size={18} aria-hidden="true" />}
      </button>
      {aberto && (
        <div className="opcoes">
          <p>
            <strong>{perfil.nome}</strong>
            <span>{papel}</span>
            {curso && <span>{curso}</span>}
          </p>
          <Link to="/home/conta" className="quem" onClick={() => setAberto(false)}>
            <UserRound size={18} aria-hidden="true" />
            Ver e editar perfil
          </Link>
          <div className="so-celular">
            {opcoesDe({ professor, admin })
              .filter((o) => !o.curto)
              .map((o) => (
                <Link key={o.path} to={o.path} className="quem" onClick={() => setAberto(false)}>
                  <o.icon size={18} aria-hidden="true" />
                  {o.label}
                </Link>
              ))}
            <Ajudas
              aoAbrirTutorial={() => {
                setAberto(false);
                aoAbrirTutorial();
              }}
              aoRelatar={() => {
                setAberto(false);
                aoRelatar();
              }}
            />
          </div>
          <button type="button" className="sair" onClick={() => sair()}>
            <LogOut size={18} aria-hidden="true" />
            Sair
          </button>
        </div>
      )}
    </div>
  );
}
