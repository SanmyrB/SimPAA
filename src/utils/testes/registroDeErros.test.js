import { expect, it } from "vitest";
import { descreverNavegador, montarRegistro } from "../registroDeErros";

const onde = { pagina: "/home/mix", agente: "", site: "https://site.exemplo" };

it("tira e-mail, código e endereço do site do que vai para o banco", () => {
  const erro = new Error("Falhou para ana@exemplo.com, id 0f8fad5b-d9cb-469f-a165-70867728950e");
  erro.stack = "Error\n at Mix (https://site.exemplo/assets/Mix.js:1:2)\n at https://site.exemplo/nova-senha?code=segredo";
  const r = montarRegistro(erro, onde);
  expect(r.mensagem).toBe("Falhou para [e-mail], id [código]");
  expect(r.pilha).toContain("at Mix (/assets/Mix.js:1:2)");
  expect(r.pilha).not.toMatch(/segredo|site\.exemplo/);
});

it("ignora o que não é falha do site", () => {
  const extensao = new Error("x");
  extensao.stack = "at chrome-extension://abc/a.js";
  for (const e of [
    extensao,
    new TypeError("Failed to fetch"),
    new Error("Failed to fetch dynamically imported module: https://site.exemplo/a.js"),
    "ResizeObserver loop completed with undelivered notifications.",
  ])
    expect(montarRegistro(e, onde)).toBeNull();
});

it("aceita erro sem mensagem e resume o navegador", () => {
  expect(montarRegistro(undefined, onde).mensagem).toBe("Erro sem mensagem");
  expect(descreverNavegador("Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36 Edg/131.0")).toBe("Edge 131 no Windows");
  expect(descreverNavegador("Mozilla/5.0 (iPhone; CPU iPhone OS 18) Version/18.1 Mobile Safari/604.1")).toBe("Safari 18 no iOS");
});
