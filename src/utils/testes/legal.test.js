import { expect, it } from "vitest";
import { dadosDoAceite, precisaAceitar, VERSAO_DOS_TERMOS } from "../legal";

it("pede o aceite a quem não aceitou, ou aceitou outra versão", () => {
  expect(precisaAceitar({})).toBe(true);
  expect(precisaAceitar({ user_metadata: { termos_versao: "2020-01-01" } })).toBe(true);
  expect(precisaAceitar({ user_metadata: dadosDoAceite() })).toBe(false);
});

it("guarda a versão e a hora do aceite", () => {
  expect(dadosDoAceite(new Date("2026-12-29T12:00:00Z"))).toEqual({
    termos_versao: VERSAO_DOS_TERMOS,
    termos_aceitos_em: "2026-12-29T12:00:00.000Z",
  });
});
