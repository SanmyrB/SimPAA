# Login e banco no Supabase

O site fala direto com o Supabase, sem servidor próprio. Quem protege os dados é o banco: esconder um botão na tela não protege nada.

## Ordem para ligar

1. No Supabase, crie um projeto só para o SimPAA.
2. No **SQL Editor**, rode os scripts abaixo, um de cada vez. Cada um termina com uma tabela, e todas as linhas devem sair "OK". Todos podem rodar de novo sem estragar.

   | Script | O que faz |
   |---|---|
   | `01-dois-fatores.sql` | o que for criado depois nasce fechado; quem ativou as duas etapas não lê nada sem o código |
   | `02-perfis.sql` | nome, instituição, curso e semestre; cada pessoa vê e muda só o próprio perfil |
   | `03-acessos.sql` | professores, link da turma, alunos e administrador |
   | `04-excluir-conta.sql` | a pessoa apaga a própria conta (LGPD) |
   | `07-registro-de-erros.sql` | quando uma tela quebra, o navegador avisa o banco. Sem ele o site funciona, mas ninguém fica sabendo |
   | `08-senha-nas-duas-etapas.sql` | ligar e desligar as duas etapas pede a senha também no banco |

3. Ajuste o painel, na tabela mais abaixo.
4. No `.env` do projeto, preencha as três linhas. As duas primeiras estão em Project Settings › API Keys, e a chave é a **publicável**. A terceira é o e-mail que aparece em Termos, Privacidade e Quem faz; sem ela, o site mostra só o nome:

   ```
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   VITE_EMAIL_CONTATO=
   ```

5. `npm run dev`, crie a sua conta no site e confirme o e-mail com o código.
6. No site, em Minha Conta, ative a verificação em duas etapas. Sem ela, o próximo passo não funciona.
7. Troque o e-mail no `05-administrador.sql` e rode no SQL Editor. Confira na resposta se a data das duas etapas é a da sua ativação. Não envie esse arquivo ao GitHub com o e-mail preenchido.
8. Rode `06-conferencia.sql`. Rode de novo sempre que criar uma tabela ou função.

**Nunca** ponha a chave secreta (`sb_secret_...` ou `service_role`) numa variável que começa com `VITE_`: essas variáveis vão para o navegador, e a secreta passa por cima de todas as regras do banco.

## Painel do Supabase

| Onde | O que marcar |
|---|---|
| Authentication › Providers › Email | **Confirm email** e **Secure email change** ligados |
| Authentication › Providers › Email | senha com no mínimo **12** caracteres, com minúscula, maiúscula, número e símbolo |
| Authentication › Providers › Email | **Require current password when updating** ligado |
| Authentication › Multi-Factor | **TOTP** ligado |
| Authentication › URL Configuration | Site URL com o endereço do site; em Redirect URLs, `http://localhost:5173/**` e o endereço publicado, com `/**` |
| Authentication › Sessions | token de acesso com validade de **15 minutos** |
| Authentication › Emails › SMTP | envio próprio de e-mails. Sem ele, o Supabase só manda para quem é do time do projeto |

| Authentication › Emails, avisos de segurança | se houver, ligue os de verificação em duas etapas ativada e removida |

Os nomes podem mudar um pouco conforme a versão do painel.

### Código no lugar do link

Com um link, basta um clique distraído para confirmar a conta que outra pessoa abriu com o seu e-mail. Em Authentication › Emails, troque o texto de dois modelos. **Nenhum dos dois pode ter `{{ .ConfirmationURL }}`.**

**Confirm signup**, assunto `Seu código do SimPAA`:

```html
<h2>Confirme o seu e-mail</h2>
<p>Digite este código no SimPAA para concluir o cadastro:</p>
<p style="font-size: 24px"><strong>{{ .Token }}</strong></p>
<p>Não foi você? Ignore este e-mail e não passe o código a ninguém.</p>
```

