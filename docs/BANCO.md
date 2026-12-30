# Banco de dados do SimPAA

O que o banco guarda, quem acessa e como as regras funcionam. Para ligar o banco do zero, siga o [guia do Supabase](../supabase/LEIA-ME.md).

- **Tecnologia:** Postgres, no Supabase.
- **Fonte da verdade:** os scripts `01` a `07` em [`supabase/`](../supabase). Se este texto e o script discordarem, vale o script.
- **Conferência:** colunas, chaves, regras e permissões abaixo foram lidas de um banco criado com os scripts, em 29/12/2026.

## 1. O que fica e o que não fica

| Fica no banco | Não fica |
|---|---|
| conta e senha cifrada, no login do Supabase | simulações, dados de entrada e resultados |
| nome, instituição, curso e semestre | CPF, RA, telefone e endereço |
| pedido de professor, link da turma e vínculo do aluno | notas e atividades |
| versão e hora do aceite dos termos | histórico de uso das telas |

## 2. Tabelas

```mermaid
erDiagram
  USERS ||--|| PERFIS : "tem"
  USERS ||--o| ADMINISTRADORES : "pode ser"
  USERS ||--o| PROFESSORES : "pode pedir"
  USERS |o--o{ PROFESSORES : "decide"
  PROFESSORES ||--o| CONVITES : "tem, se aprovado"
  PROFESSORES ||--o{ ALUNOS : "ensina"
  USERS ||--o| ALUNOS : "pode entrar"

  USERS {
    uuid id PK "auth.users, do Supabase"
    text email
    jsonb raw_user_meta_data
  }
  PERFIS {
    uuid id PK, FK
    text nome
    text ies
    text curso
    smallint semestre
    timestamptz criado_em
  }
  ADMINISTRADORES {
    uuid user_id PK, FK
  }
  PROFESSORES {
    uuid user_id PK, FK
    text situacao
    timestamptz pedido_em
    timestamptz decidido_em
    uuid decidido_por FK
  }
  CONVITES {
    uuid professor_id PK, FK
    text codigo UK
    boolean aberto
  }
  ALUNOS {
    uuid aluno_id PK, FK
    uuid professor_id FK
    timestamptz entrou_em
  }
```

### `perfis`

Uma linha por conta, criada por gatilho.

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | uuid | chave; é o `id` do login |
| `nome` | text | obrigatório, de 1 a 80 letras. Travado para professor aprovado |
| `ies` | text | opcional, de 1 a 80 letras. Travada para professor e para quem está numa turma |
| `curso` | text | opcional, de 1 a 80 letras. Travado para professor aprovado |
| `semestre` | smallint | opcional, de 1 a 12 |
| `criado_em` | timestamptz | automático |

O cadastro na tela pede instituição e curso. O banco os aceita vazios, para um dado estranho não impedir a conta.

### `professores`

| Coluna | Tipo | Regra |
|---|---|---|
| `user_id` | uuid | chave |
| `situacao` | text | `pedido`, `liberado` ou `recusado` |
| `pedido_em` | timestamptz | automático |
| `decidido_em` | timestamptz | vazio só enquanto a situação é `pedido` |
| `decidido_por` | uuid | administrador que decidiu; fica vazio se a conta dele for apagada |

### `convites`

| Coluna | Tipo | Regra |
|---|---|---|
| `professor_id` | uuid | chave; só existe para professor aprovado |
| `codigo` | text | único, 32 caracteres sorteados (UUID sem os traços) |
| `aberto` | boolean | fechado, o link para de funcionar |

### `alunos`

Quem não está aqui tem conta própria, sem turma.

| Coluna | Tipo | Regra |
|---|---|---|
| `aluno_id` | uuid | chave: um professor por vez |
| `professor_id` | uuid | diferente de `aluno_id`; tem índice |
| `entrou_em` | timestamptz | automático |

### `administradores`

Só `user_id`. O site nunca grava aqui: a linha entra pelo script `05`, no SQL Editor.

### `erros_do_site`

