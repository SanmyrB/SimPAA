import { expect, it } from "vitest";
import { montarRelato } from "../relato";

const relato = (texto) =>
  montarRelato({
    para: "contato@exemplo.com",
    tipo: "Sugestão",
    texto,
    tela: "Oscilação de Mix (/home/oscilacao-mix)",
    navegador: "Teste",
    agora: new Date(2026, 11, 29, 14, 5),
  });

it("leva o texto inteiro, mesmo com símbolos que quebrariam o endereço", () => {
  const texto = "Mix & safra: 50% #1?\nSegunda linha";
  const { gmail, programa, copia } = relato(`  ${texto} `);
  const g = new URL(gmail).searchParams;
  expect(g.get("to")).toBe("contato@exemplo.com");
  expect(g.get("su")).toBe("SimPAA: sugestão");
  const m = new URL(programa);
  expect(m.pathname).toBe("contato@exemplo.com");
  for (const corpo of [g.get("body"), m.searchParams.get("body"), copia]) {
    expect(corpo).toContain(texto);
    expect(corpo).toContain("Tela: Oscilação de Mix (/home/oscilacao-mix)");
    expect(corpo).toContain("29/12/2026");
  }
});
