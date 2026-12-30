# Arquitetura do SimPAA

Como o sistema é montado e por quê. Situação em 29/12/2026, com o site no ar. O banco tem um [documento próprio](BANCO.md).

## 1. Visão geral

O SimPAA é um site estático. **Os cálculos rodam no navegador**, e o Supabase cuida do login, dos perfis e das turmas. Não há servidor próprio.

```mermaid
flowchart LR
  subgraph N["Navegador"]
    T["Telas em React"] -->|dados de entrada| C["Motor de cálculo"]
    C -->|resultados| T
    T --> A["Excel e JSON"]
  end
  H["Vercel"] -->|arquivos do site| N
  T -->|"HTTPS, chave publicável"| S
  subgraph S["Supabase"]
    L["Login"] --> B[("Postgres com RLS")]
  end
  L -->|"e-mails"| G["SMTP do Gmail"]
```

| Parte | Tecnologia |
|---|---|
| Site | React 19, React Router 7, Vite 7 |
| Visual | Tailwind 4 e CSS próprio (`index.css`, `entrada.css`, `simulador.css`, `legal.css`) |
| Gráficos | Chart.js 4 |
| Formulários | Formik e Yup no login e no cadastro; conferência própria no simulador |
| Login e banco | Supabase (Auth e Postgres) |
| Testes | Vitest, com PGlite (Postgres em memória) para o banco |
| Hospedagem | Vercel, configurada em `vercel.json` |
| Rotinas | GitHub Actions: testes a cada envio, leitura diária e cópia semanal do banco |

## 2. Camadas

Cada camada só conhece as que estão abaixo dela. O motor não sabe que existe tela.

```mermaid
flowchart TD
  P["pages e components: telas"] --> U["usina: o que cada tela mostra, confere e exporta"]
  P --> X["context e services: sessão e Supabase"]
  P --> K
  U --> K["calculos: modelos da usina, sem tela"]
  U --> UT
  X --> UT["utils: regras pequenas e textos"]
  P --> UT
```

| Pasta em `src` | Responsabilidade |
|---|---|
| `calculos` | fórmulas e ordem das etapas |
| `usina` | descrição dos campos e dos equipamentos, sensibilidade, exportação e tutorial |
| `pages`, `components`, `Routes` | telas, peças e rotas |
| `context` | sessão, perfil, vínculo e papel de quem entrou |
| `services` | todas as chamadas ao Supabase |
| `utils` | senha, erros, números, arquivos e termos |

## 3. Motor de cálculo

| Arquivo em `src/calculos` | Papel |
|---|---|
| `PrevAcucarLib.js`, `PrevDestLib.js`, `PrevVapLib.js` | fórmulas de cada equipamento |
| `simulacao.js` | ordem das etapas e conferência física (temperaturas, vapor, mix) |
| `usina.js` | a usina inteira com um formulário só, e a usina sorteada |
| `oscilacaoMix.js` | 21 pontos de mix e a receita |
| `safra.js` | 210 dias, sorteio com semente e 13 safras |
| `cenarioBase.js` | valores com que as telas abrem |

### Ordem de uma simulação

```mermaid
flowchart LR
  E["Moenda"] -->|caldo da fábrica| F1["Regeneradores, sulfitação, caleação, trocadores"]
  F1 --> F2["Balão flash, filtro rotativo, decantador, peneira"]
  F2 --> F3["Evaporadores"] --> F4["Cozedores"] --> AC(["Açúcar"])
  F2 -->|lodo| FP["Filtro prensa"]
  E -->|resto do caldo| M["Tanque de mistura"]
  F4 -->|mel final| M
  FP -->|filtrado| M
  M --> FE["Fermentação"] --> D["Colunas AA1 e B"] --> ET(["Etanol"])
  D -.->|vinhaça aquece o caldo| F1
  E -.->|umidade e sólidos do bagaço| CA["Caldeiras"] --> EN(["Vapor e eletricidade"])
```

- **Evaporadores, duas vezes:** a primeira conta acha o xarope; a segunda inclui o vapor desviado para os trocadores.
- **Bagaço das caldeiras:** a quantidade queimada é digitada. Da moenda vêm a umidade e os sólidos que ficaram no bagaço.
- **Mix de 0%:** a fábrica não roda, e o resultado dela vem vazio.
- **Safra:** o sorteio usa um gerador com semente (`mulberry32`). O mesmo número repete a mesma safra. A conta cede a vez à tela a cada 30 dias simulados, para mostrar o andamento.

## 4. Caminho dos dados no simulador

1. A pessoa preenche. O rascunho fica em `Home.jsx`, que envolve as telas, e por isso não se perde ao trocar de tela.
2. `conferir` (`usina/formulario.js`) para no primeiro campo vazio ou fora do limite.
3. O motor calcula, e `simulacao.js` recusa dados que não fecham fisicamente.
4. A tela mostra o resultado, compara com o cenário A e calcula a sensibilidade.
5. `utils/arquivos.js` monta o `.xlsx` no navegador, sem biblioteca.

Nada disso sai do navegador. Recarregar a página apaga as simulações.

**No armazenamento do navegador ficam só:** a sessão do Supabase, o aviso de senha em recuperação (`simpaa_senha_nova`) e a marca de tutorial visto (`simpaa-tutorial`).

## 5. Rotas e acesso

| Rota | Quem abre |
|---|---|
| `/`, `/signup`, `/convite`, `/redefinir-senha`, `/nova-senha` | todos |
| `/termos`, `/privacidade` | todos |
| `/home/inicio`, `/home/simulacao`, `/home/oscilacao-mix`, `/home/planejamento-safra` | quem entrou |
| `/home/conta` | quem entrou |
| `/home/turma` | professor aprovado |
| `/home/pedidos` | administrador |

