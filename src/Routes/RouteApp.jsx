// Routes/RouteApp.jsx
import { lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Home from "../pages/Home";
import SignIn from "../pages/SignIn";
import SignUp from "../pages/SignUp";
import RedefinirSenha from "../pages/RedefinirSenha";
import NovaSenha from "../pages/NovaSenha";
import MinhaConta from "../pages/MinhaConta";
import MinhaTurma from "../pages/MinhaTurma";
import Convite from "../pages/Convite";
import Pedidos from "../pages/Pedidos";
import Termos from "../pages/Termos";
import Privacidade from "../pages/Privacidade";
import AceiteDosTermos from "../components/AceiteDosTermos";
import Esqueleto from "../components/Esqueleto";
import MolduraDeEntrada from "../components/MolduraDeEntrada";
import VerificarCodigo from "../components/VerificarCodigo";
import { useAuth } from "../context/useAuth";
import { sair } from "../services/conta";
import { precisaAceitar } from "../utils/legal";

// As telas do simulador chegam só quando são abertas (o Esqueleto fica no lugar, em Home.jsx)
const Inicio = lazy(() => import("../pages/Inicio"));
const Simulacao = lazy(() => import("../pages/Simulacao"));
const Mix = lazy(() => import("../pages/Mix"));
const Safra = lazy(() => import("../pages/Safra"));

// Tudo que fica em /home: só abre com a sessão completa e o perfil lido.
// A tela só organiza: quem decide o acesso é o banco (supabase/).
const Private = ({ children }) => {
  const { carregando, usuario, recuperando, precisaCodigo, perfil, falhou, reler } =
    useAuth();

  if (carregando) return <Esqueleto />;
  if (!usuario) return <Navigate to="/" replace />;
  if (recuperando) return <Navigate to="/nova-senha" replace />;
  if (precisaCodigo)
    return (
      <MolduraDeEntrada>
        <VerificarCodigo />
      </MolduraDeEntrada>
    );
  if (precisaAceitar(usuario))
    return (
      <MolduraDeEntrada>
        <AceiteDosTermos />
      </MolduraDeEntrada>
    );
  if (falhou)
    return (
      <div className="simulador">
        <p>Não foi possível ler a sua conta. Confira a internet e tente de novo.</p>
        <div className="acoes mt-4">
          <button type="button" onClick={reler} className="acao">
            Tentar de novo
          </button>
          <button type="button" onClick={sair} className="acao clara">
            Sair
          </button>
        </div>
      </div>
    );
  if (!perfil) return <Esqueleto />;
  return children;
};

const SoProfessor = ({ children }) =>
  useAuth().professor ? children : <Navigate to="/home" replace />;

const SoAdministrador = ({ children }) =>
  useAuth().admin ? children : <Navigate to="/home" replace />;

const RoutesApp = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rota principal Home com layout e sub-rotas */}
        <Route path="/home" element={<Private><Home /></Private>}>
          <Route index element={<Navigate to="/home/inicio" replace />} />
          <Route path="inicio" element={<Inicio />} />
          <Route path="conta" element={<MinhaConta />} />
          <Route path="turma" element={<SoProfessor><MinhaTurma /></SoProfessor>} />
          <Route path="pedidos" element={<SoAdministrador><Pedidos /></SoAdministrador>} />

          <Route path="simulacao" element={<Simulacao />} />
          <Route path="oscilacao-mix" element={<Mix />} />
          <Route path="planejamento-safra" element={<Safra />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Route>

        {/* Rotas públicas */}
        <Route element={<MolduraDeEntrada />}>
          <Route path="/" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/convite" element={<Convite />} />
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          <Route path="/nova-senha" element={<NovaSenha />} />
        </Route>
        <Route path="/termos" element={<Termos />} />
        <Route path="/privacidade" element={<Privacidade />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default RoutesApp;