O que quebrou no navegador, sem e-mail nem o que a pessoa digitou. Só `registrar_erro` grava. Colunas: `id`, `user_id`, `mensagem`, `pilha`, `pagina`, `navegador`, `versao`, `vezes`, `primeiro_em` e `ultimo_em`. Cada linha sai 90 dias depois da última vez, ou junto com a conta.

### `erros_descartados`

Quantos avisos o limite de 300 por hora deixou de fora: `hora` (chave) e `vezes`. Cada linha sai em 90 dias.

### Aceite dos termos

Fica em `auth.users.raw_user_meta_data`, como `termos_versao` e `termos_aceitos_em`. Um aceite novo substitui o anterior, e a própria pessoa consegue alterar esses dados pela API. Serve para a tela pedir o aceite, mas é um registro fraco como prova.

## 3. Situação do professor

```mermaid
stateDiagram-v2
  [*] --> pedido : cadastro como professor
  pedido --> liberado : administrador aprova
  pedido --> recusado : administrador recusa
  liberado --> recusado : administrador tira
  recusado --> liberado : administrador aprova depois
```

- **Aprovar** cria o link e tira a pessoa da turma em que ela estivesse como aluna.
- **Recusar ou tirar** apaga o link e desfaz a turma. As contas dos alunos continuam.
- O pedido só nasce quando a pessoa confirma o e-mail.
- Não há função para pedir depois do cadastro. Uma conta de estudante não vira professor pelo site.

## 4. Quem acessa o quê

O site usa dois papéis do Supabase: `anon` (não entrou) e `authenticated` (entrou). **Nenhuma tabela aceita inclusão ou exclusão direta.**

| Tabela | Não entrou | Entrou |
|---|---|---|
| `perfis` | nada | lê a própria linha; muda `nome`, `ies`, `curso` e `semestre` |
| `administradores`, `professores`, `convites`, `alunos`, `erros_do_site`, `erros_descartados` | nada | nada direto; só pelas funções |

### Três travas em toda tabela

1. **Permissão:** `fechar_tabela` tira tudo, e o script devolve só o necessário.
2. **RLS:** em `perfis`, cada pessoa só alcança a própria linha.
3. **Duas etapas:** a regra restritiva `dois fatores` vale junto com as outras. Quem ativou o app autenticador e ainda não digitou o código não lê nem grava nada.

Tabela ou função nova já nasce fechada para o site, pelo script `01`.

## 5. Funções que o site chama

Todas rodam com `security definer` e `search_path` fixo, e conferem quem chama. `papel` é decidido no banco.

| Função | Quem usa | O que faz |
|---|---|---|
| `ver_convite(codigo)` | todos, até sem conta | mostra nome, curso e instituição do professor do link |
| `meu_vinculo()` | quem entrou | papel, situação do pedido e professor da turma |
| `sou_administrador()` | quem entrou | verdadeiro ou falso |
| `entrar_na_turma(codigo)` | estudante com e-mail confirmado | entra, se não estiver em outra turma |
| `sair_da_turma()` | quem entrou | sai da turma |
| `meu_convite()`, `trocar_convite()`, `abrir_convite(aberto)` | professor aprovado | vê, troca, abre ou fecha o link |
| `meus_alunos()` | professor aprovado | nome, semestre e data dos alunos com e-mail confirmado |
| `remover_aluno(aluno)` | professor aprovado | tira um aluno da própria turma |
| `pedidos_de_professor()` | administrador com o código digitado | lista pedidos e professores, com e-mail |
| `decidir_professor(pessoa, liberar, visto)` | administrador com o código digitado | aprova, recusa ou tira. Para aprovar, `visto` traz os dados da tela, que precisam ser os atuais |
| `recomecar_cadastro()` | quem acabou de digitar o código do e-mail, sem a senha da conta | apaga o cadastro que outra pessoa começou com esse e-mail |
| `registrar_erro(...)` | quem entrou | registra um erro do site; até 20 diferentes por hora por pessoa e 300 no total |
| `apagar_minha_conta()` | quem digitou a senha há menos de 2 minutos | apaga a conta |

**Internas, fechadas para o site:** `fechar_tabela`, `texto_curto`, `vincular`, `novo_usuario`, `novo_vinculo`, `travar_ies` e `conferir_fator`.

