import { describe, expect, it } from "vitest";
import { senhaForte } from "../senha";
import { limparCodigo, precisaDoCodigo } from "../doisFatores";
import { codigoDoLink } from "../convite";
import { erroCom, mensagemDoErro } from "../erros";

const sessao = (aal, status) => ({
  access_token: `x.${btoa(JSON.stringify({ aal }))}.x`,
  user: { factors: status ? [{ factor_type: "totp", status }] : undefined },
});

describe("login", () => {
  it.each([
    ["Cana-de-acucar1", true],
    ["Curta-1a", false],
    ["cana-de-acucar1", false],
    ["CANA-DE-ACUCAR1", false],
    ["Cana-de-acucar", false],
    ["Canadeacucar12", false],
    ["Cana-de-açúcar1", false],
  ])("senha %s: %s", (senha, forte) => expect(senhaForte(senha)).toBe(forte));

  const codigo = "0123456789abcdef0123456789abcdef";
  it.each([
    [`https://simpaa.exemplo/convite#${codigo}`, codigo],
    [` ${codigo} `, codigo],
    [`#${codigo}`, codigo],
    ["https://simpaa.exemplo/convite", ""],
    [`${codigo}0`, ""],
    ["", ""],
    [undefined, ""],
  ])("link da turma %s", (texto, esperado) => expect(codigoDoLink(texto)).toBe(esperado));

  it("pede o código só de quem ativou e ainda não digitou", () => {
    expect(precisaDoCodigo(null)).toBe(false);
    expect(precisaDoCodigo(sessao("aal1"))).toBe(false);
    expect(precisaDoCodigo(sessao("aal1", "unverified"))).toBe(false);
    expect(precisaDoCodigo(sessao("aal1", "verified"))).toBe(true);
    expect(precisaDoCodigo(sessao("aal2", "verified"))).toBe(false);
    expect(precisaDoCodigo({ ...sessao("aal2", "verified"), access_token: "quebrado" })).toBe(true);
  });

  it("aceita o código com espaço", () => {
    expect(limparCodigo(" 123 456 ")).toBe("123456");
    expect(limparCodigo("12345")).toBe(null);
    expect(limparCodigo("12345a")).toBe(null);
  });

  it("mostra a mensagem do banco, e nunca o texto técnico", () => {
    expect(mensagemDoErro({ code: "P0001", message: "Escolha uma área." })).toBe("Escolha uma área.");
    expect(mensagemDoErro({ code: "42501", message: "permission denied for table x" })).toMatch(/Não foi possível/);
    expect(mensagemDoErro({ status: 429 })).toMatch(/Muitas tentativas/);
    expect(mensagemDoErro(erroCom("invalid_credentials"))).toBe("E-mail ou senha incorretos.");
    expect(mensagemDoErro(new TypeError("fetch failed"))).toMatch(/internet/);
  });
});
