import { supabase } from "./supabase";
import { dadosDoAceite } from "../utils/legal";
import { comConfirmacao, conferirSenha, verificarCodigo } from "./doisFatores";

const semErro = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const sair = () => supabase.auth.signOut();

export const entrar = async (email, senha) =>
  semErro(await supabase.auth.signInWithPassword({ email, password: senha }));

// A conta só abre depois do clique no link de confirmação do e-mail. dados:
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

export const aceitarTermos = async () =>
  semErro(await supabase.auth.updateUser({ data: dadosDoAceite() }));

export const pedirLinkDeSenha = async (email) =>
  semErro(
    await supabase.auth.resetPasswordForEmail(email, {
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
