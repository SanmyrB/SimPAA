// Routes/RouteApp.jsx
import { Fragment } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "../pages/Home";
import SignIn from "../pages/SignIn";
import SignUp from "../pages/SignUp";

// Importando as páginas específicas
import Inicio from "../pages/Inicio";
import PrevAcucar from "../pages/PrevAcucar";
import prevVap from "../pages/prevVap";
import prevDest from "../pages/prevDest";
import OscilMix from "../pages/oscilMix";
import oscilMix from "../pages/oscilMix";
import planSafra from "../pages/planSafra";

const Private = ({ Item, allowedAreas }) => {
  const usuarioLogado = sessionStorage.getItem("usuarioLogado");

  if (!usuarioLogado) return <SignIn />;

  try {
    const userData = JSON.parse(usuarioLogado);
    const userArea = userData.area;

    // Se áreas específicas forem definidas e o usuário não tiver acesso
    if (allowedAreas && !allowedAreas.includes(userArea)) {
      return (
        <div className="p-6">
          <h1 className="text-2xl font-bold text-red-600">Acesso Negado</h1>
          <p className="text-gray-700">
            Você não tem permissão para acessar esta página. Sua área (
            {userArea || "Não definida"}) não possui acesso a este recurso.
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Áreas permitidas: {allowedAreas.join(", ")}
          </p>
          <button
            onClick={() => window.history.back()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Voltar
          </button>
        </div>
      );
    }

    return <Item />;
  } catch (error) {
    console.error(error);
    return <SignIn />;
  }
};

const RoutesApp = () => {
  return (
    <BrowserRouter>
      <Fragment>
        <Routes>
          {/* Rota principal Home com layout e sub-rotas */}
          <Route path="/home" element={<Private Item={Home} />}>
            {/* Início - Disponível para todas as áreas */}
            <Route
              index
              element={
                <Private
                  Item={Inicio}
                  allowedAreas={[
                    "Planejamento e Controle de Produção",
                    "Fábrica de Açúcar",
                    "Destilaria",
                    "Caldeira",
                  ]}
                />
              }
            />
            <Route
              path="inicio"
              element={
                <Private
                  Item={Inicio}
                  allowedAreas={[
                    "Planejamento e Controle de Produção",
                    "Fábrica de Açúcar",
                    "Caldeira",
                    "Destilaria",
                  ]}
                />
              }
            />

            <Route
              path="previsibilidade-acucar"
              element={
                <Private
                  Item={PrevAcucar}
                  allowedAreas={["Fábrica de Açúcar"]}
                />
              }
            />

            <Route
              path="previsibilidade-vapor"
              element={<Private Item={prevVap} allowedAreas={["Caldeira"]} />}
            />

            <Route
              path="previsibilidade-destilaria"
              element={
                <Private Item={prevDest} allowedAreas={["Destilaria"]} />
              }
            />
            <Route
              path="oscilacao-mix"
              element={
                <Private
                  Item={oscilMix}
                  allowedAreas={["Planejamento e Controle de Produção"]}
                />
              }
            />
            <Route
              path="planejamento-safra"
              element={
                <Private
                  Item={planSafra}
                  allowedAreas={["Planejamento e Controle de Produção"]}
                />
              }
            />
          </Route>

          {/* Rotas públicas */}
          <Route path="/" element={<SignIn />} />
          <Route exact path="/signup" element={<SignUp />} />
          <Route path="*" element={<SignIn />} />
        </Routes>
      </Fragment>
    </BrowserRouter>
  );
};

export default RoutesApp;
