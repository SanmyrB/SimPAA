import { readdirSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { SCRIPTS, como, comoLogin, criarBanco, ler } from "./banco.js";

let db, ana, bia, chefe, carlos, codigo;

const conta = async (email, { confirmada = true, ...dados } = {}) =>
  (
    await db.query(
      "insert into auth.users (email, email_confirmed_at, raw_user_meta_data) values ($1, $2, $3) returning id",
      [email, confirmada ? new Date() : null, dados],
    )
  ).rows[0].id;
const token = (sub, extra) => ({ sub, aal: "aal1", ...extra });
const comCodigo = (sub) => token(sub, { aal: "aal2" });
const ativarDuasEtapas = (id) =>
  db.query("insert into auth.mfa_factors (user_id, status) values ($1, 'verified')", [id]);
const tornarAdministrador = (email) =>
  db.exec(ler("05-administrador.sql").replace("'TROQUE-PELO-SEU-EMAIL'", `'${email}'`));

beforeAll(async () => {
  db = await criarBanco();
  ana = await conta("ana@exemplo.com", { nome: "Ana" });
  bia = await conta("bia@exemplo.com");
  chefe = await conta("chefe@exemplo.com", { nome: "Chefe" });
  await ativarDuasEtapas(chefe);
  await tornarAdministrador("Chefe@exemplo.com");
  carlos = await conta("carlos@exemplo.com", { nome: "Carlos", ies: "UFMS", curso: "Engenharia Química", tipo: "professor" });
});

// Atalhos: chama uma função do banco como a pessoa
const chamar = (quem, funcao, valores) => como(db, quem, `select * from public.${funcao}`, valores);
// Aprova ou recusa com o que a tela do administrador mostra agora
const decidir = async (id, liberar) => {
  const visto = (await chamar(comCodigo(chefe), "pedidos_de_professor()")).find((p) => p.user_id === id);
  return chamar(comCodigo(chefe), "decidir_professor($1, $2, $3)", [id, liberar, visto ?? {}]);
};
const vinculo = async (id) => (await chamar(token(id), "meu_vinculo()"))[0];
const perfil = async (id) =>
  (await como(db, token(id), "select nome, ies, curso, semestre from public.perfis"))[0];

describe("scripts", () => {
  it("rodam de novo sem erro, e toda conferência sai OK", async () => {
    for (const nome of [...SCRIPTS, "06-conferencia.sql"]) {
      const saida = (await db.exec(ler(nome))).at(-1).rows;
      expect(saida.length).toBeGreaterThan(0);
      expect(saida.filter((l) => l.resultado !== "OK")).toEqual([]);
    }
  });

  it("têm toda função que o site chama, com os mesmos parâmetros", async () => {
    const pasta = new URL("../../src/services/", import.meta.url);
    const codigo = readdirSync(pasta).map((f) => readFileSync(new URL(f, pasta), "utf8")).join("\n");
    const chamadas = [...codigo.matchAll(/(?:chamar|\.rpc)\("(\w+)"(?:,\s*\{([^}]*)\})?/g)];
    expect(chamadas.length).toBeGreaterThan(0);
    for (const [, funcao, dados = ""] of chamadas) {
      const { rows } = await db.query(
        "select coalesce(proargnames[1:pronargs], '{}') as nomes from pg_proc where proname = $1 and pronamespace = 'public'::regnamespace",
        [funcao],
      );
      const nomes = [...dados.matchAll(/(\w+):/g)].map((m) => m[1]);
      expect({ funcao, nomes: rows[0]?.nomes }).toEqual({ funcao, nomes });
    }
  });

  it("atualizam um banco com a primeira versão, das quatro áreas", async () => {
    const velho = await criarBanco(`
      create table public.perfis (id uuid primary key references auth.users (id) on delete cascade,
        nome text not null, criado_em timestamptz not null default now());
      create function public.minhas_areas() returns int language sql as 'select 1';
      insert into auth.users (email, email_confirmed_at) values ('velha@exemplo.com', now());
      insert into public.perfis (id, nome) select id, 'Velha' from auth.users;`);
    expect((await velho.query("select nome, ies, curso, semestre from public.perfis")).rows).toEqual([
      { nome: "Velha", ies: null, curso: null, semestre: null },
    ]);
    await expect(velho.query("update public.perfis set semestre = 13")).rejects.toThrow("check");
    await expect(velho.query("select public.minhas_areas()")).rejects.toThrow("does not exist");
  });

  it("fecham a função que o Supabase cria para ligar o RLS, e ela continua valendo", async () => {
    const novo = await criarBanco(`
      create function public.rls_auto_enable() returns event_trigger language plpgsql
        security definer set search_path = 'pg_catalog' as $$
        declare c record; begin
          for c in select * from pg_event_trigger_ddl_commands() where object_type = 'table' loop
            execute format('alter table %s enable row level security', c.object_identity);
          end loop; end; $$;
      create event trigger ensure_rls on ddl_command_end when tag in ('CREATE TABLE')
        execute function public.rls_auto_enable();`);
    const saida = (await novo.exec(ler("06-conferencia.sql"))).at(-1).rows;
    expect(saida.filter((l) => l.resultado === "ERRO")).toEqual([]);
    await novo.exec("create table public.depois (x int)");
    const { rows } = await novo.query("select relrowsecurity as rls from pg_class where relname = 'depois'");
    expect(rows).toEqual([{ rls: true }]);
  });

  it("a conferência acusa tabela e função abertas", async () => {
    await db.exec(`create table public.aberta (x int); grant select on public.aberta to anon;
      create function public.solta() returns int language sql security definer as 'select 1';
      grant execute on function public.solta() to anon;`);
    const erros = (await db.exec(ler("06-conferencia.sql"))).at(-1).rows.filter((l) => l.resultado === "ERRO");
    expect(erros).toHaveLength(5);
    await db.exec("drop table public.aberta; drop function public.solta();");
  });

  it("o de administrador recusa e-mail sem conta confirmada", async () => {
    await conta("sem@exemplo.com", { confirmada: false });
    await expect(tornarAdministrador("sem@exemplo.com")).rejects.toThrow("Não há conta");
    await expect(db.exec(ler("05-administrador.sql"))).rejects.toThrow("Não há conta");
    await db.exec("rollback").catch(() => {});
  });

  it("o de administrador recusa conta sem as duas etapas", async () => {
    await expect(tornarAdministrador("ana@exemplo.com")).rejects.toThrow("Ative antes");
    await db.exec("rollback").catch(() => {});
    expect((await db.query("select user_id from public.administradores")).rows).toEqual([{ user_id: chefe }]);
  });
});

describe("quem não entrou", () => {
  it.each(["perfis", "professores", "convites", "alunos", "administradores", "erros_do_site", "erros_descartados"])("não lê %s", (t) =>
    expect(como(db, null, `select * from public.${t}`)).rejects.toThrow("permission denied"));
  it.each([
    "meu_vinculo()",
    "entrar_na_turma('x')",
    "sair_da_turma()",
    "meu_convite()",
    "trocar_convite()",
    "abrir_convite(true)",
    "meus_alunos()",
    "remover_aluno(gen_random_uuid())",
    "pedidos_de_professor()",
    "decidir_professor(gen_random_uuid(), true, '{}')",
    "recomecar_cadastro()",
    "vincular(gen_random_uuid(), 'x')",
    "sou_administrador()",
    "apagar_minha_conta()",
    "registrar_erro('x', null, null, null, null)",
  ])("não chama %s", (f) =>
    expect(como(db, null, `select * from public.${f}`)).rejects.toThrow("permission denied"));
});

describe("cada pessoa", () => {
  it("vê e muda só o próprio perfil", async () => {
    await como(db, token(ana), "update public.perfis set nome = 'Trocado', ies = 'UFGD', curso = 'Química', semestre = 8");
    expect(await como(db, token(ana), "select nome, ies, curso, semestre from public.perfis")).toEqual([
      { nome: "Trocado", ies: "UFGD", curso: "Química", semestre: 8 }]);
    expect((await perfil(bia)).nome).toBe("bia");
    for (const sql of ["update public.perfis set id = gen_random_uuid()", "update public.perfis set criado_em = now()", "delete from public.perfis"])
      await expect(como(db, token(ana), sql)).rejects.toThrow("permission denied");
    for (const campo of ["semestre = 13", "semestre = 0", "nome = ' '", "ies = ''", "curso = repeat('a', 81)"])
      await expect(como(db, token(ana), `update public.perfis set ${campo}`)).rejects.toThrow("check constraint");
  });

  it("dado estranho no cadastro não impede a conta nem vira valor inválido", async () => {
    const id = await conta("estranho@exemplo.com", { nome: " ", ies: "x".repeat(200), curso: { a: 1 }, semestre: "99", convite: "nada", tipo: "administrador" });
    expect(await perfil(id)).toEqual({ nome: "estranho", ies: "x".repeat(80), curso: '{"a": 1}', semestre: null });
    expect(await vinculo(id)).toMatchObject({ papel: "estudante", pedido: null, professor: null });
  });

  it("não mexe direto nas tabelas nem chama o que é do professor e do administrador", async () => {
    for (const sql of [
      "insert into public.professores (user_id, situacao, decidido_em) values (auth.uid(), 'liberado', now())",
      "insert into public.administradores values (auth.uid())",
      "select codigo from public.convites",
      "select * from public.alunos",
      "select public.vincular(auth.uid(), 'x')",
    ]) await expect(como(db, token(ana), sql)).rejects.toThrow("permission denied");
    for (const f of ["meu_convite()", "trocar_convite()", "abrir_convite(true)", "meus_alunos()", "remover_aluno(auth.uid())"])
      await expect(chamar(token(ana), f)).rejects.toThrow("Só um professor aprovado");
    for (const f of ["pedidos_de_professor()", "decidir_professor(auth.uid(), true, '{}')"])
      await expect(chamar(comCodigo(ana), f)).rejects.toThrow("Só o administrador");
  });
});

describe("professor", () => {
  it("escolher Professor no cadastro só cria o pedido", async () => {
    expect(await vinculo(carlos)).toMatchObject({ papel: "estudante", pedido: "pedido" });
    await expect(chamar(token(carlos), "meu_convite()")).rejects.toThrow("Só um professor aprovado");
    await expect(como(db, token(carlos), "update public.perfis set ies = 'Outra'")).rejects.toThrow("instituição");
  });

  it("o administrador só decide depois do código do app autenticador", async () => {
    await expect(chamar(token(chefe), "decidir_professor($1, true, '{}')", [carlos])).rejects.toThrow("Só o administrador");
    await db.query("delete from auth.mfa_factors where user_id = $1", [chefe]);
    await expect(chamar(token(chefe), "pedidos_de_professor()")).rejects.toThrow("duas etapas");
    await ativarDuasEtapas(chefe);
  });

  it("o pedido só aparece e só é aprovado com o e-mail confirmado", async () => {
    const id = await conta("falso@exemplo.com", { confirmada: false, tipo: "professor" });
    expect(await chamar(comCodigo(chefe), "pedidos_de_professor()")).toMatchObject([
      { nome: "Carlos", email: "carlos@exemplo.com", curso: "Engenharia Química", ies: "UFMS", situacao: "pedido" }]);
    for (const [quem, email, nome] of [[id, "falso@exemplo.com", "falso"], [ana, "ana@exemplo.com", "Trocado"]]) {
      const visto = { ...(await db.query("select nome, curso, ies from public.perfis where id = $1", [quem])).rows[0], email };
      expect(visto.nome).toBe(nome);
      await expect(chamar(comCodigo(chefe), "decidir_professor($1, true, $2)", [quem, visto])).rejects.toThrow("não existe mais");
    }
    await expect(decidir(carlos, null)).rejects.toThrow("Escolha");
  });

  it("só é aprovado com os dados que o administrador viu", async () => {
    const visto = { nome: "Carlos", email: "carlos@exemplo.com", curso: "Engenharia Química", ies: "UFMS" };
    for (const mudou of [{ nome: "Outro" }, { email: "x@exemplo.com" }, { curso: null }, { ies: "UFGD" }])
      await expect(chamar(comCodigo(chefe), "decidir_professor($1, true, $2)", [carlos, { ...visto, ...mudou }])).rejects.toThrow("mudaram");
    await expect(chamar(comCodigo(chefe), "decidir_professor($1, true, null)", [carlos])).rejects.toThrow("mudaram");
    expect(await vinculo(carlos)).toMatchObject({ pedido: "pedido" });
  });

  it("aprovado, ganha um link difícil de adivinhar", async () => {
    await decidir(carlos, true);
    expect(await vinculo(carlos)).toMatchObject({ papel: "professor", pedido: "liberado" });
    const [c] = await chamar(token(carlos), "meu_convite()");
    expect(c.aberto).toBe(true);
    expect(c.codigo).toMatch(/^[0-9a-f]{32}$/);
    codigo = c.codigo;
    const [l] = (await db.query("select decidido_por from public.professores where user_id = $1", [carlos])).rows;
    expect(l.decidido_por).toBe(chefe);
    await expect(chamar(token(carlos), "entrar_na_turma($1)", [codigo])).rejects.toThrow("professor não entra");
  });

  it("aprovado, não troca o nome nem o curso que o link mostra", async () => {
    for (const campo of ["nome = 'Outra Pessoa'", "curso = 'Direito'"])
      await expect(como(db, token(carlos), `update public.perfis set ${campo}`)).rejects.toThrow("fale com o administrador");
    // o site manda o perfil inteiro, mesmo sem mudança; e o SQL Editor pode mudar
    await como(db, token(carlos), "update public.perfis set nome = 'Carlos', curso = 'Engenharia Química', ies = 'UFMS'");
    await db.query("update public.perfis set nome = 'Carlos A.' where id = $1", [carlos]);
    await db.query("update public.perfis set nome = 'Carlos' where id = $1", [carlos]);
  });
});

describe("turma", () => {
  it("o link mostra de quem é, mesmo sem conta, e só com o código certo", async () => {
    expect(await chamar(null, "ver_convite($1)", [codigo])).toEqual([{ professor: "Carlos", curso: "Engenharia Química", ies: "UFMS" }]);
    for (const errado of ["", "%", codigo.slice(0, 31), null])
      expect(await chamar(null, "ver_convite($1)", [errado])).toEqual([]);
  });

  it("quem se cadastra pelo link entra quando confirma o e-mail", async () => {
    const id = await conta("davi@exemplo.com", { confirmada: false, nome: "Davi", ies: "Outra", semestre: 7, convite: codigo });
    expect((await perfil(id)).ies).toBe("Outra");
    expect((await db.query("select 1 from public.alunos where aluno_id = $1", [id])).rows).toEqual([]);
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [id]);
    expect(await perfil(id)).toEqual({ nome: "Davi", ies: "UFMS", curso: "Engenharia Química", semestre: 7 });
    // outra mudança na conta não refaz o vínculo
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [id]);
    const alunos = await chamar(token(carlos), "meus_alunos()");
    expect(alunos).toMatchObject([{ aluno_id: id, nome: "Davi", semestre: 7 }]);
    expect(Object.keys(alunos[0])).not.toContain("email");
  });

  it("a conta própria entra depois, uma turma por vez, e sai quando quiser", async () => {
    expect(await vinculo(ana)).toMatchObject({ papel: "estudante", professor: null });
    await expect(chamar(token(ana), "entrar_na_turma('errado')")).rejects.toThrow("não funciona");
    await chamar(token(ana), "entrar_na_turma($1)", [codigo]);
    expect(await vinculo(ana)).toMatchObject({ papel: "estudante", professor: "Carlos", professor_ies: "UFMS" });
    expect(await perfil(ana)).toMatchObject({ ies: "UFMS", curso: "Química" });
    await expect(como(db, token(ana), "update public.perfis set ies = 'Outra'")).rejects.toThrow("instituição");
    await como(db, token(ana), "update public.perfis set semestre = 9");
    await expect(chamar(token(ana), "entrar_na_turma($1)", [codigo])).rejects.toThrow("Saia da turma atual");
    await chamar(token(ana), "sair_da_turma()");
    await como(db, token(ana), "update public.perfis set ies = 'Outra'");
    expect(await vinculo(ana)).toMatchObject({ professor: null });
  });

  it("precisa do e-mail confirmado para entrar", async () => {
    const id = await conta("nova@exemplo.com", { confirmada: false });
    await expect(chamar(token(id), "entrar_na_turma($1)", [codigo])).rejects.toThrow("Confirme o seu e-mail");
  });

  it("link fechado ou trocado para de funcionar, e quem já entrou fica", async () => {
    await chamar(token(carlos), "abrir_convite(false)");
    expect(await chamar(null, "ver_convite($1)", [codigo])).toEqual([]);
    await expect(chamar(token(ana), "entrar_na_turma($1)", [codigo])).rejects.toThrow("não funciona");
    await chamar(token(carlos), "abrir_convite(true)");
    const [{ trocar_convite: novo }] = await chamar(token(carlos), "trocar_convite()");
    expect(novo).not.toBe(codigo);
    await expect(chamar(token(ana), "entrar_na_turma($1)", [codigo])).rejects.toThrow("não funciona");
    codigo = novo;
    await chamar(token(ana), "entrar_na_turma($1)", [codigo]);
    expect(await chamar(token(carlos), "meus_alunos()")).toHaveLength(2);
  });

  it("cadastro sem confirmar não entra depois que o link é trocado ou fechado", async () => {
    const id = await conta("tarde@exemplo.com", { confirmada: false, convite: codigo });
    const [{ trocar_convite: novo }] = await chamar(token(carlos), "trocar_convite()");
    codigo = novo;
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [id]);
    expect(await vinculo(id)).toMatchObject({ papel: "estudante", professor: null });
    expect(await chamar(token(carlos), "meus_alunos()")).toHaveLength(2);
  });

  it("um professor não vê nem remove aluno de outro", async () => {
    const outra = await conta("outra@exemplo.com", { nome: "Outra", ies: "UFGD", curso: "Alimentos", tipo: "professor" });
    await decidir(outra, true);
    expect(await chamar(token(outra), "meus_alunos()")).toEqual([]);
    await expect(chamar(token(outra), "remover_aluno($1)", [ana])).rejects.toThrow("não está na sua turma");
    await chamar(token(carlos), "remover_aluno($1)", [ana]);
    expect(await vinculo(ana)).toMatchObject({ papel: "estudante", professor: null });
  });

  it("tirar o professor desfaz o link e a turma, sem apagar os alunos", async () => {
    await chamar(token(ana), "entrar_na_turma($1)", [codigo]);
    await decidir(carlos, false);
    expect(await vinculo(carlos)).toMatchObject({ papel: "estudante", pedido: "recusado" });
    expect(await vinculo(ana)).toMatchObject({ professor: null });
    expect(await chamar(null, "ver_convite($1)", [codigo])).toEqual([]);
    await expect(chamar(token(carlos), "meus_alunos()")).rejects.toThrow("Só um professor aprovado");
    // aprovado de novo, volta com outro link
    await decidir(carlos, true);
    const [c] = await chamar(token(carlos), "meu_convite()");
    expect(c.codigo).not.toBe(codigo);
    codigo = c.codigo;
    await chamar(token(ana), "entrar_na_turma($1)", [codigo]);
  });
});

