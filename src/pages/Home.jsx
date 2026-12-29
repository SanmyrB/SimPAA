import { Suspense, useState } from "react";
import { Outlet } from "react-router-dom";
import { USINA_BASE } from "../calculos/cenarioBase";
import Aside from "../components/Aside";
import Esqueleto from "../components/Esqueleto";
import "../simulador.css";

const Home = () => {
  // Fica aqui para os dados não se perderem ao trocar de tela
  const [usina, setUsina] = useState({
    rascunho: USINA_BASE, // o que está no formulário
    dados: null, // o que foi calculado por último
    cenarioA: null, // dados guardados para comparar
    aberto: true, // formulário à vista
  });
  const mudarUsina = (parte) => setUsina((antes) => ({ ...antes, ...parte }));

  return (
    <div className="casca">
      <Aside />
      <main className="min-w-0 bg-fundo">
        <Suspense fallback={<Esqueleto />}>
          <Outlet context={{ usina, mudarUsina }} />
        </Suspense>
      </main>
    </div>
  );
};

export default Home;
