// O cadastro termina com o código do e-mail. O caso que importa: outra pessoa
// começou antes um cadastro com o e-mail da vítima e uma senha própria.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { confirmarConta, pedirLinkDeSenha, pedirOutroCodigo, sair } from "../../services/conta";

const { site, passageiro } = vi.hoisted(() => {
  const certo = () => vi.fn(() => Promise.resolve({ data: {}, error: null }));
  return {
    site: { auth: { signOut: certo(), signInWithPassword: certo(), signUp: certo(), resend: certo(), resetPasswordForEmail: certo() } },
    passageiro: { auth: { verifyOtp: certo(), signOut: certo() }, rpc: certo() },
  };
});
vi.mock("../../services/supabase", () => ({ supabase: site, clientePassageiro: () => passageiro }));
vi.stubGlobal("window", { location: { origin: "https://site.exemplo" } });
beforeEach(() => vi.clearAllMocks());

const erro = (code) => Promise.resolve({ data: null, error: Object.assign(new Error(code), { code }) });
const conta = { email: "ana@exemplo.com", senha: "Cana-de-acucar1", dados: { nome: "Ana", tipo: "professor" } };

describe("código do cadastro", () => {
  it("certo, abre a conta com a senha digitada", async () => {
    expect(await confirmarConta(conta, "123 456")).toBe("entrou");
    expect(passageiro.auth.verifyOtp).toHaveBeenCalledWith({ email: conta.email, token: "123456", type: "signup" });
    expect(site.auth.signInWithPassword).toHaveBeenCalledWith({ email: conta.email, password: conta.senha });
    expect(passageiro.rpc).not.toHaveBeenCalled();
  });

  it("se a senha não abre a conta, apaga a de quem se adiantou e refaz com os dados certos", async () => {
    site.auth.signInWithPassword.mockReturnValueOnce(erro("invalid_credentials"));
    expect(await confirmarConta(conta, "12345678")).toBe("recomecou");
    expect(passageiro.rpc).toHaveBeenCalledWith("recomecar_cadastro");
    expect(site.auth.signUp.mock.calls[0][0]).toMatchObject({
      email: conta.email, password: conta.senha, options: { data: conta.dados } });
    expect(passageiro.rpc.mock.invocationCallOrder[0]).toBeLessThan(site.auth.signUp.mock.invocationCallOrder[0]);
  });

  it("não apaga nada por código errado, falta de internet ou recusa do banco", async () => {
    await expect(confirmarConta(conta, "12a456")).rejects.toThrow("codigo_do_email_invalido");
    passageiro.auth.verifyOtp.mockReturnValueOnce(erro("otp_expired"));
    await expect(confirmarConta(conta, "123456")).rejects.toThrow("otp_expired");
    site.auth.signInWithPassword.mockReturnValueOnce(erro("rede"));
    await expect(confirmarConta(conta, "123456")).rejects.toThrow("rede");
    expect(passageiro.rpc).not.toHaveBeenCalled();
    site.auth.signInWithPassword.mockReturnValueOnce(erro("invalid_credentials"));
    passageiro.rpc.mockReturnValueOnce(erro("P0001"));
    await expect(confirmarConta(conta, "123456")).rejects.toThrow("P0001");
    expect(site.auth.signUp).not.toHaveBeenCalled();
  });
});

it("sair fecha a sessão deste navegador mesmo sem internet", async () => {
  await sair();
  expect(site.auth.signOut.mock.calls).toEqual([[]]);
  site.auth.signOut.mockReturnValueOnce(erro("rede"));
  await sair();
  expect(site.auth.signOut).toHaveBeenLastCalledWith({ scope: "local" });
});

it.each([["resend", pedirOutroCodigo], ["resetPasswordForEmail", pedirLinkDeSenha]])(
  "%s: o limite de e-mail não revela que a conta existe",
  async (metodo, pedir) => {
    site.auth[metodo].mockReturnValueOnce(erro("over_email_send_rate_limit"));
    await expect(pedir(conta.email)).resolves.toBeUndefined();
    site.auth[metodo].mockReturnValueOnce(erro("over_request_rate_limit"));
    await expect(pedir(conta.email)).rejects.toThrow("over_request_rate_limit");
  },
);