describe("verificação em duas etapas", () => {
  it("só com a senha, quem ativou não lê nem grava nada", async () => {
    await ativarDuasEtapas(bia);
    expect(await como(db, token(bia), "select * from public.perfis")).toEqual([]);
    await como(db, token(bia), "update public.perfis set nome = 'invasor'");
    expect(await como(db, comCodigo(bia), "select nome from public.perfis")).toEqual([{ nome: "bia" }]);
    await expect(como(db, token(bia), "select * from public.meu_vinculo()")).rejects.toThrow("Confirme o código");
    await expect(chamar(token(bia), "entrar_na_turma($1)", [codigo])).rejects.toThrow("Confirme o código");
    await expect(como(db, token(bia), "select public.apagar_minha_conta()")).rejects.toThrow("Confirme o código");
  });
});

describe("ligar e desligar as duas etapas", () => {
  const entrou = async (id, metodo, atras) => {
    const [s] = (await db.query("insert into auth.sessions (user_id) values ($1) returning id", [id])).rows;
    await db.query("insert into auth.mfa_amr_claims values ($1, $2, now() - $3::interval)", [s.id, metodo, atras]);
  };
  const ligar = (id, status = "verified") =>
    comoLogin(db, "insert into auth.mfa_factors (user_id, status) values ($1, $2) returning id", [id, status]);
  const desligar = (id) => comoLogin(db, "delete from auth.mfa_factors where user_id = $1", [id]);

  it("só com a senha digitada há menos de 2 minutos", async () => {
    const id = await conta("fabio@exemplo.com");
    const outra = await conta("gil@exemplo.com");
    await entrou(id, "password", "3 minutes");
    await entrou(id, "otp", "0 minutes");
    await entrou(outra, "password", "0 minutes");
    await expect(ligar(id, "unverified")).rejects.toThrow("Confirme a senha");
    await entrou(id, "password", "10 seconds");
    await ligar(id);
    await db.query("update auth.mfa_amr_claims set updated_at = now() - interval '3 minutes'");
    await expect(desligar(id)).rejects.toThrow("Confirme a senha");
    await entrou(id, "password", "10 seconds");
    await desligar(id);
    expect((await db.query("select 1 from auth.mfa_factors where user_id = $1", [id])).rows).toEqual([]);
  });

  it("não impede apagar a conta, limpar ativação pela metade nem o SQL Editor", async () => {
    const id = await conta("hugo@exemplo.com");
    await db.query("insert into auth.mfa_factors (user_id, status) values ($1, 'unverified')", [id]);
    await desligar(id);
    await ativarDuasEtapas(id);
    await db.query("delete from auth.mfa_factors where user_id = $1", [id]);
    await ativarDuasEtapas(id);
    await comoLogin(db, "delete from auth.users where id = $1", [id]);
    expect((await db.query("select 1 from auth.mfa_factors where user_id = $1", [id])).rows).toEqual([]);
  });
});

