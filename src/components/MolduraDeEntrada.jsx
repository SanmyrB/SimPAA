import { Outlet } from "react-router-dom";
import Cena from "./Cena";
import LinksLegais from "./LinksLegais";
import "../entrada.css";

// Marca, formulário e paisagem das telas antes do login. Fica montada quando
// a pessoa vai de uma tela para outra, e assim a paisagem não recomeça.
export default function MolduraDeEntrada({ children }) {
  return (
    <main className="entrada">
      <section className="acesso">
        <header>
          <img src="/img/marca.svg" alt="" />
          <div>
            <strong>SimPAA</strong>
            <p>Simulador de Produção de Açúcar e Álcool</p>
          </div>
        </header>
        {children ?? <Outlet />}
        <LinksLegais />
      </section>
      <Cena />
    </main>
  );
}