**Change email address**, assunto `Troca de e-mail no SimPAA`. O site não tem essa troca, e um pedido assim não veio dele:

```html
<h2>Pedido de troca de e-mail</h2>
<p>Alguém pediu para usar este e-mail em uma conta do SimPAA. O código é {{ .Token }}.</p>
<p>Não foi você? Ignore este e-mail e não passe o código a ninguém.</p>
```

O modelo de senha esquecida (**Reset password**) continua com o link.

### Atualizar um projeto que já funciona

1. Rode de novo o `03` e o `07`, depois o `08`, e por fim o `06`. Todas as linhas devem sair "OK".
2. Troque os dois modelos de e-mail acima.
3. Publique o site em seguida. Entre um passo e outro, cadastro e aprovação de professor ficam parados.
4. Crie uma conta de teste, digite o código e apague a conta.

### Envio de e-mails pelo Gmail do sistema

1. Na conta Google do sistema, ligue a verificação em duas etapas e crie uma **senha de app** (Conta Google › Segurança).
2. No Supabase, em Authentication › Emails › SMTP, ligue o envio próprio e preencha:

   | Campo | Valor |
   |---|---|
   | Sender email e Username | o e-mail do sistema |
   | Sender name | SimPAA |
   | Host e Port | `smtp.gmail.com` e `465` |
   | Password | a senha de app, e não a senha da conta |

3. Em Authentication › Rate Limits, confira o limite de e-mails por hora. Uma turma inteira se cadastrando na mesma aula pode passar dele.

A senha de app fica só no painel do Supabase: nunca no `.env` nem no repositório. O Gmail comum envia cerca de 500 e-mails por dia.

## Ao publicar

1. Na Vercel, importe o repositório e escolha a branch `production`. O `vercel.json` já diz que é um site Vite; a pasta `server` não é publicada.
2. Em Environment Variables, ponha só as três variáveis `VITE_` do passo 4. As `MYSQL_` ficam fora: o site não as usa.
3. Com o endereço do site em mãos, volte ao painel do Supabase, em Authentication › URL Configuration: ponha o endereço em Site URL e, com `/**` no fim, em Redirect URLs. Sem isso, os links dos e-mails abrem no endereço errado.
4. Teste no site publicado: cadastro, código do e-mail, login com as duas etapas e troca de senha.

A política de segurança (CSP) do `vercel.json` só deixa o site falar com ele mesmo e com endereços `supabase.co`.

## Rotinas do banco

| Rotina (`.github/workflows`) | Quando | O que faz |
|---|---|---|
| `manter-ativo.yml` | todo dia | cinco consultas pequenas, para o Supabase não pausar o projeto |
| `backup.yml` | toda segunda | copia os dados, cifra e guarda por 30 dias |

### Ligar

No GitHub, em Settings › Secrets and variables › Actions › **New repository secret**, cadastre:

| Segredo | Valor | Rotina |
|---|---|---|
| `VITE_SUPABASE_URL` | o mesmo da Vercel | diária |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | o mesmo da Vercel | diária |
| `SUPABASE_DB_URL` | Supabase › **Connect** › **Session pooler**, com a senha do banco no lugar de `[YOUR-PASSWORD]` | cópia |
| `BACKUP_SENHA` | uma senha sorteada, com 32 caracteres ou mais. No Git Bash: `gpg --gen-random --armor 1 32` | cópia |

- **Guarde a `BACKUP_SENHA` num gerenciador de senhas antes de cadastrar.** O GitHub não a mostra de novo, e sem ela nenhuma cópia abre.
- **Esqueceu a senha do banco?** Troque no Supabase, nas configurações do banco. O site não a usa. Prefira só letras e números: símbolos como `@` e `#` quebram o endereço.
- As rotinas só aparecem depois de chegar à `production`, a branch principal. Na aba **Actions**, rode cada uma em **Run workflow** e veja se fica verde.
- **Se falhar**, o GitHub avisa por e-mail. Antes de pausar, o Supabase também avisa, cerca de uma semana antes: abrir o projeto no painel evita a pausa.
- **Depois de 60 dias sem commit**, o GitHub desliga as rotinas de repositórios públicos. Religue em Actions › nome da rotina › **Enable workflow**.