Antes de abrir `/home`, `RouteApp.jsx` confere, nesta ordem:

```mermaid
flowchart LR
  A{"Entrou?"} -->|sim| B{"Trocando senha esquecida?"}
  B -->|não| C{"Falta o código de duas etapas?"}
  C -->|não| D{"Aceitou os termos atuais?"}
  D -->|sim| E["Lê perfil, vínculo e papel"] --> F["Abre a tela"]
```

**A tela só organiza.** Quem escreve o endereço à mão ou chama o Supabase direto encontra as mesmas regras no banco. A exceção é o aceite dos termos, conferido só na tela.

## 6. Segurança

| Camada | Proteção |
|---|---|
| Senha | 12 caracteres ou mais, com minúscula, maiúscula, número e símbolo |
| Conta | só abre com o código do e-mail e a senha, digitados juntos no site |
| Duas etapas | app autenticador (TOTP). Quem ativou não lê nem grava nada antes do código |
| Ações sensíveis | trocar a senha, ligar ou desligar as duas etapas e apagar a conta pedem a senha de novo. O servidor também confere |
| Link de senha esquecida | fluxo PKCE: só abre sessão no navegador que fez o pedido |
| Link da turma | o código vem depois do `#`, que o navegador não envia ao servidor do site |
| Chaves | o site só aceita a chave publicável; `supabase.js` recusa a secreta (`sb_secret_`) |
| Cabeçalhos | CSP sem scripts de fora, e o site não abre dentro de outra página (`vercel.json`) |
| Banco | RLS em toda tabela e funções que conferem quem chama. Ver [banco](BANCO.md) |

### Quando algo quebra

- `LimiteDeErro.jsx` mostra um aviso no lugar da tela, e o menu continua funcionando.
- `registroDeErros.js` limpa o erro e chama `registrar_erro` no banco. Só vale para quem entrou.
- `main.jsx` recarrega a página quando uma publicação nova apagou o arquivo da tela que a pessoa tentou abrir.

## 7. Ambientes

| Variável do `.env` | Uso |
|---|---|
| `VITE_SUPABASE_URL` | endereço do projeto |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | chave publicável |
| `VITE_EMAIL_CONTATO` | e-mail nos Termos, na Privacidade e em Quem faz |
| `MYSQL_*`, `SERVER_PORT` | só o `server` antigo |

Tudo que começa com `VITE_` vai para o navegador. Chave secreta nunca entra ali.

| Branch | Uso |
|---|---|
| `v1.0` | versão do TCC |
| `develop` | trabalho |
| `production` | versão estável: a Vercel publica cada envio |

**Comandos:** `npm run dev`, `npm test`, `npm run build`, `npm run lint` e `npm run referencia`.

## 8. Testes

| Onde | O que prova |
|---|---|
| `src/calculos/testes` | cenário base, telas que concordam entre si, 300 usinas sorteadas, casos de Hugot e Rein |
| `referencia.json` | nenhum resultado muda sem aparecer na diferença do git |
| `src/pages/testes` | toda tela desenha sem quebrar, com cada tipo de conta |
| `src/usina/testes` | limites na exportação, e versão nova quando um cálculo muda |
| `src/utils/testes` | senha, código, mensagens de erro e aceite |
| `supabase/testes` | os scripts `.sql` num Postgres em memória, com tentativas de burlar cada regra |

Em 29/12/2026, 385 testes passam, também no GitHub a cada envio, e a compilação termina sem erro. O `referencia.json` é gerado pelo próprio código: ele acusa mudança, mas não prova que o modelo está certo.

## 9. Decisões e o que custam

| Decisão | Por quê | O que custa |
|---|---|---|
| Cálculo no navegador | sem servidor para manter, resposta imediata e nenhum custo por simulação | fórmulas públicas, e o professor não vê as simulações |
| Supabase no lugar de Express e MySQL | login pronto e regras de acesso no banco | depende de um fornecedor e dos limites do plano gratuito |
| Regras em funções do banco | valem para a tela e para quem chama direto | a regra fica em SQL, longe do código da tela |
| Estado em `Home.jsx`, sem biblioteca | três telas, três blocos de dados | recarregar perde tudo |
| Excel montado à mão | nenhuma biblioteca a mais | sem recursos avançados, como gráficos na planilha |
| Telas carregadas ao abrir | o login não baixa o simulador | uma espera curta na primeira abertura |

## 10. Dívidas técnicas

| Dívida | O que fazer |
|---|---|
| A CSP do `vercel.json` aceita qualquer projeto em `*.supabase.co` | trocar pelo endereço do projeto, para o site só falar com ele |
| O `.env.example` não tem as três variáveis `VITE_` e traz `SUPABASE_API_URL` e `SUPABASE_API_KEY`, que o código não lê | alinhar com o [guia do banco](../supabase/LEIA-ME.md) |
| O `server` antigo segue no projeto, e o `npm run dev` ainda o inicia. Só atende o próprio computador | não publicar; decidir se sai. Com ele saem `express`, `mysql2`, `bcrypt`, `dotenv` e `concurrently` |
| `imagem_fundo.png` (2,9 MB), `Logo_Usina.png` e `icone.png` não são citados pelo código e vão para o site | apagar, se ninguém os usar fora daqui |
| O arquivo principal tem 654 kB (200 kB comprimido) | separar só se o login demorar no celular |
| Sem arquivo de licença | decidir; ver o [PRD](PRD.md#12-decisões-em-aberto) |