**Conferências, que as outras funções chamam:** `dois_fatores_ok`, `exigir_dois_fatores`, `exigir_professor` e `exigir_administrador`.

## 6. Gatilhos

| Gatilho | Quando | O que faz |
|---|---|---|
| `simpaa_novo_usuario` | conta criada | cria o perfil com os dados do cadastro, cortados em 80 letras |
| `simpaa_novo_vinculo` | e-mail confirmado | registra o pedido de professor ou entra na turma do link |
| `simpaa_travar_ies` | perfil alterado | recusa trocar a instituição de professor e de aluno de turma, e o nome e o curso de professor aprovado |
| `simpaa_conferir_fator` | duas etapas ligadas ou desligadas | recusa sem a senha digitada há menos de 2 minutos |

Um link trocado ou fechado antes da confirmação não impede o cadastro: a conta nasce sem turma.

```mermaid
sequenceDiagram
  participant E as Estudante
  participant S as Site
  participant L as Login do Supabase
  participant B as Banco
  E->>S: abre /convite#código
  S->>B: ver_convite(código)
  B-->>S: nome, curso e instituição do professor
  E->>S: preenche e aceita os termos
  S->>L: signUp com os dados e o código
  L->>B: conta criada
  B->>B: gatilho cria o perfil
  L-->>E: e-mail com o código
  E->>S: digita o código
  S->>L: confere o código e entra com a senha
  L->>B: e-mail confirmado
  B->>B: gatilho confere o link e põe na turma
```

## 7. Apagar uma conta

`apagar_minha_conta` remove a linha de `auth.users`, e o resto sai em cascata.

| Quem apaga | O que sai | O que continua |
|---|---|---|
| Estudante | perfil e vínculo | a turma |
| Professor | perfil, pedido, link e vínculos da turma | contas dos alunos, agora sem turma |
| Administrador | perfil e cadastro de administrador | decisões que tomou, sem o nome dele |

A cópia de segurança semanal guarda os dados por mais 30 dias, e os registros dos fornecedores seguem o prazo de cada um, como diz a Política de Privacidade.

## 8. Scripts e conferência

| Script | O que faz | Roda de novo? |
|---|---|---|
| `01-dois-fatores.sql` | base fechada e regra das duas etapas | sim |
| `02-perfis.sql` | perfis | sim |
| `03-acessos.sql` | professores, links, turmas e administrador | sim |
| `04-excluir-conta.sql` | apagar a própria conta | sim |
| `05-administrador.sql` | cadastra o administrador | sim, com o e-mail preenchido só na hora |
| `07-registro-de-erros.sql` | registro de erros | sim |
| `08-senha-nas-duas-etapas.sql` | senha para ligar e desligar as duas etapas; rode antes do `06` | sim |
| `06-conferencia.sql` | confere tudo, sem mudar nada | sim, sempre que algo mudar |

**Para criar uma tabela nova:** chame `fechar_tabela`, dê só as permissões necessárias, crie a regra de RLS, ponha um teste em `supabase/testes`, rode `npm test` e depois o script `06` no projeto real.

## 9. Pontos de atenção

| Ponto | Efeito | O que fazer |
|---|---|---|
| O plano gratuito não tem cópia de segurança e para depois de uma semana com pouco uso | perda de dados, ou site fora do ar nas férias | duas rotinas do GitHub: cópia semanal cifrada e leitura diária (`supabase/LEIA-ME.md`) |
| Restaurar uma cópia ainda não foi testado num projeto real | a cópia pode não voltar como esperado | restaurar uma vez num projeto de testes |
| Falta confirmar o administrador no projeto real | ninguém aprova professores | scripts `05` e `06` |
| O aceite dos termos não guarda histórico | só a última versão aceita fica registrada | aceitar no piloto; tabela própria se virar exigência |
| O login é imitado nos testes | uma diferença do Supabase real passaria | script `06` e um cadastro de verdade antes da aula |
| `server/banco.sql` descreve a tabela antiga do MySQL | pode confundir | não faz parte deste banco |
