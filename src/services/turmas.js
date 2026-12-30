import { supabase } from "./supabase";

// Professores, turmas e administrador. Quem decide de verdade é o banco
// (supabase/03-acessos.sql): estas funções só perguntam.
async function chamar(funcao, dados) {
  const { data, error } = await supabase.rpc(funcao, dados);
  if (error) throw error;
  return data;
}

// { papel, pedido, professor, professor_curso, professor_ies, entrou_em }
export const buscarVinculo = async () => (await chamar("meu_vinculo"))[0];
export const souAdministrador = () => chamar("sou_administrador");

// Link do professor. Vazio: o link não vale mais.
export const verConvite = async (codigo) =>
  (await chamar("ver_convite", { p_codigo: codigo }))[0];
export const entrarNaTurma = (codigo) =>
  chamar("entrar_na_turma", { p_codigo: codigo });
export const sairDaTurma = () => chamar("sair_da_turma");

// Só para professor aprovado
export const buscarConvite = async () => (await chamar("meu_convite"))[0];
export const trocarConvite = () => chamar("trocar_convite");
export const abrirConvite = (aberto) =>
  chamar("abrir_convite", { p_aberto: aberto });
export const buscarAlunos = () => chamar("meus_alunos");
export const removerAluno = (id) => chamar("remover_aluno", { p_aluno: id });

// Só para o administrador
export const buscarPedidos = () => chamar("pedidos_de_professor");
// Vai junto o que estava na tela: o banco não aprova se o perfil mudou depois
export const decidirProfessor = ({ user_id, nome, email, curso, ies }, liberar) => {
  const visto = { nome, email, curso, ies };
  return chamar("decidir_professor", { p_user: user_id, p_liberar: liberar, p_visto: visto });
};
