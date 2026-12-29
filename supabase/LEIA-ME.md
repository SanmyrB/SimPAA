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

3. Ajuste o painel, na tabela mais abaixo.
4. No `.env` do projeto, preencha as três linhas. As duas primeiras estão em Project Settings › API Keys, e a chave é a **publicável**. A terceira é o e-mail que aparece em Termos, Privacidade e Quem faz; sem ela, o site mostra só o nome:

   ```
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   VITE_EMAIL_CONTATO=
   ```

5. `npm run dev`, crie a sua conta no site e confirme o e-mail.
6. Troque o e-mail no `05-administrador.sql` e rode no SQL Editor. Não envie esse arquivo ao GitHub com o e-mail preenchido.
7. No site, em Minha Conta, ative a verificação em duas etapas. Sem ela, o banco não deixa aprovar professores.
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

Os nomes podem mudar um pouco conforme a versão do painel.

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
4. Teste no site publicado: cadastro, link do e-mail, login com as duas etapas e troca de senha.

A política de segurança (CSP) do `vercel.json` só deixa o site falar com ele mesmo e com endereços `supabase.co`.

## Erros do site

Para ver o que quebrou, no SQL Editor:

```sql
select id, vezes, ultimo_em, pagina, mensagem, versao
  from public.erros_do_site order by ultimo_em desc limit 50;
```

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

As simulações rodam no navegador e não guardam nada no banco. As fórmulas são públicas neste repositório.

## O que o site envia no cadastro

Em `signUp`, `options.data` leva `nome`, `ies`, `curso`, `semestre` e um destes: `tipo: "professor"` ou `convite: "<código do link>"`. Sem nenhum dos dois, nasce uma conta própria de estudante.

**Celular perdido:** confirme que é a pessoa, e remova o app autenticador dela em Authentication › Users.

## Testes

`npm test` roda os scripts num Postgres em memória (`testes/`) e tenta burlar cada regra. O login do Supabase é imitado ali: o projeto real precisa da conferência do passo 8.