### Restaurar

1. Baixe o arquivo na aba Actions, na execução do dia, e descompacte. No Git Bash, abra com `gpg -o dados.sql -d simpaa-AAAA-MM-DD.sql.gpg`, que pede a `BACKUP_SENHA`.
2. Num projeto novo do Supabase, rode os scripts `01`, `02`, `03`, `04`, `07` e `08`.
3. Com o `psql` instalado: `psql --single-transaction --variable ON_ERROR_STOP=1 --file dados.sql --dbname "ENDEREÇO_DO_PROJETO_NOVO"`.
4. Rode o `06`, refaça os ajustes do painel e troque o endereço e a chave na Vercel e nos segredos.
5. Apague de novo as contas excluídas depois da cópia, e apague o `dados.sql` do computador.

Todo mundo precisa entrar de novo, porque as sessões não vão na cópia.

## Erros do site

Para ver o que quebrou, no SQL Editor:

```sql
select id, vezes, ultimo_em, pagina, mensagem, versao
  from public.erros_do_site order by ultimo_em desc limit 50;
```

Se muitos erros chegarem na mesma hora, parte fica de fora. Quantos: `select * from public.erros_descartados order by hora desc;`

O `id` é o número que a pessoa vê no aviso e que vai no e-mail de "Problema ou sugestão". A `versao` é o commit publicado.

## Quem pode o quê

| Pessoa | Pode |
|---|---|
| Sem conta | criar conta, entrar e pedir senha nova; com o link, ver de qual professor ele é |
| Qualquer conta | usar o simulador, mudar o perfil e a senha, ativar as duas etapas, apagar a conta |
| Estudante | entrar numa turma pelo link e sair dela. Sem turma, a conta funciona igual |
| Professor aguardando ou recusado | o mesmo que qualquer conta, sem link |
| Professor aprovado | copiar, trocar e fechar o link; ver nome, semestre e data dos alunos; tirar da turma |
| Administrador | aprovar, recusar e tirar professores |

- **O cadastro só pede.** Quem escolhe "Professor" cria um pedido; ninguém vira professor sem o administrador.
- **Conta própria é aberta:** qualquer pessoa com e-mail confirmado entra como estudante. Ela não vê dados de ninguém.
- **Tirar um aluno da turma** não apaga a conta dele. Com o link aberto, ele pode voltar: troque o link também.
- **A instituição fica travada** para professor e para quem está numa turma.
- **O nome e o curso ficam travados** depois que o professor é aprovado, porque o link da turma os mostra. Para corrigir um deles, no SQL Editor:

  ```sql
  update public.perfis set nome = 'NOME CERTO'
   where id = (select id from auth.users where email = 'EMAIL');
  ```
- **Antes de aprovar um professor,** confirme com ele por outro meio que o pedido é dele.

As simulações rodam no navegador e não guardam nada no banco. As fórmulas são públicas neste repositório.

## O que o site envia no cadastro

Em `signUp`, `options.data` leva `nome`, `ies`, `curso`, `semestre` e um destes: `tipo: "professor"` ou `convite: "<código do link>"`. Sem nenhum dos dois, nasce uma conta própria de estudante.

**Celular perdido:** confirme que é a pessoa e remova o app autenticador dela no SQL Editor. O botão do painel pode ser recusado pelo script `08`:

```sql
delete from auth.mfa_factors
 where user_id = (select id from auth.users where email = 'EMAIL');
```

## Testes

`npm test` roda os scripts num Postgres em memória (`testes/`) e tenta burlar cada regra. O login do Supabase é imitado ali: o projeto real precisa da conferência do passo 8.