describe("cadastro começado por outra pessoa", () => {
  const comEmail = (id) => token(id, { amr: [{ method: "otp", timestamp: 1 }] });
  it("o dono do e-mail recomeça logo depois do código", async () => {
    const id = await conta("dona@exemplo.com", { nome: "Invasor", tipo: "professor" });
    await chamar(comEmail(id), "recomecar_cadastro()");
    expect((await db.query("select 1 from auth.users where id = $1", [id])).rows).toEqual([]);
    expect((await db.query("select 1 from public.professores where user_id = $1", [id])).rows).toEqual([]);
  });
  it("não vale com a senha, nem para conta antiga, nem sem o código das duas etapas", async () => {
    const id = await conta("ines@exemplo.com");
    for (const amr of [undefined, "x", [{ method: "password", timestamp: 1 }]])
      await expect(chamar(token(id, { amr }), "recomecar_cadastro()")).rejects.toThrow("já foi concluído");
    await db.query("update auth.users set email_confirmed_at = now() - interval '6 minutes' where id = $1", [id]);
    await expect(chamar(comEmail(id), "recomecar_cadastro()")).rejects.toThrow("já foi concluído");
    await ativarDuasEtapas(id);
    await expect(chamar(comEmail(id), "recomecar_cadastro()")).rejects.toThrow("Confirme o código");
  });
});

