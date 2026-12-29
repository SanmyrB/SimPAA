import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import Aside from "../components/Aside";
import Esqueleto from "../components/Esqueleto";
import "../simulador.css";

const Home = () => {
  return (
    <div className="casca">
      <Aside />
      <main className="min-w-0 bg-fundo">
        <Suspense fallback={<Esqueleto />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
};

export default Home;
