# SimPAA - Simulador de Produção de Açúcar e Álcool

Plataforma web que simula a produção de açúcar, etanol e vapor de uma usina. Trabalho de Conclusão de Curso de Sanmyr B. M. Albuquerque (UFMS, 2026).

**Use em [sim-paa.vercel.app](https://sim-paa.vercel.app).**

- Documentos do sistema: [requisitos (PRD)](docs/PRD.md), [arquitetura](docs/ARQUITETURA.md) e [banco de dados](docs/BANCO.md)
- [Texto do TCC](docs/tcc/TCC.pdf), também [no repositório da UFMS](https://repositorio.ufms.br/items/67de6282-61a4-4a0e-830f-30c3128aaa00), e [apresentação](docs/tcc/apresentacao.pdf). **Os números mudaram:** no cenário base, o TCC dá 15.084 sacas e 672 m³ por dia, e o sistema, depois das correções, 11.989 e 684,5

## Branches

| Branch | Conteúdo |
|---|---|
| `v1.0` | versão apresentada no TCC, com `sistBack` e `sistFront` separados, sem os atalhos de login das contas de teste |
| `production` | versão estável, a que as pessoas usam |
| `develop` | mudanças em andamento; vão para a `production` depois de testadas |

## Como as partes conversam

```mermaid
flowchart LR
  P["Pessoa no navegador"] --> S["src: site em React"]
  S -->|dados de entrada| C["src/calculos: modelos da usina"]
  C -->|resultados| S
  S -->|"login, perfis e turmas"| B[("Supabase: login e banco")]
```

- **Os cálculos rodam no navegador.** O servidor não participa da simulação.
- **Quem protege os dados é o banco.** As regras ficam na pasta `supabase`, e a tela só organiza.
- **O `server` antigo** (Express e MySQL) não é mais usado no login. Nenhuma tela o chama mais.

## Onde fica cada coisa

| Pasta | Conteúdo |
|---|---|
| `src/calculos` | modelos da usina, sem nada de tela: `Prev*Lib.js` têm as fórmulas de cada equipamento; `simulacao.js`, a ordem das etapas; `usina.js`, a usina inteira com um formulário só; `oscilacaoMix.js` e `safra.js`, as simulações dessas telas; `cenarioBase.js`, os valores do cenário base do TCC |
| `src/calculos/testes` | testes dos cálculos |
| `src/usina` | `desenhos.js`, os desenhos dos equipamentos e o fluxograma; `equipamentos.js`, o que cada equipamento mostra; `formulario.js`, os dados de entrada; `sensibilidade.js` e `exportar.js` |
| `src/hooks` | envio de formulários |
| `src/pages`, `src/components`, `src/Routes`, `src/context` | telas, peças de tela, rotas e sessão |
| `src/services`, `src/utils` | conversa com o Supabase e regras do login |
| `supabase` | scripts `.sql` do banco, com o [guia para ligar](supabase/LEIA-ME.md) e os testes deles |
| `server` | API antiga em Express (`index.js`) e tabela de usuários do MySQL (`banco.sql`) |
| `public/img` | imagens |
| `docs` | requisitos (`PRD.md`), arquitetura (`ARQUITETURA.md`) e banco (`BANCO.md`) |
| `docs/tcc` | texto e apresentação do TCC |

## Antes de publicar

A `production` vai direto para o ar. Antes de enviar para ela:

1. `npm run conferir`: testes, ESLint e build, como no GitHub.
2. Abrir no navegador cada tela que mudou, no computador e no celular.
3. Mudou um cálculo? `npm run referencia`, `VERSAO_DO_CALCULO` nova e conferir se os textos da tela e os limites ainda valem.
4. Mudou um `.sql`? Rodar no Supabase antes, e depois o `06`.
5. Depois do envio: abrir o site publicado, entrar e refazer o cenário base.

## Rodar no computador

Precisa do Node 20.19 ou mais novo e de um projeto no Supabase.

1. `npm install`
2. Siga o [guia do Supabase](supabase/LEIA-ME.md): scripts, painel e as três linhas do `.env`.
3. `npm run dev` e abra <http://localhost:5173>.

## Testes

`npm test` confere os cálculos e o login:

- `tcc.test.js`: os resultados do cenário base do TCC. Onde uma correção mudou o valor, o teste traz também o publicado.
- `simulacao.test.js`: cada etapa do cenário base, os 21 pontos da oscilação de mix e uma safra de 210 dias com sorteio fixo, comparados com `referencia.json`. Confere também se as telas concordam entre si.

- `conta.test.js`: o código do cadastro, inclusive quando outra pessoa se adiantou, e a saída sem internet.
- `login.test.js`: regra da senha, código de 6 números e mensagens de erro.
- `supabase/testes/seguranca.test.js`: roda os scripts `.sql` num Postgres em memória e tenta burlar cada regra.

Depois de mudar um cálculo, `npm run referencia` regrava esse arquivo com os resultados novos. A diferença no git mostra o que a mudança causou.

## O que mudou desde o TCC

Toda mudança no sistema é registrada aqui, da mais nova para a mais antiga. O ponto de partida é a branch `v1.0`.

### Mudanças com base em Rein e Hugot

A marca 📖 mostra, em cada mudança abaixo, o que veio destes dois livros:

- **Hugot:** E. Hugot, *Manual da Engenharia Açucareira*, volumes 1 e 2.
- **Rein:** P. Rein, *Engenharia do Açúcar de Cana*.

| Mudança | Hugot | Rein |
|---|---|---|
| Poder calorífico do bagaço e eficiência das caldeiras | vol. 2, p. 957 e 974 | p. 710 a 712, 716, 717, 719 e 768 |
| Vapor gerado na safra | vol. 2, p. 973 e 974 | p. 768 |
| Aquecimento do caldo e demanda de vapor | vol. 1, p. 505 a 514 | p. 250, 253 e 260 |
| Calor latente do vapor | vol. 1, p. 504 e 512 | |
| Massa do bagaço | vol. 2, p. 948 e 950 | p. 154 |
| Extração da moenda e caldo diluído | vol. 1, p. 318 | p. 44, 45, 154, 155 e 838 |
| Embebição em 250% da fibra | vol. 1, p. 272 | p. 154 |
| Etanol na vinhaça e na flegmaça | | p. 841 |
| Corrente intermediária da coluna B | | p. 841 |
| Erros de cálculo: retenção do decantador | vol. 1, p. 496 | |
| Erros de cálculo: vapor dos evaporadores | vol. 2, p. 555 | p. 318 |
| Erros de cálculo: massa e volume do caldo | vol. 1, p. 513 | |

### 30/12/2026: Correções da auditoria de segurança

**Resultado:** as falhas que uma auditoria do código encontrou foram corrigidas. A mais importante deixava alguém criar uma conta com o e-mail de outra pessoa. Nenhum cálculo muda.

| Onde | Antes | Agora |
|---|---|---|
| Cadastro (`ConfirmarEmail.jsx`, `conta.js`) | o e-mail trazia um link. Quem clicasse confirmava a conta, mesmo criada por outra pessoa, com a senha dela | o e-mail traz um código, digitado no site junto com a senha. Se outra pessoa se adiantou, a conta dela é apagada e o cadastro recomeça |
| Duas etapas (`08-senha-nas-duas-etapas.sql`) | só a tela pedia a senha para ligar ou desligar | o banco também confere: senha digitada há menos de 2 minutos |
| Administrador (`05-administrador.sql`) | recebia o papel antes de ativar as duas etapas | o script só aceita conta com as duas etapas ativas e mostra quando foram ativadas |
| Aprovar professor (`03-acessos.sql`, `Pedidos.jsx`) | valia mesmo se a pessoa mudasse o perfil depois que a lista abriu | o banco confere se nome, e-mail, curso e instituição são os que estavam na tela |
| Professor aprovado (`03-acessos.sql`, `MinhaConta.jsx`) | podia trocar o nome e o curso que o link da turma mostra | ficam travados, como a instituição. O administrador muda pelo SQL Editor |
| Link da turma (`03-acessos.sql`) | quem se cadastrava sem confirmar o e-mail ficava na turma, sem o professor ver, mesmo com o link trocado | a entrada acontece ao confirmar o e-mail, se o link ainda valer |
| Sair (`conta.js`) | sem internet, a conta continuava aberta e a tela não avisava | a sessão deste navegador sempre fecha |
| Esqueceu a senha (`conta.js`) | pedir duas vezes seguidas mostrava se o e-mail tinha conta | a mesma resposta com ou sem conta |
| Registro de erros (`07-registro-de-erros.sql`) | umas 15 contas enchiam o limite de 300 por hora e calavam as outras | quem ainda não avisou nada na última hora sempre avisa um erro, e o que ficou de fora é contado |
| `server` antigo (`server/index.js`) | listava os e-mails sem login e atendia a rede toda | só atende o próprio computador, sem as listas, com limite de tentativas e sem detalhes do banco nos erros |

- **Ao publicar:** rodar `03`, `07`, `08` e `06`, e trocar o modelo de dois e-mails no painel. O passo a passo está no [guia do banco](supabase/LEIA-ME.md#código-no-lugar-do-link).
- **O que continua:** quem fala direto com o login do Supabase, sem passar pelo site, ainda consegue notar se um e-mail tem conta. Isso é do serviço, não deste código.
- **Testes:** os casos acima entraram em `seguranca.test.js` e `conta.test.js`. O cadastro também foi percorrido num navegador, com um Supabase imitado.

### 29/12/2026: Banco sempre ativo e com cópia de segurança

**Resultado:** o banco não para por falta de uso, e os cadastros podem ser recuperados. Nenhum cálculo muda.

- **Antes:** o plano gratuito do Supabase pausa o projeto depois de uma semana com pouco uso e não faz cópia dos dados.
- **Leitura diária** (`.github/workflows/manter-ativo.yml`): cinco consultas pequenas, que não trazem dado de ninguém nem usam a senha do banco.
- **Cópia semanal** (`.github/workflows/backup.yml`): cadastros, logins e turmas, cifrados, por 30 dias. Sessões abertas e registros de erro ficam fora.
- **Privacidade** (`Privacidade.jsx`, `legal.js`): a política passa a citar o GitHub e o prazo das cópias, e todos aceitam a versão nova.
- **Como ligar e restaurar:** [guia do banco](supabase/LEIA-ME.md#rotinas-do-banco).

### 29/12/2026: Água de embebição digitada

**Resultado:** a embebição vira um campo nas três telas. Com 250%, o valor inicial, nenhum número muda.

- **Antes:** era fixa em 250% da fibra, e não dava para estudar o efeito dela.
- **Agora:** campo "Água de embebição", em % da fibra, na Simulação, na Oscilação de Mix e na Safra (`formulario.js`, `safra.js`). Vai também para os arquivos exportados e para "O que mais mexe no resultado".
- **Cuidado:** a água só dilui o caldo, porque a extração é digitada. 📖 Na usina, mais água extrai mais (Hugot, p. 318). O formulário avisa para mudar as duas.
- **Limite:** até 500% da fibra, para pegar erro de digitação. Hugot (p. 272) mostra de 150% a 292%. Com muito pouca água, abaixo de uns 70% no cenário base, a conta não fecha e a tela avisa.

| Cenário base com | Açúcar (sacas/dia) | Etanol (m³/dia) | Vapor VE (t/h) | Vinho (°GL) |
|---|---|---|---|---|
| 150% | 12.145 | 681,9 | 74,3 | 8,63 |
| 250% | 11.989 | 684,5 | 90,7 | 7,67 |
| 300% | 11.915 | 685,9 | 99,3 | 7,26 |

### 29/12/2026: Equipamentos, régua e tabelas no celular

**Resultado:** a aba Açúcar cai de 11,5 para 3,9 telas. No computador nada muda, e nenhum cálculo muda.

- **Equipamentos** (`CartoesDeEquipamentos.jsx`): um aberto por vez. Os fechados mostram o nome e o primeiro número.
- **Régua do Mix** (`Mix.jsx`): acompanha os gráficos e a tabela, com o açúcar e o etanol do ponto escolhido.
- **Tabelas** (`simulador.css`): a do Mix cabe inteira na largura, a da Safra desliza com o mês preso, e os alunos e os pedidos viram lista.

### 29/12/2026: Fluxograma em pé no celular

**Resultado:** a usina aparece inteira na largura do celular. Antes só se via cerca de um terço dela, abaixo de 14 dados sorteados. No computador nada muda, e nenhum cálculo muda.

- **Desenho** (`usina/fluxograma.js`, `Fluxograma.jsx`): a cana desce e se divide em açúcar, à esquerda, e etanol, à direita. As peças, os números e as ligações são os mesmos do computador, e um teste confere isso.
- **Equipamento escolhido** (`Inicio.jsx`): uma faixa acompanha a tela com o nome e o número dele, e "Ver detalhes" leva aos resultados. Sem ela, tocar numa peça parecia não fazer nada, porque os detalhes ficam mais abaixo.
- **Dados sorteados:** ficam depois do desenho, num quadro que abre e fecha.

### 29/12/2026: SimPAA no celular

**Resultado:** as telas ficam sempre à mão e os formulários ficam curtos. No computador quase nada muda, e nenhum cálculo muda. Medido em 390 × 844:

| O quê | Antes | Agora |
|---|---|---|
| Topo | 314 px, com o menu, que sumia ao rolar | 61 px, e as telas numa barra fixa embaixo |
| Formulário da Simulação | 4,2 telas | 1,7 tela |
| Formulário da Safra | 4,5 telas | 1,4 tela |
| Botão de calcular | só no fim da página | sempre à vista |
| Celular deitado | os campos cortavam o número (15000 virava "150") | o número aparece inteiro |

- **Menu** (`Menu_Itens.jsx`, `opcoes.js`, `MenuDaConta.jsx`): Início, Usina, Mix e Safra ficam na barra. Minha Turma, Pedidos, o tutorial e "Problema ou sugestão" vão para o círculo da conta.
- **Formulários** (`Grupo.jsx`): cada grupo abre e fecha, e só o primeiro começa aberto. Um campo com erro abre o grupo dele e recebe o cursor.
- **Tutorial** (`Tutorial.jsx`): o cartão não cobre mais a parte explicada, e o primeiro não abre fora da tela.
- **Turma** (`MinhaTurma.jsx`): botão "Compartilhar", que abre os aplicativos do aparelho, como o WhatsApp.
- **Ajustes:** teclado decimal nos campos, abas da Simulação inteiras, unidade sempre embaixo do número, 44 px nos links da entrada e textos que não falam em "clicar" nem em Ctrl+C.

- **Testes** (`vite.config.js`): mais tempo para os demorados. Com o computador ocupado, eles paravam por tempo, sem haver erro.

### 29/12/2026: Limites do modelo na tela e proteção contra tela em branco

**Resultado:** a tela não afirma mais o que a conta não faz, e uma tela que quebra mostra um aviso no lugar da página em branco. Nenhum cálculo muda.

O que a tela diz:

- **Embebição** (`equipamentos.js`). Antes: "lava o bagaço e leva mais açúcar". Agora: diz que aqui a água só dilui o caldo, porque a extração é digitada. 📖 Na usina, mais água extrai mais (Hugot, p. 318).
- **"Sobra de vapor"** virou "Vapor que resta para colunas e cozedores". O número é o mesmo: ele nunca descontou esses dois consumos. A nota da safra passa a citar também os cozedores.
- **O que este modelo não considera** (`Limites.jsx`, textos em `usina/limites.js`): lista junto dos resultados das três telas, e também no Excel (aba Sobre) e no JSON.
- **Versão do cálculo:** aparece na tela e nos arquivos. Sem ela, uma correção no meio do semestre mudaria o gabarito sem ninguém notar.
- **Números do TCC e de hoje:** ao lado do link do TCC, aqui e em "Quem faz".

O que protege:

- **Tela que quebra** (`LimiteDeErro.jsx`): aviso com os botões "Recarregar a página" e "Contar o que aconteceu". O menu continua funcionando.
- **Publicação nova com o site aberto** (`main.jsx`): o arquivo antigo da tela some, e antes a página ficava em branco. Agora ela recarrega sozinha.
- **Registro de erros** (`supabase/07-registro-de-erros.sql`): o banco guarda a mensagem técnica, sem e-mail nem o que foi digitado, por 90 dias. A Política de Privacidade cita isso, e o aceite é pedido de novo.
- **Testes novos:** todas as telas desenham sem quebrar, com cada tipo de conta; os números do texto são os que o sistema calcula; e mudar um cálculo sem trocar a versão dele trava o teste.
- **GitHub** (`.github/workflows/testes.yml`): testes, ESLint e build a cada envio. O ESLint deixa de olhar o `server` antigo.

### 29/12/2026: Problema ou sugestão

**Resultado:** o menu ganha o botão "Problema ou sugestão", para a pessoa contar um erro ou propor uma melhoria. Antes, ela precisava achar o e-mail em "Quem faz".

- **Como funciona** (`RelatarProblema.jsx`): a pessoa escreve na janela e escolhe abrir no Gmail, abrir em outro e-mail ou copiar. A mensagem já leva a tela, a data, o navegador, a versão do site e o número do último erro. O site não envia nem guarda nada: quem envia é a pessoa.
- **Quando aparece:** só com `VITE_EMAIL_CONTATO` preenchido.
- **Privacidade** (`Privacidade.jsx`): a lista de dados passa a citar as mensagens recebidas.
- **Teste** (`relato.test.js`): textos com `&`, `%`, `#` e quebra de linha chegam inteiros ao e-mail.

### 29/12/2026: Pronto para publicar

- **Login no site publicado** (`vercel.json`): a política de segurança tinha um marcador no lugar do endereço do Supabase e bloquearia o login. Agora aceita endereços `supabase.co`.
- **No ar** em [sim-paa.vercel.app](https://sim-paa.vercel.app), com o endereço também no topo deste README.
- **Só o site vai para o ar:** a configuração diz que o projeto é um site Vite. O `server` antigo não é publicado.
- **Passo a passo:** em [`supabase/LEIA-ME.md`](supabase/LEIA-ME.md), na parte "Ao publicar".

### 29/12/2026: Documentos do sistema

**Resultado:** a pasta `docs` ganha três documentos. Nenhum código, cálculo ou tela muda.

- **[PRD](docs/PRD.md):** para quem é, o que o sistema faz, os limites do modelo e o que falta antes da primeira aula.
- **[Arquitetura](docs/ARQUITETURA.md):** camadas, ordem dos cálculos, rotas, segurança, decisões e dívidas técnicas.
- **[Banco](docs/BANCO.md):** tabelas, permissões, funções, gatilhos e o que sai ao apagar uma conta. Conferido num banco criado com os scripts.

### 29/12/2026: Conta no canto direito, tutorial e revisão item por item

**Resultado:** o menu lateral fica só com as telas, a conta vai para um círculo no canto direito, e cada tela ganha um tutorial. As telas passaram por uma revisão medida no navegador, em computador, tablet e celular.

- **Conta** (`MenuDaConta.jsx`): o círculo com as iniciais abre nome, curso, "Ver e editar perfil" e "Sair". Antes, um quadro no menu lateral ocupava o espaço das telas.
- **Menu lateral:** termina com um maço de canas desenhado (`canavial.svg`) e, embaixo do chão dele, "Quem faz", "Termos" e "Privacidade" numa linha só.
- **Tutorial** (`Tutorial.jsx`, textos em `usina/tutorial.js`): destaca uma parte da tela por vez. Abre sozinho no primeiro acesso e depois fica em "Como usar esta tela". Depois de calcular, mostra também os passos dos resultados.
- **Celular:** todas as telas ficam à vista no menu; antes, metade ficava escondida para o lado. Os botões e campos das telas do simulador têm 44 px de altura. "Vazão" e "Mix" não passam mais por cima do campo ao lado.
- **Números:** nome e valor ficam alinhados na linha toda, e a unidade não quebra mais no meio.
- **Letras e espaços:** as 39 combinações de tamanho e peso viraram 19, e os espaços seguem passos de 4 px.
- **Gráficos:** usam a letra da tela, e os meses aparecem sem inclinar (Abr, Mai...).
- **Tabela do mix:** "maior é melhor" no lugar da seta, e a linha escolhida ganha contorno.

A revisão usou as skills `impeccable`, `frontend-design` e [`unslop`](https://github.com/heydamir/unslop), de Damir Sokolovsky (CC BY 4.0). As cores dos gráficos, os desenhos e as funções não mudaram.

### 29/12/2026: Termos, Privacidade e Quem faz

**Resultado:** o site ganha as páginas `/termos` e `/privacidade` e a janela "Quem faz", nos moldes do hub pessoal do autor. Os textos são do SimPAA e dizem o que ele guarda de verdade.

- **Onde aparecem:** no pé das telas de entrada, no pé do menu e nas próprias páginas (`LinksLegais.jsx`).
- **Aceite** (`legal.js`): o cadastro só segue com a caixa marcada. Quem já tinha conta aceita no próximo acesso. A versão e a hora ficam no login do Supabase, sem script novo. Trocar `VERSAO_DOS_TERMOS` pede um novo aceite a todos.
- **Quem faz** (`QuemFaz.jsx`): autor, LinkedIn, este repositório e o [TCC no repositório da UFMS](https://repositorio.ufms.br/items/67de6282-61a4-4a0e-830f-30c3128aaa00).
- **E-mail de contato:** vem de `VITE_EMAIL_CONTATO`, no `.env`, para não ficar escrito neste repositório.

### 29/12/2026: Conta, turma e pedidos no visual novo

**Resultado:** as três telas ocupam a largura toda, com a explicação à esquerda e os campos à direita. Antes, Minha Conta tinha 576 px fixos e deixava o lado direito vazio. Nenhuma função mudou.

- **Espera:** enquanto a conta, a turma ou os pedidos carregam, aparece o contorno da tela, e não mais "Carregando...".
- **Apagar a conta:** o botão é vermelho, para não se confundir com os outros.

### 29/12/2026: Telas antigas apagadas

Saíram as cinco telas que as novas substituíram (açúcar, vapor, etanol, mix e safra), com as peças e os `hooks` que só elas usavam, e o pacote `axios`, sem uso. São 20 arquivos. O código continua no histórico e na branch `v1.0`. O ESLint passou de 15 erros para 2, os dois no `server` antigo.

### 29/12/2026: Pol do xarope calculada na safra

**Resultado:** nenhum dia da safra produz mais açúcar negativo, e o açúcar da safra sobe cerca de 45%.

- **Erro:** Brix do caldo, Pol do caldo e Pol do xarope eram sorteados um sem relação com o outro. A pureza do xarope ia de 62% a 85%, e em cerca de 1,5% dos dias ficava abaixo da pureza do mel final. A conta dava produção negativa nesses dias.
- **Caldo:** Brix e Pol agora usam o mesmo sorteio, porque cana mais madura tem os dois maiores. Nas faixas do formulário, a pureza do caldo fica de 79% a 85%.
- **Xarope** (`polDoXarope`): a pureza é a do caldo menos 1,2 ponto, a mesma diferença do cenário base do TCC (83,2% e 82,0%). O Início já usava essa conta. O campo da faixa saiu do formulário, que fica com 11 parâmetros.
- **Aviso:** se as faixas digitadas ainda derem um xarope menos puro que o mel, a tela avisa.

| Safra de 2 milhões de t, sorteio 2026 | Antes | Agora |
|---|---|---|
| Açúcar (sacas) | 918.749 | 1.328.785 |
| Etanol (m³) | 105.211 | 98.214 |
| Vapor VE (t) | 286.206 | 284.097 |
| Açúcar, da menor à maior das 13 safras (sorteio 1) | 862 a 990 mil | 1.309 a 1.350 mil |

A diferença de 1,2 ponto vem do TCC, e não dos livros. As outras telas não mudam.

### 29/12/2026: Planejamento de Safra no visual novo, com sorteio que se repete

**Resultado:** a tela mantém os cinco totais, os quatro gráficos e a tabela por mês, e ganha o número do sorteio, a comparação entre 13 safras e a exportação. As fórmulas de cada dia não mudam.

| | Antes | Agora |
|---|---|---|
| Sorteio dos 210 dias | outro a cada clique, sem como repetir | tem um número: o mesmo número dá a mesma safra em qualquer computador |
| Efeito de mudar uma entrada | misturado com o de um sorteio novo | aparece sozinho, porque o sorteio se repete |
| Peso do sorteio no total | não aparecia | menor e maior total em 13 safras com as mesmas faixas (`gerarSafras`) |
| Limite de faixa vazio | virava zero, sem aviso | a mensagem diz qual é, e o cursor vai para ele |
| Mínimo maior que o máximo | a conta seguia | não calcula e avisa |
| Nome das caldeiras | 1 e 2, com os dados das caldeiras 3 e 4 da tela de vapor | 3 e 4, como na Simulação da Usina |
| Gráficos (`GraficoMensal.jsx`) | altura dependia da largura da tela | dois por linha, na mesma altura |
| Exportar | não havia | Excel e JSON, com os meses, as 13 safras, as faixas e as entradas |

- **Andamento:** um aviso no canto mostra a porcentagem. Dá para trocar de tela enquanto simula, e o resultado continua lá na volta.
- **Tabela:** agora diz que o vapor das colunas de destilação não entra no balanço.
- **Campos divididos** (`Campo.jsx`, `GruposDeCampos.jsx`): saíram do formulário da usina e servem às três telas.
- **Início:** os dados sorteados ficam acima do fluxograma. Antes, ficavam no fim da página.
- **Testes** (`telaSafra.test.js`): as 13 safras, a conferência dos campos e a exportação.

### 29/12/2026: Oscilação de Mix no visual novo, com receita e exportação

**Resultado:** a tela mantém os cinco gráficos e a tabela com mapa de calor, e ganha a escolha de um mix, a receita e a exportação. As fórmulas não mudam: em cada mix, açúcar, etanol e vapor são os mesmos da Simulação da Usina.

| | Antes | Agora |
|---|---|---|
| Tabela, coluna do açúcar | dizia "↓ melhor", mas a cor tratava mais açúcar como melhor | "↑ melhor", igual à cor |
| Gráficos (`GraficosDoMix.jsx`) | altura dependia da largura da tela | dois por linha, na mesma altura, com o mix escolhido em destaque |
| Um mix específico | procurar a linha na tabela | uma régua mostra os números dele e o marca nos gráficos e na tabela |
| Dados de entrada | digitados de novo | podem vir da Simulação da Usina, e continuam ao trocar de tela |
| Campo vazio ou fora do limite | "Há um campo vazio nos dados de entrada", ou a conta seguia | a mensagem diz qual é, e o cursor vai para ele |
| Exportar | não havia | Excel e JSON, com os 21 pontos e os dados de entrada |

- **Troca de tela** (`Home.jsx`): cada tela abre no começo. Antes, ficava na rolagem da anterior.
- **Receita por mix** (`calcularReceitas`): com os preços da saca e do etanol, mostra a receita por dia de cada mix e o que rende mais. Não entram custos.
- **Peças divididas com a Simulação da Usina:** o formulário (`FormularioDaUsina.jsx`) e a exportação (`Exportar.jsx`) são os mesmos.
- **Testes** (`telaMix.test.js`): os 21 pontos contra a Simulação da Usina, a receita e a exportação.

### 29/12/2026: Simulação da Usina, uma tela só para açúcar, álcool e vapor

**Resultado:** um formulário calcula a usina inteira, e o resultado sai em Excel ou JSON. As fórmulas não mudam: no cenário base, os números são os mesmos das três telas de antes.

| | Antes | Agora |
|---|---|---|
| Telas (`Simulacao.jsx`) | Previsibilidade de Produção, de Vapor e de Álcool, cada uma com o seu formulário | uma tela, com as partes Resumo, Açúcar, Álcool e Vapor e eletricidade |
| Extração da moenda, caldo e mix na conta do vapor | fixos no cenário base (96%, 17,08 °Bx, 14,21 de Pol e 52%) | os do formulário |
| Pressão e temperatura do vapor e purga das caldeiras 3 e 4 | fixas no código | campos do formulário |
| Trocar o caldo de mix para vazão | abria em 350 m³/h, que não correspondia ao mix | a vazão vem do mix digitado, e o mix, da vazão |
| Campo vazio ou fora do limite | mensagem com o nome interno ("umidadeBagaço") | mensagem com o nome da tela, e o cursor vai para o campo |
| Mix de 0% | equipamentos da fábrica zerados ou sem valor | cada um avisa que está parado |
| Área do evaporador parado | campo na tela, sem efeito na conta | retirado; quem para é o evaporador marcado como "Parado" |
| Trocar de tela | perdia os dados digitados | os dados e os resultados continuam |

- **Exportação** (`exportar.js` e `arquivos.js`): vai a simulação inteira, com entradas, resultados, evaporadores efeito por efeito, índices e todos os valores calculados. O arquivo é montado no navegador, sem biblioteca nova.
- **Cenário A:** guarda uma simulação e mostra, em cada número da seguinte, o valor dela e a diferença.
- **O que mais mexe no resultado** (`sensibilidade.js`): refaz a conta com cada entrada 5% menor e mostra as oito que mais mudam o açúcar, o etanol ou o vapor VE.
- **Índices da usina:** açúcar, etanol, vapor e eletricidade por tonelada de cana, e as sobras de vapor e de bagaço.
- **Início:** ganhou "Simular a minha usina" e "Usar estes dados na simulação", que leva a usina sorteada para o formulário.
- **Aba lateral:** segue as medidas da do HUB, com 256 px (224 px em tela menor).
- **Testes** (`telaUsina.test.js`): formulário, sensibilidade, mix de 0% e de 100% e exportação.

### 29/12/2026: menu lateral novo e Início com a usina por dentro

**Resultado:** o Início deixa de ser uma frase de boas-vindas e mostra uma usina calculada, desenhada equipamento por equipamento. As fórmulas não mudam, e as telas de açúcar, vapor, álcool, mix e safra continuam no menu com o visual anterior.

| | Antes | Agora |
|---|---|---|
| Início (`Inicio.jsx`) | frase de boas-vindas | fluxograma de uma usina sorteada, com os resultados de cada equipamento |
| Chamada a `/api/coletores` no Início | feita a cada abertura; sem o servidor antigo, dava erro no console | removida: a tela não usava a resposta |
| Dados do usuário no menu (`Aside.jsx`) | nome, papel, curso, IES e e-mail | nome, papel, curso e IES; o quadro abre a conta, onde está o resto |
| Item "Minha Conta" (`Menu_Itens.jsx`) | no fim do menu | é o quadro com o nome, acima de Início |
| Menu no celular | coluna com um quinto da tela, cortando os textos | em cima da tela, na largura toda |
| Código das telas do simulador (`RouteApp.jsx`) | baixado inteiro já no login | cada tela é baixada ao ser aberta, com o lugar dela guardado enquanto chega (`Esqueleto.jsx`) |

- **Usina inteira** (`src/calculos/usina.js`): `simularUsina` calcula extração, fábrica, destilaria e caldeiras com um formulário só, usando as mesmas funções das telas. No cenário base, os resultados são iguais aos das telas separadas.
- **Usina sorteada** (`sortearUsina`): cana de 13 a 18 mil t por dia, mix de 40% a 65% e as faixas do Planejamento de Safra nos outros dados. A Pol sai do Brix e de uma pureza de 80% a 87%, para a cana fazer sentido. "Sortear outra usina" refaz as contas.
- **Fluxograma** (`Fluxograma.jsx`): cada equipamento abre os próprios números e gráficos, com o mouse ou pelo teclado. A animação tem um ícone de pausa, para quando sai da tela e não aparece para quem pede menos movimento.
- **Resultados que eram calculados e não apareciam:** filtro rotativo, peneira rotativa, lodo, taxa de evaporação, vinhaça, gás carbônico, para onde vai o calor do bagaço e a comparação do vapor gerado com o consumido.
- **Unidade:** nos evaporadores, cinco listas têm "kg/h" no nome, mas os valores estão em t/h. O Início mostra t/h. A janela de detalhes da tela antiga ainda mostra kg/h.
- **Valores do cenário base** (`src/calculos/cenarioBase.js`): saíram da pasta de testes, porque agora o Início também os usa.
- **Testes** (`usina.test.js`): a usina inteira contra as telas separadas, 300 usinas sorteadas e um valor para cada número e gráfico da tela.

### 29/12/2026: visual novo nas telas de entrada

**Resultado:** entrar, criar conta, link da turma, senha esquecida, senha nova e código de duas etapas ganham o visual novo. O funcionamento delas não muda.

- **Marca:** o colmo de cana que vira coluna de destilação (`public/img/marca.svg`), no lugar do logo com o nome antigo. O ícone da aba (`icone.svg`) substitui um arquivo que estava vazio.
- **Paisagem** (`Cena.jsx`): a estrada do canavial com a usina, desenhada, no lugar da foto. As folhas balançam, o vapor sobe, o sol gira e as nuvens passam. Ela carrega depois do formulário e não recomeça quando a pessoa troca de tela.
- **Pausa:** um ícone no canto para a animação. Ela já começa parada para quem pede menos movimento no computador ou no celular.
- **Área de login maior** (`MolduraDeEntrada.jsx` e `entrada.css`), com campos e botões maiores. No celular, a paisagem fica em cima do formulário; antes, sumia.
- **Cores e letra** (`index.css`): o azul-escuro e os cinzas de antes, mais o laranja como contraste. Os títulos usam a Sofia Sans Condensed (licença livre SIL OFL 1.1), guardada em `public/fontes`.

### 29/12/2026: poder calorífico do bagaço e eficiência das caldeiras

📖 **Base nos livros:** Rein (p. 710 a 712): composição e poder calorífico do bagaço, eq. 27.1 e 27.2. Rein (p. 716 e 717): perdas da caldeira, Tabelas 27.4, 27.6 e 27.7. Conferência com Rein (p. 719) e com Hugot (vol. 2, p. 957 e 974).

**Resultados:** no cenário base, o vapor de processo passa de 210 para 250 t/h, e a energia em cogeração, de 39 para 47 MW. Na safra, o vapor gerado passa de 573.405 para 737.379 t. Açúcar, etanol e vapor consumido não mudam.

- **Poder calorífico, antes:** a fórmula de Dulong dava 5,40 MJ/kg de bagaço úmido, cerca de 23% abaixo dos dois livros. O TCC já apontava esse desvio (p. 89 e 90).
- **Poder calorífico, agora** (`calPoderesCalorificos`): são as fórmulas de Rein, medidas em bagaço. Dão 7,02 MJ/kg, e a de Hugot dá 7,10. Contam a umidade, a cinza e os sólidos do caldo que a moenda não extraiu, que saem de `calcularMoenda`.
- **Eficiência, antes:** a fórmula de Siegert não contava direito a água do bagaço, que é a maior perda. Dava 87,3% e 91,0%.
- **Eficiência, agora** (`calEficienciaCaldeira`): é 100% menos seis perdas. A da água e a dos gases secos são calculadas. As outras quatro são as da Tabela 27.6 de Rein: 2,62% de bagaço não queimado, 0,47% de radiação, 0,13% da umidade do ar e 1% não contabilizado.
- **Duas bases:** a tela mostra a eficiência sobre o PCS, que Rein usa, e sobre o PCI, que se compara com a do TCC. A energia útil é a mesma nas duas.
- **Tela de vapor** (`prevVap.jsx`): três campos novos, a cinza do bagaço (2%) e a temperatura dos gases de cada caldeira (250 e 180 °C, antes fixa no código). Os detalhes das caldeiras 3 e 4, que não abriam, agora abrem e mostram cada perda.
- **Tela de safra** (`planSafra.jsx`): a eficiência digitada (82%) saiu. Entraram a temperatura dos gases e o excesso de ar de cada caldeira e a cinza do bagaço.
- **Avisos novos:** umidade acima de 60%, cinza acima de 15%, gases fora de 100 a 400 °C e excesso de ar fora de 0 a 150%.

| Cenário base | Antes | Depois |
|---|---|---|
| Poder calorífico inferior, bagaço úmido (MJ/kg) | 5,40 | 7,02 |
| Eficiência sobre o PCI, caldeiras 3 e 4 (%) | 87,3 e 91,0 | 78,3 e 84,1 |
| Eficiência sobre o PCS, caldeiras 3 e 4 (%) | não havia | 61,7 e 66,3 |
| Vapor de processo (t/h) | 210,4 | 249,9 |
| Vapor por kg de bagaço (kg) | 1,8 | 2,1 |
| Energia em cogeração (MW) | 39,4 | 46,8 |
| Energia em condensação (MW) | 49,2 | 58,5 |
| Vapor gerado na safra, média de 20 sorteios (t) | 573.405 | 737.379 |

A menor sobra de vapor num mês da safra, nos 20 sorteios, passa de 29.703 para 49.676 t.

**Conferência com os livros:**

| Valor | Livro | Programa |
|---|---|---|
| Eficiência do exemplo de Rein (p. 716), sobre o PCS | 68,06% | 67,8% |
| Vapor por kg de bagaço, seis casos de Rein (p. 719) | 1,94 a 2,38 kg | até 3% de diferença |
| Vapor por kg de bagaço no cenário base, Rein (p. 768) | 1,9 a 2,4 kg | 2,1 kg |
| Calor útil, dois casos de Hugot (vol. 2, p. 974) | 1.408 e 1.500 kcal/kg | até 10% de diferença |

**Limite conhecido:** a cinza é digitada, e muda o resultado. Com 4% em vez de 2%, o vapor de processo cai de 250 para 236 t/h. Rein mostra valores de 1,8 a 11% (p. 712).

Os testes novos estão em `caldeira.test.js`.

### 29/12/2026: vapor gerado na safra

📖 **Base nos livros:** Hugot (vol. 2, p. 973 e 974): calor para produzir 1 kg de vapor, e de 2 a 2,7 kg de vapor por kg de bagaço. Rein (p. 768): de 1,9 a 2,4 t de vapor por t de bagaço.

**Resultados:** numa safra de 2 milhões de toneladas, o vapor gerado passa de 2.561.370 para 573.405 t (média de 20 sorteios). O TCC publicou 2.571.568 t. Açúcar, etanol e vapor consumido não mudam.

- **Antes:** a tela dividia a energia da caldeira por 0,6 MJ/kg, um campo digitado com o nome "ΔH Vapor Turbina". Esse valor é da ordem do que o vapor entrega na turbina. A caldeira gasta bem mais para produzir cada kg, e por isso a conta dava 7,3 kg de vapor por kg de bagaço.
- **Agora:** a energia sai da pressão e da temperatura do vapor e da temperatura da água, em `energiaDoVapor` (`safra.js`), com a mesma função da tela de vapor (`calEntalpiasVapor`). Dá 2,59 MJ/kg na caldeira 1 e 2,77 na 2.
- **Tela** (`planSafra.jsx`): o campo do ΔH saiu. A seção "Caldeiras" tem a eficiência, a pressão e a temperatura do vapor de cada caldeira e a temperatura da água. Os padrões são os da tela de vapor: 22 bar e 307 °C, 42 bar e 400 °C, e água a 105 °C.
- **Aviso novo:** pressão fora de 20 a 80 bar, vapor fora de 300 a 500 °C ou água a 150 °C ou mais, porque a tabela de vapor não vai além disso.

| Safra de 2 milhões de t, média de 20 sorteios | Antes | Depois |
|---|---|---|
| Vapor gerado (t) | 2.561.370 | 573.405 |
| Vapor de escape consumido na evaporação (t) | 284.134 | 284.134 |
| Vapor por kg de bagaço (kg) | 7,3 | 1,6 |

**A conclusão do TCC continua valendo:** o vapor gerado supera o consumido em todos os meses, mas com folga bem menor. A menor sobra num mês, nos 20 sorteios, é de 29.703 t.

**Limites conhecidos:**

- A relação de 1,6 fica abaixo da faixa dos livros, por causa do poder calorífico do bagaço, cerca de 20% menor que o deles (TCC, seção de discussão).
- O consumo conta só a evaporação. Falta o vapor das colunas de destilação e dos cozedores.

Oito testes novos: um compara a safra com a tela de vapor, e outro confere a relação entre vapor e bagaço.

### 29/12/2026: login no Supabase

**Resultado:** o login passa a ter a mesma segurança do hub pessoal do autor: senha forte, confirmação de e-mail, verificação em duas etapas e banco fechado por regras. As contas antigas do MySQL não são levadas: cada pessoa cria a conta de novo.

| | Antes | Agora |
|---|---|---|
| Sessão | um texto no navegador (`sessionStorage`), que qualquer pessoa podia escrever à mão | token assinado pelo Supabase, conferido pelo banco em cada pedido |
| Quem é quem | a própria pessoa digitava a área no cadastro | estudante ou professor. O professor só vale depois de o administrador aprovar |
| Turma | não havia | o professor aprovado recebe um link, conferido no banco. O estudante entra por ele ou cria uma conta própria |
| Senha | 6 caracteres | 12, com maiúscula, minúscula, número e símbolo |
| E-mail | sem confirmação | a conta só abre depois do link no e-mail |
| Senha esquecida | não havia | link por e-mail, que só abre no navegador que pediu |
| Duas etapas | não havia | app autenticador, opcional para as pessoas e obrigatório para o administrador |
| Lista de usuários | `/api/usuarios` entregava os e-mails sem login | só o administrador vê, depois do código |

- **Banco** (`supabase`): seis scripts. Toda tabela tem RLS, a regra restritiva das duas etapas e nenhuma permissão para quem não entrou. Professores, links e turmas só passam por funções, que conferem quem chama. As quatro áreas (açúcar, destilaria, caldeira e PCP) saíram: serviam a funcionários de uma usina, e o uso agora é de estudantes e professores.
- **Telas de entrada:** entrar, criar conta (`SignUp.jsx`, estudante ou professor), link da turma (`Convite.jsx`), redefinir senha, senha nova e código.
- **Telas de dentro:** minha conta (`MinhaConta.jsx`: perfil, turma, senha, duas etapas e apagar), minha turma (`MinhaTurma.jsx`, só para professor aprovado: link e alunos) e pedidos de professores (`Pedidos.jsx`, só para o administrador).
- **Simulador:** toda conta abre as cinco telas. Antes, cada área abria só a sua.
- **Link da turma:** o código vai depois do `#`, que o navegador não envia ao servidor do site.
- **Trocar a senha, desativar as duas etapas e apagar a conta** pedem a senha de novo, e o código de quem o ativou.
- **Cabeçalhos** (`vercel.json`): o site só roda scripts próprios, só fala com o Supabase e não abre dentro de outra página.

**Limites conhecidos:**

- Os testes usam um Supabase imitado. No projeto real falta rodar os scripts e a conferência (`06-conferencia.sql`).
- As simulações rodam no navegador. As fórmulas são públicas neste repositório.
- O `server` antigo ainda tem as rotas sem proteção. Não o publique.

59 testes novos cobrem as regras do banco e do login. Um deles confere se toda função que o site chama existe nos scripts, com os mesmos parâmetros.

### 29/12/2026: aquecimento do caldo e demanda de vapor

📖 **Base nos livros:** Hugot (vol. 1, p. 505 a 514): área, coeficiente e vapor dos aquecedores, com sangria do múltiplo efeito. Rein (p. 253): regenerador líquido-líquido, com caldo de 30 a 50 °C e condensado de 85 a 40 °C. Rein (p. 250 e 260): caldo a 102 a 104 °C antes do balão flash, e no máximo 105 °C.

**Resultados:** no cenário base, o vapor de escape passa de 80,3 para 90,7 t/h, porque o aquecimento do caldo agora entra na conta. O açúcar vai de 11.974 para 11.989 sacas por dia, e o etanol segue em 685 m³.

- **Antes:** a temperatura do caldo saía da geometria fixa dos equipamentos. Os regeneradores levavam o caldo de 27 a 36 °C, os trocadores a 99 °C, e o balão flash não evaporava nada. O vapor dos trocadores não entrava em nenhum balanço, e a evaporação desviava uma sangria fixa, sem ligação com ele.
- **Trocadores de calor** (`calcularTrocadores`): a temperatura de saída é digitada, com 105 °C de padrão. O programa calcula o vapor e a área para chegar nela, e quantos dos 8 trocadores do TCC (Tabela 6) entram em uso. O vapor vem do 1º efeito, na temperatura que a pressão de escape dá: 125 °C no cenário base.
- **Regeneradores** (`calcularRegeneradores`): a vinhaça ou o condensado aquece o caldo, no lugar do vapor a 75 °C (melhoria sugerida no TCC, p. 93). São digitadas a temperatura de saída (50 °C), a quantidade (4) e a temperatura do fluido quente (85 °C). Se o fluido não tiver calor bastante, o caldo sai mais frio, a tela avisa e o vapor completa.
- **Fluido disponível:** a vinhaça é a que a destilaria produz. O condensado é o do vapor dos efeitos, menos o último, que vai para o condensador barométrico.
- **Sangria** (`calcularEvaporadores`): é o vapor que os trocadores pedem, tirado do 1º efeito. A água total evaporada é a mesma, e muda só onde ela evapora: o 1º efeito evapora mais, e os seguintes, menos. As sangrias fixas (100/350 no 1º efeito e 14/350 no 2º) saíram.
- **Telas:** os cinco campos ficam em "Aquecimento do Caldo" (`CamposAquecimento.jsx`), nas telas de açúcar, etanol, mix e safra. A de açúcar ganhou os cartões do fluido quente, da área e da demanda de vapor.
- **Avisos:** temperaturas que não sobem, fluido mais frio que o caldo e vapor que não chega à temperatura pedida.

| Cenário base | Antes | Depois |
|---|---|---|
| Caldo na saída dos regeneradores | 36,3 °C | 50 °C |
| Caldo na saída dos trocadores | 99 °C | 105 °C |
| Vapor dos trocadores (t/h) | 39,3, fora do balanço | 35,5, dentro do balanço |
| Água evaporada no balão flash (t/h) | 0 | 3,5 |
| Vapor de escape (t/h) | 80,3 | 90,7 |
| Açúcar (sacas/dia) | 11.974 | 11.989 |
| Etanol (m³/dia) | 684,8 | 684,5 |
| Safra de 2 milhões de t, média de 20 sorteios: vapor VE (t) | 252.434 | 284.134 |

**Quanto o regenerador economiza:** sem ele (27 °C na saída), os trocadores pediriam 50,4 t/h, e o vapor de escape seria 101,8 t/h.

**Limites conhecidos:**

- O caldo da destilaria não passa pelo aquecimento. O caminho dele será revisto depois.
- Os quatro regeneradores precisariam de 75 m² cada, e os da Tabela 6 têm 26 m². A tela mostra a área necessária.
- O coeficiente do regenerador (1 kW/m²K) vale para velocidade acima de 1,5 m/s (Rein, p. 253). No cenário base ela é de 0,96 m/s.
- Com muito caldo indo para a fábrica, falta vinhaça: com mix de 100%, o caldo sai dos regeneradores a 34 °C.

Dezenove testes novos conferem a área com o exemplo de Hugot, o balanço de calor do regenerador, a sangria e os avisos.

### 29/12/2026: calor latente do vapor

📖 **Base nos livros:** Hugot (vol. 1, p. 504 e 512).

**Resultados:** o vapor dos trocadores de calor passa de 35,5 para 39,3 t/h, 11% a mais. Ele só aparecia nos detalhes, então açúcar e etanol não mudam. A parte seguinte do aquecimento o leva para o balanço.

- **Perda de calor:** a equação 19 do TCC (p. 49) dividia o calor latente por 0,95, e a perda diminuía o consumo. Agora multiplica, como no exemplo de Hugot (vol. 1, p. 512). A conta fica em `consumoVapor` (`PrevAcucarLib.js`).
- **Balão flash:** o calor latente usava a diferença de temperatura no lugar da temperatura (TCC, eq. 27). Agora é 607 − 0,7 × 99 = 538 kcal/kg, e não mais de 600. O balão evapora 13% a mais quando o caldo chega acima de 99 °C.

Três testes novos, um deles com o aquecedor de Hugot: 6,5 t/h de vapor levam 100 t/h de caldo de 30 a 67 °C.

### 29/12/2026: massa do bagaço

📖 **Base nos livros:** Hugot (vol. 2, p. 948 e 950) e Rein (p. 154).

**Resultados:** no cenário base, o bagaço passa de 147,15 para 168,26 t/h, e a sobra depois das duas caldeiras, de 25,10 para 46,21 t/h. O vapor de escape cai de 85,4 para 80,3 t/h, porque sai mais água no bagaço e menos no caldo. Açúcar e etanol quase não mudam.

- **Antes:** bagaço = fibra ÷ umidade. A umidade é a parte de água do bagaço, e a fibra fica na outra parte. A conta andava ao contrário: quanto mais úmido, menos bagaço saía. Ela também não contava os sólidos que a moenda deixa nele. No TCC, a equação 3 (p. 44) dá só a fibra, sem a umidade.
- **Agora:** bagaço = (fibra + sólidos não extraídos) ÷ (1 − umidade), em `calcularMoenda` (`PrevAcucarLib.js`). É a conta de Hugot (p. 948 e 950, eq. 42.9 e 42.11). No cenário base são 76,8 t/h de fibra, 3,6 de sólidos e 87,8 de água.
- **Prova com os livros:** o bagaço fica em 26,9% da cana, dentro dos 24% a 30% de Hugot (antes, 23,5%), com 2,1% de sólidos (Hugot: 2% a 4%). No exemplo de Rein (p. 154), a conta dá 31,34 t/h de bagaço e 110,66 t/h de caldo a 13,86 °Bx. No livro são 30,79 e 111,21 a 13,8, porque nele 0,28 t/h de fibra fina sai com o caldo.
- **Tela de vapor:** passa a usar a mesma moenda das outras telas (`simularExtracao`, em `useCalculationCald.js`). Como ela não pede o caldo, a extração nem o mix, usa os do cenário base: 17,08 °Bx, 14,21 de Pol, 96% e 52%. Antes eram 17 °Bx, 16 de Pol e 211 m³/h.
- **Aviso novo:** se a umidade for negativa, ou tão alta que o caldo sairia mais concentrado que o primário, as telas pedem para conferir os dados.

| Com 250% de embebição | Antes | Depois |
|---|---|---|
| Bagaço (t/h) | 147,15 | 168,26 |
| Sobra de bagaço (t/h) | 25,10 | 46,21 |
| Caldo misto | 669,88 t/h a 12,95 °Bx | 648,77 t/h a 13,37 °Bx |
| Açúcar (sacas/dia) | 11.934 | 11.974 |
| Etanol (m³/dia) | 686 | 685 |
| Vapor de escape (t/h) | 85,4 | 80,3 |
| Vinho | 7,43 °GL | 7,66 °GL |
| Mix de 50%: etanol (m³/dia) | 701 | 700 |
| Mix de 60%: etanol (m³/dia) | 626 | 625 |
| Safra de 2 milhões de t, média de 20 sorteios: açúcar (sacas) | 921.595 | 925.635 |
| Safra: etanol (m³) | 105.028 | 104.987 |
| Safra: vapor VE consumido (t) | 270.988 | 252.636 |

| Umidade do bagaço | 48% | 50% | 52,2% | 54% |
|---|---|---|---|---|
| Bagaço antes (t/h) | 160,03 | 153,63 | 147,15 | 142,25 |
| Bagaço depois (t/h) | 154,67 | 160,85 | 168,26 | 174,84 |

**Limite conhecido:** com outro Brix ou outra extração na tela de açúcar, a tela de vapor mostra um bagaço um pouco diferente, porque não tem esses campos. Com 94% de extração, a diferença é de 3,8 t/h.

Nove testes novos conferem a massa do bagaço, a faixa de Hugot, a sobra das caldeiras e os avisos. Em 1.600 casos sorteados, com a mesma massa de bagaço, todos os resultados saem iguais aos de antes.

### 28/12/2026: extração da moenda e caldo diluído pela embebição

📖 **Base nos livros:** Rein (p. 44, 45, 154, 155 e 838) e Hugot (vol. 1, p. 318).

**Resultados:** no cenário base, o açúcar passa de 16.184 para 11.934 sacas por dia, e o etanol, de 895 para 686 m³. A diferença era produção que a cana não tinha. O vapor de escape sobe de 64,1 para 85,4 t/h, porque há mais água para evaporar.

- **Antes:** o Brix e a Pol digitados são do caldo primário (TCC, p. 79), mas valiam para todo o caldo. A água da embebição entrava com esse Brix, e o caldo saía com 114,4 t/h de sólidos. A cana traz 90,4.
- **Agora:** os sólidos vêm da cana, e a água só dilui o caldo misto, que é o primário mais o secundário (TCC, p. 45). As contas estão em `calcularMoenda` (`PrevAcucarLib.js`):
  - caldo da cana = cana − 1,25 × fibra. Os 0,25 são a água presa à fibra, que não faz parte do caldo (Rein, p. 44 e 45);
  - Brix do caldo misto = Brix do primário × caldo da cana × extração ÷ caldo misto. A Pol segue a mesma conta, e a pureza não muda.
- **Campo novo:** "Extração da Moenda (%)", nas telas de açúcar, etanol, mix e safra. É a parte dos sólidos da cana que vai para o caldo; o resto fica no bagaço. O padrão é 96%, porque o exemplo de Rein (p. 154) tem 95,8%. Fora da faixa de 0% a 100%, a tela avisa.
- **Prova com o livro:** com os dados do exemplo de Rein (p. 154 e 155), a conta dá 111,21 t/h de caldo misto a 13,79 °Bx. No livro são 111,21 t/h a 13,8 °Bx.
- **Etanol na vinhaça e na flegmaça:** o padrão passa de 0,077 para 0,058 °INPM. O vinho ficou mais fraco, e com 0,077 a eficiência da destilaria cairia para 98,7%. Com 0,058 ela continua em 99%.
- **Telas:** o cartão "Vazão de Caldo Primário" vira "Vazão de Caldo Misto", o nome que o TCC dá a essa corrente, e mostra o Brix dela. O campo da vazão para a fábrica muda de nome do mesmo jeito.
- **Diagramas de fluxo:** estão desativados nas telas. Os dois arquivos (`FluxoCalculoAcucar.jsx` e `FluxoCalculoDest.jsx`) acompanham a mudança, para mostrarem o caldo que entra em cada etapa se voltarem a ser usados.

| Com 250% de embebição | Antes | Depois |
|---|---|---|
| Caldo misto (669,88 t/h) | 17,08 °Bx | 12,95 °Bx |
| Açúcar (sacas/dia) | 16.184 | 11.934 |
| Etanol (m³/dia) | 895 | 686 |
| Vapor de escape (t/h) | 64,1 | 85,4 |
| Mosto | 20,08 °Bx | 15,70 °Bx |
| Vinho | 9,66 °GL | 7,43 °GL |
| Mix de 50%: etanol (m³/dia) | 915 | 701 |
| Mix de 60%: etanol (m³/dia) | 814 | 626 |
| Safra de 2 milhões de t, média de 20 sorteios: açúcar (sacas) | 1.278.191 | 921.595 |
| Safra: etanol (m³) | 140.301 | 105.028 |
| Safra: vapor VE consumido (t) | 198.943 | 270.988 |

Mais água, com a mesma extração, não dá mais açúcar, só gasta mais vapor:

| Cenário base | 117,17% da fibra (TCC) | 250% da fibra |
|---|---|---|
| Caldo misto | 567,85 t/h a 15,27 °Bx | 669,88 t/h a 12,95 °Bx |
| Açúcar (sacas/dia) | 12.139 | 11.934 |
| Etanol (m³/dia) | 682 | 686 |
| Vapor de escape (t/h) | 61,6 | 85,4 |

**Limites conhecidos:**

- A extração é digitada. Na usina, mais água extrai mais açúcar (Hugot, p. 318), então quem mudar a embebição precisa mudar também a extração.
- O caldo vai para a fermentação sem ser concentrado, e por isso o vinho fica em 7,43 °GL. O usual é cerca de 9 (Rein, p. 838).
- Com 250% de embebição há mais caldo para aquecer, e ele chega ao balão flash a 98,7 °C (TCC, p. 82: 99,63). O balão trabalha a 99 °C, então não evapora nada. O código usa vapor a 102 °C no trocador; a tabela do TCC (p. 48) diz 110 °C.

Dez testes novos conferem os dois exemplos de Rein, a diluição, os avisos e o campo nas telas de mix e safra. Em 1.600 casos sorteados, com o mesmo Brix no caldo misto, todos os resultados saem iguais aos de antes.

### 28/12/2026: embebição em 250% da fibra

📖 **Base nos livros:** Hugot (vol. 1, p. 272) e Rein (p. 154).

**Resultados:** o cenário base passou de 13.716 para 16.184 sacas e de 758 para 895 m³ de etanol por dia. Esse ganho não existe em uma usina e foi corrigido na mudança acima.

- **Mudança:** `embebi_fibra` passa de 117,17% para 250%. No cenário base são 192 t/h de água, em vez de 90. Hugot (p. 272) mostra 150% e 292% em usinas de Java e do Havaí, e o exemplo de Rein (p. 154) usa 280%.
- **Por que o açúcar subiu:** a água entrava no balanço como caldo, com o Brix digitado. Com 250%, o caldo saía com 114,4 t/h de sólidos solúveis, e a cana traz cerca de 90.
- **Testes:** `tcc.test.js` continua com os 117,17% do TCC, para a comparação com o texto valer. Os outros usam os 250% das telas.

### 28/12/2026: embebição em % da fibra

**Resultados:** o cenário base, com 15.000 t de cana por dia, não muda. Fora dele, açúcar, etanol e vapor passam a acompanhar a cana moída.

- **Antes:** a água de embebição era fixa em 90 t/h (TCC, p. 42 e 44), e a % da fibra variava com a moagem. Essa água entra no balanço como caldo, com o Brix digitado. Por isso uma usina menor fazia açúcar demais, e até sem cana saíam 2.179 sacas por dia.
- **Agora:** a embebição é fixa em 117,17% da fibra, e a vazão de água é calculada (TCC, eq. 4, p. 45). Esse valor dá os mesmos 90 t/h no cenário base. Ele fica em `embebi_fibra`, na função `calcularMoenda` (`PrevAcucarLib.js`).
- **Telas:** o cartão "Embebição", nas telas de açúcar e de etanol, mostra a vazão de água e, abaixo, a % da fibra. Moagem zero dá aviso.
- **Coluna AA1:** as soluções eram procuradas de 0,5 em 0,5 t/h. Uma usina pequena ficaria sem nenhuma, e o etanol daria zero. O passo agora é proporcional à vazão do vinho.
- **Disponibilidade:** deixa de mudar a produção do dia, porque a cana do dia é a mesma e passa em menos horas. Com 80%, o cenário base dava 13.273 sacas; agora dá 13.713. As vazões por hora continuam mudando.

| Cana (t/dia) | Embebição antes (% da fibra) | Sacas por t: antes → depois | Litros de etanol por t: antes → depois |
|---|---|---|---|
| 5.000 | 352 | 1,205 → 0,915 | 66,6 → 50,6 |
| 10.000 | 176 | 0,987 → 0,915 | 54,6 → 50,6 |
| 15.000 | 117 | 0,914 → 0,914 | 50,6 → 50,6 |
| 20.000 | 88 | 0,878 → 0,914 | 48,6 → 50,6 |
| 30.000 | 59 | 0,842 → 0,914 | 46,6 → 50,6 |

| Safra de 2 milhões de t, média de 20 sorteios | Antes | Depois |
|---|---|---|
| Açúcar (sacas) | 1.131.572 | 1.070.914 |
| Etanol (m³) | 124.131 | 117.548 |
| Vapor VE consumido (t) | 176.826 | 168.001 |

**Limite, já corrigido na mudança de cima:** a água ainda não diluía o caldo. Com 200% da fibra, sairiam 11% mais caldo com o mesmo Brix, e portanto açúcar que não existe.

Cinco testes novos conferem os 90 t/h do cenário base, a produção por tonelada em 500, 5.000 e 30.000 t por dia e o aviso de moagem zero.

### 28/12/2026: destilação, etanol na vinhaça e na flegmaça

📖 **Base nos livros:** Rein (p. 841).

**Resultados:** só o etanol muda. No cenário base, passa de 672 para 758 m³ por dia. A eficiência da destilaria agora é calculada, e com os valores que a tela abre ela é de 99%.

- **Antes:** o 0,01 da Tabela 9 do TCC (p. 64) era fixo, e a vinhaça e a flegmaça saíam com 1% de etanol. Como as vazões delas são grandes, 12,2% do etanol do vinho se perdia.
- **Agora:** as telas de etanol, de mix e de safra têm dois campos novos, "Etanol na Vinhaça" e "Etanol na Flegmaça", em °INPM (% em massa).
- **Eficiência da destilaria:** etanol do hidratado ÷ etanol do vinho. Aparece na tela de etanol, ao lado da produção diária.
- **Valor padrão:** 0,077 °INPM nas duas correntes, cerca de 0,10 °GL. Com ele a eficiência do cenário base é de 99%, o valor que Rein (p. 841) diz ser comumente assumido.
- **Normalização retirada:** `colunaMN` dividia as três frações pela soma delas (TCC, eq. 77 a 80). Com 0,92, 0,07 e 0,01 a soma é 1 e nada mudava. Com outro teor na vinhaça, o 0,92 e o 0,07 mudariam também. São teores de correntes diferentes, e a soma não precisa ser 1.
- **Avisos:** a vinhaça não pode sair com teor igual ou maior que o do vinho, nem a flegmaça com o da flegma. Se isso for digitado, a tela avisa e não mostra resultado.

| Etanol na vinhaça e na flegmaça (°INPM) | Eficiência | Etanol (m³/dia) |
|---|---|---|
| 0 | 99,93% | 766 |
| 0,016 (0,02 °GL) | 99,74% | 764 |
| 0,077 (padrão) | 99,00% | 758 |
| 0,5 | 93,86% | 719 |
| 1 (valor fixo de antes) | 87,73% | 672 |

A linha de 0,02 °GL serve de prova: [Zanarotti (UFSCar, 2025, p. 20)](https://repositorio.ufscar.br/bitstreams/5e58114f-1f7f-4d8d-951e-23d1e577be1f/download) associa perdas abaixo desse teor a eficiência acima de 99,5%.

| Etanol em outros casos | Antes | Depois |
|---|---|---|
| Mix de 0% (m³/dia) | 1.057 | 1.203 |
| Mix de 50% (m³/dia) | 687 | 776 |
| Mix de 60% (m³/dia) | 613 | 690 |
| Mix de 100% (m³/dia) | 297 | 346 |
| Safra de 2 milhões de t, média de 20 sorteios (m³) | 110.719 | 124.131 |

Com os teores padrão, a eficiência fica entre 98,8% e 99,0% em qualquer mix, porque o vinho muda um pouco.

Dez testes novos conferem a eficiência, os avisos e o efeito dos dois campos nas telas de etanol, mix e safra.

### 28/12/2026: destilação, passagem da coluna AA1 para a coluna B

**Resultados:** só o etanol muda. No cenário base, passa de 578 para 672 m³ por dia. É o número do TCC, mas por coincidência: lá, erros para mais e para menos se compensavam. A perda no fundo de cada coluna é revista na seção acima.

- **Erro:** as duas correntes de flegma saíam da coluna AA1 com 0,92 e 0,07 de etanol e entravam na coluna B com 0,94 e 0,05. Nessa troca sumiam 12,2% do etanol do vinho.
- **Correção:** a flegma entra na coluna B com o mesmo teor com que sai da AA1, 0,92 no topo e 0,07 na lateral, como na Tabela 9 do TCC (p. 64). As frações da AA1 ficam em um lugar só, `COLUNA_AA1`, em `simulacao.js`.

| Etanol do vinho, no cenário base | Antes | Depois |
|---|---|---|
| Vira hidratado | 75,4% | 87,7% |
| Some entre as colunas | 12,2% | 0% |
| Sai na vinhaça | 6,0% | 6,0% |
| Sai na flegmaça | 6,3% | 6,2% |
| Sai no óleo fúsel | 0,05% | 0,06% |

| Etanol em outros casos | Antes | Depois |
|---|---|---|
| Mix de 0% (m³/dia) | 900 | 1.057 |
| Mix de 100% (m³/dia) | 255 | 297 |
| Safra de 2 milhões de t, média de 20 sorteios (m³) | 96.614 | 110.719 |

Quatro testes novos, em mix de 0%, 5%, 52% e 100%, conferem que o etanol que sai de uma coluna é o que entra na outra, e que a soma das saídas é o etanol do vinho.

### 28/12/2026: destilação, corrente intermediária da coluna B

📖 **Base nos livros:** Rein (p. 841).

**Resultados:** o etanol muda. No cenário base, passa de 546 para 578 m³ por dia. O açúcar e o vapor não mudam. A destilação está sendo revista por partes, e esta é a primeira.

- **Erro na corrente intermediária:** a média das soluções (TCC, p. 65) dava a ela 45% da vazão da coluna B, e por ali saíam 14,8% do etanol do vinho.
- **Erro de unidade:** o balanço misturava °INPM, que é % em massa, com °GL, que é % em volume. O hidratado entrava com 0,932, em °INPM, mas o vinho entrava em m³/h e °GL.
- **Correção:** as duas colunas trabalham em massa (ton/h e °INPM), como no texto do TCC (equações 76 a 82, p. 63 e 64). Na coluna B, a corrente intermediária é o óleo fúsel, com 12,5 kg por tonelada de etanol. Com ela definida, o balanço tem uma só solução, e a média não é mais usada ali (`colunaB`, em `PrevDestLib.js`). O volume do hidratado vem da massa específica dele, 809,3 kg/m³.
- **Base:** Rein (p. 841) dá de 10 a 15 kg de óleo fúsel por tonelada de etanol. A Resolução ANP 36/2005 dá para o AEHC de 92,6 a 93,8 °INPM e de 807,6 a 811,0 kg/m³ a 20 °C. O meio das faixas é 93,2 °INPM e 809,3 kg/m³, que são 95,6 °GL. O TCC cita 96 °GL (p. 64).

| Cenário base | Antes | Só com o balanço em massa | Com a intermediária definida |
|---|---|---|---|
| Etanol hidratado (m³/dia) | 546 | 460 | 578 |
| Corrente intermediária da coluna B | 77,84 m³/h | 76,89 ton/h | 0,23 ton/h |
| Etanol do vinho que sai por ela | 14,8% | 18,5% | 0,05% |
| Etanol do vinho que vira hidratado | 69,5% | 60,0% | 75,4% |

| Etanol em outros casos | Antes | Depois |
|---|---|---|
| Mix de 0% (m³/dia) | 840 | 900 |
| Mix de 100% (m³/dia) | 216 | 255 |
| Safra de 2 milhões de t, média de 20 sorteios (m³) | 91.667 | 96.614 |

Usar 10 ou 15 kg de óleo fúsel por tonelada muda o etanol em 0,2 m³ por dia.

Na tela de etanol, as vazões da coluna AA1 passam a ser em ton/h, e a do hidratado continua em m³/h. A janela da fermentação mostra também o teor do vinho em °INPM (7,60) ao lado do °GL (9,66).

Seis testes novos conferem o balanço das colunas, o teor do hidratado e a corrente intermediária.

### 28/12/2026: nome do sistema

O sistema passa a se chamar SimPAA - Simulador de Produção de Açúcar e Álcool, nome com que foi registrado. Os cálculos não mudam.

| Onde | Antes | Depois |
|---|---|---|
| Aba do navegador (`index.html`) | Produção Virtual | SimPAA - Simulador de Produção de Açúcar e Álcool |
| Página inicial (`Inicio.jsx`) | Bem-vindo ao sistema! | Bem-vindo ao SimPAA! |
| Descrição do logo para leitor de tela (`SignIn.jsx`, `SignUp.jsx` e `Aside.jsx`) | Logo Usina | SimPAA |
| `README.md` | Simulador sucroenergético | SimPAA - Simulador de Produção de Açúcar e Álcool |
| `package.json` | `simulador-sucroenergetico` | `simpaa` |

A imagem do logo (`public/img/Logo_Usina.png`) ainda traz o nome anterior.

### 28/12/2026: correção dos erros de cálculo

**Resultados:** mudam. No cenário base, a diferença vem dos itens 7 e 8. Os itens 1 a 6 afetam as telas de mix e de safra e os casos fora do cenário base.

| Resultado | No TCC (p. 79 a 88) | Depois destas correções |
|---|---|---|
| Açúcar (sacas/dia) | 15.084 | 13.716 |
| Etanol (m³/dia) | 672 | 546 |
| Caldo para a fábrica (m³/h) | 315,64 | 276,24 |
| Xarope (t/h) | 78,72 | 71,58 |
| Vapor de escape (t/h) | 59,58 no texto, 56,58 na figura | 54,61 |
| SJM | 74,90% | 74,90% |
| Mel final (t/h) | 39 | 26,19 |
| Mosto | 362,93 m³/h a 21,25 °Brix | 314,42 m³/h a 20,08 °Brix |
| Vinho | 364,92 m³/h a 10,05 °GL | 316,03 m³/h a 9,66 °GL |
| Safra de 2 milhões de t: açúcar (sacas) | 1.365.072 | 1.131.572, média de 20 sorteios |
| Safra: etanol (m³) | 112.644 | 91.667, média de 20 sorteios |

Cada item traz o motivo, a correção e o antes e depois só daquela mudança. As páginas do TCC são as impressas no texto.

#### 1. Retenção do decantador, nas telas de mix e de safra

- **Erro:** as duas telas usavam 0,17 fixo, mas `calcularDecantador` recebe a retenção em % e divide por 100. Só 0,17% do caldo virava lodo, em vez de 17%. A tela de mix também ignorava o valor digitado em "Retenção do Decantador".
- **Correção:** a tela de mix usa o valor do formulário (`oscilacaoMix.js`), e a safra usa 17 (`safra.js`).
- 📖 **Base:** TCC, equação 31 (p. 51) e Tabela 12 (p. 79). Hugot (*Manual da Engenharia Açucareira*, vol. 1, p. 496) cita cerca de 10% de lodo no clarificador primário e 25% no secundário.

| Resultado | Antes | Depois |
|---|---|---|
| Mix de 52% no cenário base: açúcar (sacas/dia) | 16.304 | 15.084, igual à tela de açúcar |
| Mix de 52%: vapor de escape (t/h) | 75,72 | 56,58 |
| Mix de 52%: mel final (t/h) | 41,85 | 38,72 |
| Mix de 52%: etanol (m³/dia) | 666 | 672 |
| Safra de 2 milhões de t, média de 20 sorteios: açúcar (sacas) | 1.360.119 | 1.246.790 |
| Safra: vapor de escape (t) | 242.405 | 183.066 |

Telas de açúcar e de etanol: sem mudança.

Em `simulacao.js`, duas constantes do filtro prensa ganharam o nome que têm na Tabela 4 do TCC (sólidos suspensos no lodo, 50 kg/m³, e fração de sólidos na torta, 0,3). O comentário original as chamava de umidade da torta e percentual de filtrado. Os valores são os mesmos.

#### 2. Aviso quando os dados não permitem calcular

- **Erro:** as telas de mix e de safra escondiam o problema e mostravam zero ou um número sem sentido. Acontecia com todos os evaporadores parados, com vapor que não vem de um evaporador anterior (o próprio vapor, por exemplo) e com campo vazio. Nas telas de açúcar e de etanol, o vapor impossível aparecia como "Maximum call stack size exceeded".
- **Correção:** `montarSistemaVapor`, em `simulacao.js`, confere a sequência de vapor e diz quais são as opções. `lerFormulario` recusa campo vazio. Saíram os `try/catch` de `oscilacaoMix.js` e `safra.js` que transformavam o erro em zero, e o aviso aparece nas quatro telas.
- 📖 **Base:** no múltiplo efeito, o vapor de um corpo aquece o seguinte (Hugot, vol. 2, p. 555; Rein, *Engenharia do Açúcar de Cana*, p. 318; TCC, equação 38, p. 55).

| Tela de mix, em 52% | Antes | Depois |
|---|---|---|
| Todos os evaporadores parados | 47.936 sacas/dia, sem vapor | "Todos os evaporadores estão parados" |
| Pré 3000 com V2, o próprio vapor | açúcar e etanol zerados | "Pré 3000 não pode receber V2 [...] Opções: VE, V1." |
| Caixa 5 com V4, havendo só três ativos | vapor de escape de 92,03 t/h | "Caixa 5 não pode receber V4 [...] Opções: VE, V1, V2." |
| Brix do xarope vazio | zero sacas e 468 m³ de etanol | "Há um campo vazio nos dados de entrada." |

As telas permitem 46.656 combinações de vapor, e 1.836 são possíveis. Nessas, nenhum resultado mudou. Das outras, 8.164 eram calculadas como se fossem válidas.

Ao parar um evaporador do meio, os seguintes mudam de número: V1 é o vapor do primeiro evaporador ativo, V2 o do segundo, e assim por diante.

A "Pol do caldo" do decantador saiu de `simulacao.js` e `safra.js`, porque nenhuma conta a usa.

#### 3. Etanol em mix de 0% e de 100%

- **Erro:** a tela de mix mostrava zero etanol nas duas pontas. Em 0% não há filtrado, e a pureza do mosto dividia zero por zero. Em 100%, a tela pulava a destilaria, mesmo com o mel e o filtrado indo para ela.
- **Correção:** em `tanqMistura` (`PrevDestLib.js`), a parcela do filtrado passou de `mFiltrado * bFiltrado * (polFiltrado / bFiltrado) * 100` para `mFiltrado * polFiltrado * 100`, que é a mesma conta sem a divisão. `oscilacaoMix.js` calcula a destilaria em todos os pontos.
- **Base:** o mosto reúne caldo misto, mel final e filtrado (TCC, p. 61).

| Tela de mix, cenário base | Antes | Depois |
|---|---|---|
| Mix de 0%: etanol (m³/dia) | 0 | 960 |
| Mix de 100%: etanol (m³/dia) | 0 | 300 |

Os outros pontos não mudaram. O máximo de etanol em mix baixo e a queda acentuada perto de 100%, descritos no TCC (p. 87, 90 e 91), vinham desse erro: o etanol é máximo em 0% e cai até 100%.

Com mix de 0%, a fábrica deixa de rodar também nas telas de açúcar e de etanol. Antes, a tela de açúcar mostrava 391 sacas por dia sem receber caldo.

Saíram dois `console.log` esquecidos em `PrevDestLib.js`, que enchiam o console do navegador a cada safra.

#### 4. Campos editados na tela de safra

- **Erro:** o campo editado chega como texto, e a conta `brixXarope + 1` juntava os dois: `"65" + 1` dá `"651"`. O mesmo acontecia com a pressão do vapor. Bastava digitar de novo o valor que já estava no campo.
- **Correção:** `safra.js` converte os campos para número com `lerNumero` (`simulacao.js`), a mesma função que as outras telas usam. Campo vazio dá aviso.

| Safra de 2 milhões de t, sorteio com semente 2026 | Antes | Depois |
|---|---|---|
| Digitar 65 no Brix do xarope: açúcar (sacas) | −4.834.492 | 1.236.024, igual a não editar |
| Digitar 1,5 na pressão: vapor de escape (t) | 160.873 | 185.341, igual a não editar |

Sem editar esses campos, os resultados são os mesmos de antes.

#### 5. Disponibilidade no etanol, nas telas de mix e de etanol

- **Erro:** a destilaria usava sempre 100% de disponibilidade, ou 24 horas por dia, enquanto a moenda e o açúcar usavam o valor digitado. Com menos horas, a moenda mói mais por hora, e o etanol do dia subia em vez de cair.
- **Correção:** `simularDestilaria` (`simulacao.js`) recebe as três disponibilidades e, como a moenda, usa a menor. A tela de safra já fazia isso.

| Cenário base, mix de 52%: etanol (m³/dia) | Antes | Depois |
|---|---|---|
| Disponibilidade de 100% | 672 | 672 |
| Disponibilidade industrial de 80% | 810 | 648 |
| Disponibilidade industrial de 60% | 1.044 | 626,4 |

#### 6. Pol do xarope inicial na tela de mix

- **Erro:** a tela de mix abria com 52,3, e as de açúcar e de etanol, com 53,3. O TCC usa 53,3 (Tabela 12, p. 79).
- **Correção:** `oscilMix.jsx` abre com 53,3.

| Tela de mix ao abrir, em 52% | Antes | Depois |
|---|---|---|
| Açúcar (sacas/dia) | 14.274 | 15.084 |
| Mel final (t/h) | 42,03 | 38,72 |
| Etanol (m³/dia) | 690 | 672 |

Com isso, as telas de açúcar, de etanol e de mix abrem com os mesmos dados.

#### 7. Massa e volume do caldo e do mel

- **Erro:** a passagem de t/h para m³/h multiplicava pela massa específica em vez de dividir. Os 567,85 t/h de caldo da moenda apareciam como 607 m³/h, e são 531. Esse volume entrava na fábrica como se fosse massa. O mel final também saía multiplicado pela massa específica.
- **Correção:** em `PrevAcucarLib.js`, `calcularMoenda` divide e devolve também o caldo para a fábrica em t/h, que é o valor usado em `simularFabrica`; `calcularCozedores` devolve o mel em t/h.
- 📖 **Base:** massa específica do caldo (TCC, equação 16, p. 48) e mel final em massa (equação 67, p. 60). Hugot (vol. 1, p. 513) faz a mesma passagem: 100.000 kg/h ÷ 1,05 = 95.240 l/h.
- **Conferência:** antes, saía no açúcar e no mosto 15% mais sacarose do que entrava no caldo (92,56 contra 80,69 t/h). Depois, saem 80,60 t/h.

| Resultado | Antes | Depois |
|---|---|---|
| Caldo para a fábrica | 315,64 m³/h | 276,24 m³/h (295,28 t/h) |
| Enxofre (kg/h) | 78,91 | 73,82 |
| Xarope (t/h) | 78,72 | 73,77 |
| Vapor de escape (t/h) | 56,58 | 52,96 |
| Açúcar (sacas/dia) | 15.084 | 14.135 |
| SJM | 74,90% | 74,90% |
| Mel final (t/h) | 38,72 | 26,99 |
| Mosto | 362,93 m³/h a 21,25 °Brix | 315,02 m³/h a 20,19 °Brix |
| Vinho | 364,92 m³/h a 10,05 °GL | 316,65 m³/h a 9,69 °GL |
| Etanol (m³/dia) | 672 | 552 |
| Safra de 2 milhões de t, média de 20 sorteios: açúcar (sacas) | 1.246.790 | 1.166.551 |
| Safra: etanol (m³) | 113.792 | 92.515 |
| Safra: vapor de escape (t) | 183.066 | 171.452 |

Bagaço, cal e caldeiras não mudam. As curvas de açúcar e de etanol continuam se cruzando perto de 60% de mix, como no TCC.

Quem informa o caldo da fábrica em m³/h passa a ter 531,23 m³/h como limite no cenário base, e acima dele a tela avisa. Para repetir a Tabela 12 do TCC por vazão, use 276,24 no lugar de 315,64.

#### 8. Brix do caldo no balão flash

- **Erro:** o balão flash usava o Brix do caldo de antes da caleação, 17,08. A água do leite de cal dilui o caldo, e o Brix cai para 16,61. A vazão já era a do caldo diluído, então a conta criava 1,43 t/h de sólidos que não vieram da cana.
- **Correção:** em `simularFabrica` (`simulacao.js`), o balão flash recebe o Brix que sai da caleação, o mesmo que o trocador de calor já usava.
- **Base:** TCC, equações 12 a 14 (p. 47): os sólidos são os mesmos, a massa aumenta e o Brix cai. No balão flash só sai água (equação 26, p. 50).
- **Conferência:** em qualquer mix, os sólidos do açúcar e do mosto somam de 99,6% a 100% dos que entram no caldo, e o que falta fica na torta do filtro. Antes, passavam de 101% em todo mix com fábrica.

| Resultado | Antes | Depois |
|---|---|---|
| Xarope (t/h) | 73,77 | 71,58 |
| Vapor de escape (t/h) | 52,96 | 54,61 |
| Açúcar (sacas/dia) | 14.135 | 13.716 |
| Mel final (t/h) | 26,99 | 26,19 |
| Mosto | 315,02 m³/h a 20,19 °Brix | 314,42 m³/h a 20,08 °Brix |
| Vinho | 316,65 m³/h a 9,69 °GL | 316,03 m³/h a 9,66 °GL |
| Etanol (m³/dia) | 552 | 546 |
| Safra de 2 milhões de t, média de 20 sorteios: açúcar (sacas) | 1.166.551 | 1.131.572 |
| Safra: etanol (m³) | 92.515 | 91.667 |
| Safra: vapor de escape (t) | 171.452 | 176.826 |

O vapor sobe porque o caldo diluído tem mais água para evaporar. O excesso de açúcar era quase fixo, perto de 420 sacas por dia em qualquer mix, e pesava mais nos mix baixos: em 5%, o açúcar passa de 1.713 para 1.290 sacas.

#### Testes

Passaram de 38 para 74. Os novos conferem se as telas de açúcar, etanol, mix e safra concordam entre si, se não sai mais caldo, sólido ou sacarose do que entra, e se os avisos aparecem. O comando `npm run referencia` (`testes/gerarReferencia.js`) é novo.

### 28/12/2026: testes e sequência de cálculo única

**Resultados:** nenhuma mudança nas simulações válidas. O código novo foi comparado com o da `v1.0` em 2.000 casos das telas de açúcar e etanol, 4.000 da tela de mix e 22 safras de 210 dias.

**Sequência única**

- Antes, a ordem das etapas (moenda, tratamento do caldo, evaporação, cozimento e destilaria) estava escrita três vezes: no hook do açúcar e do etanol, em `oscilMix.jsx` e em `planSafra.jsx`. Agora ela fica só em `src/calculos/simulacao.js`, e cada tela informa apenas as suas entradas.
- Os cálculos de `oscilMix.jsx` e `planSafra.jsx` foram para `src/calculos/oscilacaoMix.js` e `src/calculos/safra.js`.
- O sorteio da safra pode receber uma semente fixa, usada nos testes. Na tela, ele continua aleatório.
- Retirada do hook do açúcar uma verificação de valores inválidos que nunca disparava.
- Única diferença: na tela de mix, com uma sequência de vapor impossível (um evaporador alimentado pelo vapor dele mesmo), a tela mostrava açúcar zero e um valor de etanol sem sentido; agora os dois ficam em zero.

**Testes**

- 38 testes dos cálculos, com `npm test` (`vitest`, dependência nova).

### 28/12/2026: um projeto só

**Cálculos:** nenhuma mudança. Os três arquivos de modelos só trocaram de pasta, então os resultados são os mesmos da `v1.0`.

**Organização**

| Antes | Agora |
|---|---|
| `sistFront/src` | `src` |
| `sistFront/src/assets/Library` | `src/calculos` |
| `sistFront/public` | `public` |
| `sistBack/index.js` | `server/index.js` |
| dois `package.json`, um para cada pasta | um só, na raiz |

- `npm run dev` abre o site e a API juntos (`concurrently`), e a API reinicia sozinha quando o código muda.
- Novos arquivos: este README, `.env.example`, `server/banco.sql` e os PDFs em `docs/tcc`.
- O `server/banco.sql` foi montado a partir das consultas do código e ainda precisa ser conferido com o banco original.

**Servidor**

- As rotas passaram a começar com `/api` (por exemplo, `/login` virou `/api/login`).
- O Express também entrega o site montado pelo `npm run build`. Com o site e a API no mesmo endereço, o `cors` deixou de ser necessário.
- O código passou de `require` para `import`, como no site.

**Telas**

- Login: retirados os atalhos de teclado que preenchiam o e-mail e a senha das contas de teste.
- Corrigidos os caminhos do logo e da imagem de fundo, que não apareciam no site montado.
- O endereço da API deixou de ser fixo em `http://localhost:3001`.
- O idioma da página passou de inglês para português.

**Arquivos retirados, por não serem usados**

- `components/pastaOrganizadora.jsx`
- `hooks/useAuth.js`, `hooks/useChartConfigAcucar.js` e `hooks/calculationUtils.js`
- `assets/Functions/dataFormatter.js`

**Dependências**

- Saíram `cors`, `lucide` (o site usa `lucide-react`) e `nodemon` (o Node já reinicia a API). Entrou `concurrently`.
- As demais foram atualizadas dentro da mesma versão principal, o que zerou os avisos do `npm audit` nessa data. As versões exatas estão no `package-lock.json`.

**Git**

- `.env`, `node_modules` e `dist` ficam fora do repositório, assim como a pasta `LIVROS`: os livros de referência têm direito autoral.

**Ainda não testado:** login e telas internas nesta estrutura, com o MySQL ligado.