describe("registro de erros", () => {
  const avisar = async (quem, mensagem) =>
    (await chamar(token(quem), "registrar_erro($1, 'pilha', '/home/mix', 'Teste', 'abc')", [mensagem]))[0].registrar_erro;
  it("o mesmo erro soma, e ninguém lê a tabela pelo site", async () => {
    const n = await avisar(ana, "quebrou");
    expect(await avisar(ana, "quebrou")).toBe(n);
    expect(await avisar(bia, "quebrou")).not.toBe(n);
    expect((await db.query("select vezes, pagina from public.erros_do_site where id = $1", [n])).rows).toEqual([{ vezes: 2, pagina: "/home/mix" }]);
    await expect(como(db, comCodigo(chefe), "select * from public.erros_do_site")).rejects.toThrow("permission denied");
  });
  it("para em 20 erros diferentes por hora, corta texto longo e apaga os antigos", async () => {
    const velho = await avisar(bia, "antigo");
    await db.query("update public.erros_do_site set ultimo_em = now() - interval '91 days' where id = $1", [velho]);
    for (let i = 0; i < 19; i++) expect(await avisar(ana, `erro ${i} ${"x".repeat(900)}`)).toBeTruthy();
    expect(await avisar(ana, "mais um")).toBeNull();
    expect((await db.query("select 1 from public.erros_do_site where id = $1", [velho])).rows).toEqual([]);
  });
  it("com o total cheio, quem ainda não avisou nada avisa, e o resto é contado", async () => {
    const novo = await conta("joao@exemplo.com");
    await db.query(`insert into public.erros_do_site (user_id, mensagem) select $1, 'cheio ' || n from generate_series(1, 300) n`, [bia]);
    await db.query("update public.erros_do_site set primeiro_em = now() - interval '2 hours' where user_id = $1 and mensagem in ('cheio 1')", [bia]);
    const outro = await conta("lia@exemplo.com");
    expect(await avisar(novo, "de verdade")).toBeTruthy();
    expect(await avisar(outro, "também")).toBeTruthy();
    expect(await avisar(novo, "segundo")).toBeNull();
    expect(await avisar(novo, "terceiro")).toBeNull();
    expect((await db.query("select vezes from public.erros_descartados")).rows).toEqual([{ vezes: 2 }]);
  });
});

