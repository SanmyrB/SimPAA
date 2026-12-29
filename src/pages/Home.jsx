import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { SAFRA_BASE, USINA_BASE } from "../calculos/cenarioBase";
import Aside from "../components/Aside";
import Esqueleto from "../components/Esqueleto";
import "../simulador.css";

const Home = () => {
  // Cada tela abre no começo, e não na rolagem da anterior
  const { pathname } = useLocation();
  useEffect(() => {
    scrollTo(0, 0);
  }, [pathname]);

  // Fica aqui para os dados não se perderem ao trocar de tela
  const [usina, setUsina] = useState({
    rascunho: USINA_BASE, // o que está no formulário
    dados: null, // o que foi calculado por último
    cenarioA: null, // dados guardados para comparar
    aberto: true, // formulário à vista
  });
  const [mix, setMix] = useState({
    rascunho: USINA_BASE,
    dados: null,
    aberto: true,
    visto: 50, // mix em destaque nos resultados
    precoSaca: "",
    precoEtanol: "",
  });
  const [safra, setSafra] = useState({
    rascunho: SAFRA_BASE,
    dados: null,
    resultado: null, // guardado, porque demora mais que os outros
    aberto: true,
    andamento: null, // de 0 a 100 enquanto simula
    erro: null,
  });
  const contexto = {
    usina,
    mudarUsina: (parte) => setUsina((antes) => ({ ...antes, ...parte })),
    mix,
    mudarMix: (parte) => setMix((antes) => ({ ...antes, ...parte })),
    safra,
    mudarSafra: (parte) => setSafra((antes) => ({ ...antes, ...parte })),
  };

  return (
    <div className="casca">
      <Aside />
      <main className="min-w-0 bg-fundo">
        <Suspense fallback={<Esqueleto />}>
          <Outlet context={contexto} />
        </Suspense>
      </main>
    </div>
  );
};

export default Home;
