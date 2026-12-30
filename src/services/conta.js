import { clientePassageiro, supabase } from "./supabase";
import { dadosDoAceite } from "../utils/legal";
import { comConfirmacao, conferirSenha, verificarCodigo } from "./doisFatores";
import { limparCodigoDoEmail } from "../utils/doisFatores";
import { LIMITE_DE_EMAIL, erroCom } from "../utils/erros";

const semErro = ({ data, error }) => {
  if (error) throw error;
  return data;
};

// Sem internet, o Supabase não encerra a sessão em todos os aparelhos e a deixa
// aberta aqui: nesse caso, encerra ao menos a deste navegador.
export async function sair() {
  const { error } = await supabase.auth.signOut();
  if (error) await supabase.auth.signOut({ scope: "local" });
}

export const entrar = async (email, senha) =>
  semErro(await supabase.auth.signInWithPassword({ email, password: senha }));

// A conta só abre depois do código que vai por e-mail (confirmarConta). dados:
// nome, ies, curso, semestre, e também tipo "professor" ou o código do convite.
// A versão e a hora do aceite dos termos vão junto.
export const criarConta = async ({ email, senha, dados }) =>
  semErro(
    await supabase.auth.signUp({
      email,
      password: senha,
      options: { data: { ...dados, ...dadosDoAceite() }, emailRedirectTo: window.location.origin },
    }),
  );

// O código do e-mail prova que a pessoa é a dona dele, e a senha, que a conta é
// dela. Se a senha não abre a conta, outra pessoa começou o cadastro antes com
// este e-mail: aquele é apagado, e o cadastro recomeça com os dados certos.
// Devolve "entrou" ou "recomecou" (chegou outro código).
export async function confirmarConta({ email, senha, dados }, texto) {
  const token = limparCodigoDoEmail(texto);
  if (!token) throw erroCom("codigo_do_email_invalido");
  const cliente = clientePassageiro();
  semErro(await cliente.auth.verifyOtp({ email, token, type: "signup" }));
  try {
    await entrar(email, senha);
  } catch (erro) {
    if (erro.code !== "invalid_credentials" || !dados) throw erro;
    semErro(await cliente.rpc("recomecar_cadastro"));
    await criarConta({ email, senha, dados });
    return "recomecou";
  }
  await cliente.auth.signOut({ scope: "local" });
  return "entrou";
}

// Quando o limite de envio só aparece para e-mail que tem conta, a tela não
// pode contar isso a quem está adivinhando: segue como se tivesse enviado.
async function semContarSeExiste(envio) {
  const { error } = await envio;
  if (error && error.code !== LIMITE_DE_EMAIL) throw error;
}

export const pedirOutroCodigo = (email) =>
  semContarSeExiste(supabase.auth.resend({ type: "signup", email }));

export const aceitarTermos = async () =>
  semErro(await supabase.auth.updateUser({ data: dadosDoAceite() }));

export const pedirLinkDeSenha = (email) =>
  semContarSeExiste(
    supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/nova-senha`,
    }),
  );

// De quem abriu o link do e-mail
export const salvarSenhaNova = async (senha) =>
  semErro(await supabase.auth.updateUser({ password: senha }));

export const buscarPerfil = async (id) =>
  semErro(
    await supabase
      .from("perfis")
      .select("nome, ies, curso, semestre")
      .eq("id", id)
      .single(),
  );

// Campo vazio vai como nulo, que é o que o banco aceita
export async function salvarPerfil(id, perfil) {
  const dados = Object.fromEntries(
    Object.entries(perfil).map(([campo, v]) => [campo, String(v).trim() || null]),
  );
  semErro(await supabase.from("perfis").update(dados).eq("id", id));
}

// codigo: só para quem ativou as duas etapas (undefined para os outros)
const comSenha = (email, senha, codigo, acao) =>
  comConfirmacao(async () => {
    await conferirSenha(email, senha);
    if (codigo !== undefined) await verificarCodigo(codigo);
    return acao();
  });

// A senha atual vai junto, e o servidor também a confere (opção "Require
// current password when updating" do Supabase)
export const trocarSenha = (email, atual, nova, codigo) =>
  comSenha(email, atual, codigo, async () =>
    semErro(
      await supabase.auth.updateUser({ password: nova, current_password: atual }),
    ),
  );

export const apagarConta = (email, senha, codigo) =>
  comSenha(email, senha, codigo, async () => {
    semErro(await supabase.rpc("apagar_minha_conta"));
    // A conta não existe mais: limpa a sessão só neste navegador
    await supabase.auth.signOut({ scope: "local" });
  });