describe("apagar a conta", () => {
  const senhaHa = (segundos) => ({ amr: [{ method: "password", timestamp: Math.floor(Date.now() / 1000) - segundos }] });
  it("pede a senha digitada há menos de 2 minutos", async () => {
    for (const extra of [{}, { amr: "x" }, senhaHa(300), { amr: [{ method: "otp", timestamp: Math.floor(Date.now() / 1000) }] }])
      await expect(como(db, token(ana, extra), "select public.apagar_minha_conta()")).rejects.toThrow("confirme a sua senha");
  });
  const total = async (t, c, id) => (await db.query(`select count(*)::int n from ${t} where ${c} = $1`, [id])).rows[0].n;
  it("leva junto o perfil e o vínculo, e só os da pessoa", async () => {
    const antes = (await db.query("select count(*)::int n from auth.users")).rows[0].n;
    await como(db, token(ana, senhaHa(5)), "select public.apagar_minha_conta()");
    expect([await total("auth.users", "id", ana), await total("public.perfis", "id", ana), await total("public.alunos", "aluno_id", ana)]).toEqual([0, 0, 0]);
    expect((await db.query("select count(*)::int n from auth.users")).rows[0].n).toBe(antes - 1);
  });
  it("de um professor, solta a turma e mantém as contas dos alunos", async () => {
    const id = await conta("eva@exemplo.com", { nome: "Eva", convite: codigo });
    expect((await vinculo(id)).professor).toBe("Carlos");
    await como(db, token(carlos, senhaHa(5)), "select public.apagar_minha_conta()");
    expect(await total("public.convites", "professor_id", carlos)).toBe(0);
    expect(await vinculo(id)).toMatchObject({ papel: "estudante", professor: null });
  });
});
