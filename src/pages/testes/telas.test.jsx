// Toda tela precisa desenhar sem quebrar: foi uma tela em branco, a do perfil,
// que mostrou a falta deste teste. Só o primeiro desenho, sem navegador.
import { renderToString } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { SAFRA_BASE, USINA_BASE } from "../../calculos/cenarioBase";
import { gerarSafras } from "../../calculos/safra";
import { simularUsina } from "../../calculos/usina";
import { AuthContext } from "../../context/useAuth";
import { DO_TCC_PARA_HOJE } from "../../utils/legal";
import { numero } from "../../utils/numero";
import LimiteDeErro from "../../components/LimiteDeErro";
import Convite from "../Convite";
import Home from "../Home";
import Inicio from "../Inicio";
import MinhaConta from "../MinhaConta";
import MinhaTurma from "../MinhaTurma";
import Mix from "../Mix";
import NovaSenha from "../NovaSenha";
import Pedidos from "../Pedidos";
import Privacidade from "../Privacidade";
import RedefinirSenha from "../RedefinirSenha";
import Safra from "../Safra";
import SignIn from "../SignIn";
import SignUp from "../SignUp";
import Simulacao from "../Simulacao";
import Termos from "../Termos";

vi.mock("../../services/supabase", () => ({ supabase: null, configurado: true, veioDoLinkDeSenha: false }));
vi.stubGlobal("innerWidth", 1440);
vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
vi.stubGlobal("location", { pathname: "/", hash: "", origin: "https://site.exemplo" });

const estudante = {
  configurado: true,
  usuario: { id: "1", email: "ana@exemplo.com", factors: [], user_metadata: {} },
  perfil: { nome: "Ana Lima", ies: "UFMS", curso: "Engenharia Química", semestre: 7 },
  vinculo: { papel: "estudante", pedido: null, professor: null },
  professor: false,
  admin: false,
};
const pessoas = {
  estudante,
  "estudante de turma": { ...estudante, vinculo: { papel: "estudante", professor: "Carlos", professor_ies: "UFMS", entrou_em: "2026-12-29" } },
  "perfil só com o nome": { ...estudante, perfil: { nome: "Ana", ies: null, curso: null, semestre: null } },
  professor: { ...estudante, professor: true, vinculo: { papel: "professor", pedido: "liberado" } },
  administrador: { ...estudante, admin: true, usuario: { ...estudante.usuario, factors: [{ id: "f", status: "verified", factor_type: "totp" }] } },
};
const nada = () => {};
const usina = { rascunho: USINA_BASE, dados: null, cenarioA: null, aberto: true };
const mix = { rascunho: USINA_BASE, dados: null, aberto: true, visto: 50, precoSaca: "", precoEtanol: "" };
const safra = { rascunho: SAFRA_BASE, dados: null, resultado: null, aberto: true, andamento: null, erro: null };
const vazio = { abrirTutorial: nada, usina, mix, safra, mudarUsina: nada, mudarMix: nada, mudarSafra: nada };
const cheio = {
  ...vazio,
  usina: { ...usina, dados: USINA_BASE, cenarioA: { ...USINA_BASE, mix_acucar: 40 }, aberto: false },
  mix: { ...mix, dados: USINA_BASE, precoSaca: "100", precoEtanol: "2500" },
  safra: { ...safra, dados: SAFRA_BASE, resultado: await gerarSafras(SAFRA_BASE, nada) },
};

const desenhar = (Tela, pessoa = estudante, contexto = vazio) =>
  renderToString(
    <AuthContext.Provider value={pessoa}>
      <MemoryRouter>
        <Routes>
          <Route element={<Outlet context={contexto} />}>
            <Route path="*" element={<Tela />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );

describe("telas de quem entrou", () => {
  it.each(Object.entries(pessoas))("%s", (_, pessoa) => {
    for (const Tela of [Home, MinhaConta]) expect(desenhar(Tela, pessoa).length).toBeGreaterThan(500);
    expect(desenhar(MinhaConta, pessoa)).toContain("Meu perfil");
  });
  it("turma e pedidos", () => {
    expect(desenhar(MinhaTurma, pessoas.professor)).toContain("<h1");
    expect(desenhar(Pedidos, pessoas.administrador)).toContain("Pedidos de professores");
  });
  it.each([["Início", Inicio], ["Simulação", Simulacao], ["Mix", Mix], ["Safra", Safra]])(
    "%s, antes e depois de calcular",
    (_, Tela) => {
      expect(desenhar(Tela)).toContain("<h1");
      expect(desenhar(Tela, estudante, cheio)).not.toMatch(/NaN|undefined|Infinity/);
    },
  );
  it("os resultados dizem o que o modelo não considera", () => {
    for (const Tela of [Simulacao, Mix, Safra]) {
      expect(desenhar(Tela)).not.toContain("Versão do cálculo");
      const html = desenhar(Tela, estudante, cheio);
      expect(html).toContain("O que este modelo não considera");
      expect(html).toContain("Versão do cálculo");
    }
  });
});

it.each([SignIn, SignUp, Convite, RedefinirSenha, NovaSenha, Termos, Privacidade].map((T) => [T.name, T]))(
  "tela pública %s",
  (_, Tela) => {
    const semConta = { configurado: true, usuario: null, perfil: null, vinculo: null };
    expect(desenhar(Tela, semConta)).toMatch(/<h[12]/);
  },
);

it("os números ao lado do link do TCC são os que o sistema calcula", () => {
  const r = simularUsina(USINA_BASE);
  expect(DO_TCC_PARA_HOJE).toContain(`dá ${numero(r.sacas, 0)} e ${numero(r.etanol, 1)}`);
});

describe("tela que quebra", () => {
  const limite = (props) => {
    const l = new LimiteDeErro({ chave: "/home/mix", children: "a tela", ...props });
    l.setState = (parte) => Object.assign(l.state, parte);
    return l;
  };
  it("mostra o aviso com o número, e não uma página em branco", () => {
    const l = limite();
    expect(l.render()).toBe("a tela");
    l.state = { ...LimiteDeErro.getDerivedStateFromError(new Error("x")), numero: 42 };
    const html = renderToString(l.render());
    expect(html).toContain("Esta tela não abriu");
    expect(html).toContain("42");
  });
  it("tenta de novo ao abrir outra tela", () => {
    const l = limite();
    l.state = { erro: new Error("x"), numero: null };
    l.componentDidUpdate({ chave: "/home/mix" });
    expect(l.state.erro).not.toBeNull();
    l.componentDidUpdate({ chave: "/home/inicio" });
    expect(l.state.erro).toBeNull();
  });
});
