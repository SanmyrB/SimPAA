# PRD: documento de requisitos do SimPAA

O que o SimPAA é, para quem, o que ele faz hoje e o que falta para uma turma usar.

- **Situação:** 29/12/2026. No ar em [sim-paa.vercel.app](https://sim-paa.vercel.app), a partir da `production`.
- **Documentos ligados:** [arquitetura](ARQUITETURA.md) e [banco](BANCO.md).
- **Histórico das mudanças:** no [README](../README.md#o-que-mudou-desde-o-tcc).

## 1. Resumo

O SimPAA simula, no navegador, uma usina que produz açúcar, etanol, vapor e eletricidade. O estudante muda uma entrada e vê o efeito na usina inteira. Nasceu de um TCC de Engenharia Química da UFMS e é gratuito.

**O próximo passo é uma aula, e não outra tela.** As funções centrais estão prontas. Faltam um roteiro de aula e a revisão de um professor.

## 2. Problema

- Numa usina, açúcar, etanol e energia disputam o mesmo caldo e o mesmo vapor. Em exercícios de papel, cada equipamento costuma aparecer sozinho.
- Os simuladores gerais (DWSIM, Aspen) pedem que o aluno monte o fluxograma antes de estudar a usina.
- Os simuladores próprios do setor são vendidos para usinas.

O primeiro ponto é uma hipótese do projeto, a confirmar com o professor.

## 3. Para quem

| Pessoa | O que precisa |
|---|---|
| Estudante de Engenharia Química | ver o efeito de cada escolha na usina inteira e levar os números para o relatório |
| Professor | dar a mesma usina ou a mesma safra para a turma e conferir as respostas |
| Administrador (o autor) | aprovar professores e manter o serviço no ar com pouco tempo |

**Primeiro público:** um professor da UFMS e uma turma. Outras instituições podem criar conta, mas ficam para depois do piloto.

**Fora do público:** projeto ou operação de usina real. Os resultados são didáticos.

## 4. Objetivos e medidas

As metas são propostas, para decidir com o professor. Hoje o sistema não mede uso, de propósito: a Política de Privacidade diz que não há ferramentas de rastreamento. Por isso, as medidas vêm da aula.

| Objetivo | Medida | Meta proposta |
|---|---|---|
| Ensinar | a mesma pergunta antes e depois da aula | mais acertos depois do que antes |
| Funcionar na aula | alunos que entregam o arquivo exportado | 80% da turma |
| Ser confiável | cenário base refeito à mão por um professor | sem diferença que ele não aceite |
| Ser fácil de começar | alunos com conta confirmada antes da aula | 90% da turma |

## 5. O que o sistema faz

Situação: ✅ pronto · 🟡 pronto, falta ligar ou conferir · ⬜ não existe.

### Simulador

| Nº | Requisito | Situação |
|---|---|---|
| RF01 | **Início:** fluxograma de uma usina sorteada. Cada equipamento abre os seus números e gráficos | ✅ |
| RF02 | Levar a usina sorteada para a simulação | ✅ |
| RF03 | **Simulação da Usina:** um formulário calcula açúcar, álcool, vapor e eletricidade | ✅ |
| RF04 | Escolher o caldo da fábrica por mix (%) ou por vazão (m³/h) | ✅ |
| RF05 | Guardar um cenário A e ver a diferença em cada número | ✅ |
| RF06 | Mostrar as oito entradas que mais mudam cada resultado, com cada uma 5% menor | ✅ |
| RF07 | **Oscilação de Mix:** 21 pontos, de 0% a 100%, com gráficos, tabela e receita pelos preços digitados | ✅ |
| RF08 | **Planejamento de Safra:** 210 dias, de abril a outubro, com 11 parâmetros sorteados em faixas | ✅ |
| RF09 | Repetir a mesma safra pelo número do sorteio, em qualquer computador | ✅ |
| RF10 | Mostrar o menor e o maior total em 13 safras com as mesmas faixas | ✅ |
| RF11 | Exportar cada simulação em Excel e JSON | ✅ |
| RF12 | Dizer qual campo está vazio ou fora do limite e levar o cursor até ele | ✅ |
| RF13 | Manter os dados ao trocar de tela, até a página ser fechada ou recarregada | ✅ |
| RF14 | Tutorial por tela, que abre sozinho no primeiro acesso | ✅ |
| RF24 | Mostrar o que o modelo não considera e a versão do cálculo, na tela e nos arquivos | ✅ |
| RF25 | Relatar um problema ou uma sugestão pelo e-mail da pessoa | ✅ |

### Conta e turma

| Nº | Requisito | Situação |
|---|---|---|
| RF15 | Criar conta de estudante, sozinho ou pelo link de um professor | 🟡 falta o envio de e-mails próprio |
| RF16 | Pedir conta de professor, que só vale depois da aprovação | 🟡 falta confirmar o administrador |
| RF17 | Entrar, sair e redefinir a senha por e-mail | 🟡 falta o envio de e-mails próprio |
| RF18 | Verificação em duas etapas, opcional; obrigatória para o administrador aprovar | ✅ |
| RF19 | Estudante entra numa turma por vez e sai quando quiser | ✅ |
| RF20 | Professor copia, troca e fecha o link, vê os alunos e tira da turma | ✅ |
| RF21 | Administrador aprova, recusa e tira professores | ✅ |
| RF22 | Editar o perfil, trocar a senha e apagar a conta | ✅ |
| RF23 | Aceitar Termos e Privacidade no cadastro, e de novo quando a versão mudar | ✅ |

## 6. Regras de negócio

1. Escolher "Professor" no cadastro só cria um pedido. Antes da aprovação, a conta funciona como a de estudante.
2. O professor vê nome, semestre e data de entrada dos alunos. Não vê e-mail nem simulações.
3. O estudante tem no máximo uma turma. Sem turma, o simulador funciona igual.
4. Ao entrar numa turma, a instituição do aluno passa a ser a do professor e fica travada.
5. Tirar um professor desfaz a turma. As contas dos alunos continuam.
6. As simulações não vão para o banco. Quem quer guardar exporta.
7. O pedido de professor só nasce no cadastro. Uma conta de estudante já criada não tem como virar professor pelo site.

## 7. Requisitos de qualidade

| Tema | Requisito | Hoje |
|---|---|---|
| Segurança | quem decide o acesso é o banco, e não a tela | regras em `supabase/`, com testes que tentam burlá-las |
| Privacidade | só dados necessários: nome, e-mail, instituição, curso e semestre (opcional) | não pede CPF, RA nem telefone |
| Rapidez | resposta sem espera visível, e andamento quando demora | cenário base em cerca de 5 ms, mix em 7 ms e 13 safras em 1,3 s (Node, no computador do autor) |
| Celular | todas as telas usáveis | menu, campos e botões ajustados |
| Acesso | uso pelo teclado e respeito a quem pede menos movimento | fluxograma pelo teclado e animação com pausa |
| Confiança | cada mudança de cálculo registrada, com livro e página quando houver | README, com Hugot e Rein |
| Testes | nenhuma mudança entra com teste quebrado | 385 passam, no computador e no GitHub a cada envio |
| Custo | zero no piloto | planos gratuitos |

## 8. Resultado de referência

Cenário base: 15.000 t de cana por dia, 52% do caldo para o açúcar.

| Resultado | TCC publicado | Sistema hoje |
|---|---|---|
| Açúcar (sacas de 50 kg por dia) | 15.084 | 11.989 |
| Etanol hidratado (m³ por dia) | 672 | 684,5 |
| Vapor de escape, VE (t/h) | 59,58 no texto e 56,58 na figura | 90,7 |

Hoje, as caldeiras dão 249,9 t/h de vapor de processo e 46,8 MW em cogeração. As diferenças vêm de correções e de escolhas novas, explicadas uma a uma no README.

## 9. Limites do modelo

Os principais aparecem junto dos resultados e vão nos arquivos exportados.

| Limite | Efeito |
|---|---|
| A extração da moenda é digitada e não responde à embebição | mais água só dilui o caldo e gasta mais vapor; na usina, ela também extrai mais |
| A embebição é fixa em 250% da fibra e não tem campo | o aluno não consegue variar |
| O consumo de vapor não inclui as colunas de destilação nem os cozedores | o vapor que resta precisa cobrir esses dois consumos |
| O caldo da destilaria não é tratado nem concentrado | vinho perto de 7,7 °GL; o usual é cerca de 9 (Rein, p. 838) |
| A cinza do bagaço é digitada | muda o vapor gerado |
| A safra tem mix fixo de 50% | não dá para planejar o mix ao longo da safra |
| Não houve comparação com uma usina real nem revisão dos cálculos novos por outra pessoa | os testes provam que o código não mudou sem querer, e não que o modelo está certo |

## 10. O que falta, em ordem

### Antes da primeira aula

| Nº | Item | Por quê |
|---|---|---|
| P1 | Pedir a um professor que refaça o cenário base | falta uma conferência independente |
| P2 | Escrever um roteiro de aula com perguntas e gabarito | é o que transforma o simulador em aula |
| P3 | Terminar a publicação: endereço do site no Supabase, e-mails, administrador, scripts `07` e `06` e uma conta de teste | sem isso, uma turma não consegue entrar |
| P4 | Não mudar cálculo entre o roteiro e a entrega da turma | a versão já aparece na tela e no arquivo, mas o gabarito vale só para ela |

### Depois do piloto, se os alunos pedirem

- Uma frase de ajuda e a faixa normal em cada campo.
- Início aberto sem conta. Os cálculos já rodam no navegador; seria uma mudança de rota.
- Campo de embebição, com a extração respondendo a ela.
- Vapor das colunas e dos cozedores no balanço.
- Caldo da destilaria tratado e concentrado.

### Fora do escopo por enquanto

- Guardar simulações na conta e mostrar ao professor.
- Notas, entregas e lista de exercícios dentro do sistema.
- Aplicativo de celular, outros idiomas e cobrança.
- Destilação estágio a estágio e regime transiente.

## 11. Riscos

| Risco | Resposta |
|---|---|
| O aluno aprende uma relação errada | limites na tela, revisão do professor antes da aula e professor presente |
| Já existe um simulador gratuito, em português e com roteiros prontos, o SimulaFácil IA | não competir em quantidade de equipamentos; ir fundo na usina de cana.  |
| O banco gratuito para depois de uma semana sem uso | entrar no site toda semana |
| Uma pessoa só mantém tudo | escopo pequeno e guias escritos |

## 12. Decisões em aberto

1. **Qual disciplina e qual professor** fazem o piloto, e em que data?
2. **Início sem conta:** abrir ou manter fechado?
3. **Licença do código:** o repositório é público e não tem arquivo de licença. Os Termos dizem "aberto para leitura". Outros podem copiar e adaptar?
4. **`server` antigo:** apagar ou manter? Nenhuma tela o usa, e as rotas dele não têm proteção.
