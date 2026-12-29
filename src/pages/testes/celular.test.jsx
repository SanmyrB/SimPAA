// As telas do simulador como o celular as desenha.
import { renderToString } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { USINA_BASE } from "../../calculos/cenarioBase";
import { simularUsina } from "../../calculos/usina";
import CartoesDeEquipamentos from "../../components/CartoesDeEquipamentos";
import { buscarEquipamentos, PARTES, PECAS_DA_USINA } from "../../usina/equipamentos";
import Inicio from "../Inicio";
import Mix from "../Mix";
import Simulacao from "../Simulacao";

vi.mock("../../hooks/useCelular", () => ({ useCelular: () => true }));
vi.stubGlobal("innerWidth", 390);

const nada = () => {};
const usina = { rascunho: USINA_BASE, dados: USINA_BASE, cenarioA: null, aberto: true };
const mix = { ...usina, visto: 50, precoSaca: "100", precoEtanol: "2500" };
const contexto = { usina, mix, mudarUsina: nada, mudarMix: nada, abrirTutorial: nada };
const desenhar = (tela) =>
  renderToString(
    <MemoryRouter>
      <Routes>
        <Route element={<Outlet context={contexto} />}>
          <Route path="*" element={tela} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
const contar = (html, texto) => html.split(texto).length - 1;

it.each([["Início", <Inicio />], ["Simulação", <Simulacao />], ["Mix", <Mix />]])("%s desenha", (_, tela) => {
  const html = desenhar(tela);
  expect(html).toContain("<h1");
  expect(html).not.toMatch(/NaN|undefined|Infinity/);
});

it.each([["com açúcar", 52], ["com a fábrica parada", 0]])("um equipamento aberto por vez, %s", (_, mixFabrica) => {
  const resultado = simularUsina({ ...USINA_BASE, mixFabrica });
  const listas = [...PARTES.map((p) => p[2]), ...Object.values(PECAS_DA_USINA).map((p) => p.abre)];
  for (const ids of listas) {
    const html = desenhar(<CartoesDeEquipamentos equipamentos={buscarEquipamentos(ids)} resultado={resultado} />);
    const varios = ids.length > 1;
    expect(contar(html, 'class="cabeca"')).toBe(varios ? ids.length : 0);
    expect(contar(html, 'aria-expanded="true"')).toBe(varios ? 1 : 0);
    expect(html).not.toMatch(/NaN|undefined|Infinity/);
  }
});

it("a régua do mix vem uma vez só, com os números do ponto", () => {
  const html = desenhar(<Mix />);
  expect(contar(html, 'type="range"')).toBe(1);
  expect(html).toContain("Com 50% do caldo para o açúcar");
});
