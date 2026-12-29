import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AUTOR, dataDaVersao, EMAIL_DE_CONTATO } from "../utils/legal";
import LinksLegais from "./LinksLegais";

/** Moldura das páginas públicas de Termos e Privacidade. */
export default function DocumentoLegal({ titulo, children }) {
  // Vindo do pé da outra página, começa do topo
  useEffect(() => {
    scrollTo(0, 0);
  }, []);

  return (
    <main className="documento">
      <article>
        <header>
          <Link to="/" className="marca">
            <img src="/img/marca.svg" alt="" />
            <b>SimPAA</b>
          </Link>
          <Link to="/">Voltar para o SimPAA</Link>
        </header>
        <h1>{titulo}</h1>
        <p className="versao">Versão de {dataDaVersao()}</p>
        {children}
        <LinksLegais />
      </article>
    </main>
  );
}

/** Nome e e-mail de quem responde pelos dados. */
export function Contato() {
  if (!EMAIL_DE_CONTATO) return AUTOR;
  return (
    <>
      {AUTOR}, em <a href={`mailto:${EMAIL_DE_CONTATO}`}>{EMAIL_DE_CONTATO}</a>
    </>
  );
}
