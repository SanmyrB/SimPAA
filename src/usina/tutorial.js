// Passos do tutorial de cada tela: [parte da tela, título, texto].
// O passo cuja parte ainda não está na tela não aparece.
const FORMULARIO = ".formulario, .abrir";

const SOBRE_O_MENU = [
  [
    ".menu nav",
    "As telas do SimPAA",
    "Simulação da Usina calcula um dia de produção. Oscilação de Mix compara açúcar e etanol. Planejamento de Safra simula 210 dias.",
  ],
  [
    ".avatar",
    "A sua conta",
    "Aqui ficam o perfil, a troca de senha, a verificação em duas etapas e o Sair. No celular, também este tutorial.",
  ],
  [
    ".ajuda",
    "Este tutorial",
    "Cada tela tem o seu. Abra por aqui sempre que precisar.",
  ],
];

const EXPORTAR = [
  ".exportar",
  "Leve os resultados",
  "Excel para relatórios e gráficos, JSON para Python ou MATLAB.",
];

export const TUTORIAL = {
  "/home/inicio": [
    [
      ".sorteados",
      "Uma usina de exemplo",
      "A cada visita, o sistema sorteia os dados de uma usina e faz as contas. Com um botão, estes dados vão para a simulação.",
    ],
    [
      ".painel",
      "O caminho da cana",
      "Siga os canos: a cana vira caldo, açúcar, etanol, vapor e eletricidade. Escolha um equipamento para abrir os números dele.",
    ],
    [
      ".cartoes",
      "O equipamento escolhido",
      "O que ele faz e os resultados principais. Em Ver todos os valores está a conta inteira.",
    ],
    ...SOBRE_O_MENU,
  ],
  "/home/simulacao": [
    [
      FORMULARIO,
      "Os dados da usina",
      "Os campos já vêm com o cenário base do TCC. Mude um por vez para ver o efeito de cada um.",
    ],
    [
      ".enviar",
      "Calcule",
      "Os resultados aparecem logo abaixo. Voltar ao cenário base desfaz as suas mudanças.",
    ],
    [
      ".resultados > .topo",
      "Compare dois cenários",
      "Guarde este resultado como cenário A, mude os dados e calcule de novo. Cada número mostra quanto mudou.",
    ],
    [
      ".abas",
      "Parte por parte",
      "O Resumo mostra o que mais mexe no resultado. As outras abas abrem cada equipamento, com gráficos.",
    ],
    EXPORTAR,
  ],
  "/home/oscilacao-mix": [
    [
      FORMULARIO,
      "Os dados da usina",
      "São os mesmos da simulação, menos o mix. Se você já simulou, um botão no topo traz aqueles dados.",
    ],
    [
      ".enviar",
      "Simule de 0% a 100%",
      "O sistema calcula 21 usinas iguais, mudando só a parte do caldo que vai para o açúcar.",
    ],
    [
      ".regua",
      "Escolha um mix",
      "Arraste a régua. Os números, os gráficos e a tabela marcam o ponto escolhido.",
    ],
    [
      ".precos",
      "Qual mix rende mais",
      "Informe o preço da saca e o do etanol. A conta é de receita, sem custos.",
    ],
    EXPORTAR,
  ],
  "/home/planejamento-safra": [
    [
      FORMULARIO,
      "As faixas da safra",
      "Informe a meta de cana e o mínimo e o máximo de cada parâmetro. A cada dia, o sistema sorteia valores dentro das faixas.",
    ],
    [
      ".enviar",
      "Gere a safra",
      "São 210 dias, repetidos em 13 safras. O mesmo número do sorteio sempre dá a mesma safra.",
    ],
    [
      ".amplitude",
      "Quanto a sorte pesa",
      "Mostra onde esta safra fica entre a menor e a maior das 13.",
    ],
    [
      ".graficos",
      "Mês a mês",
      "Açúcar, etanol, vapor e disponibilidade de abril a outubro. A tabela abaixo traz os totais.",
    ],
    EXPORTAR,
  ],
  "/home/conta": [
    [
      ".quadro",
      "O seu perfil",
      "Corrija nome, instituição e curso. Nos quadros abaixo ficam a turma, a senha e a verificação em duas etapas.",
    ],
    ...SOBRE_O_MENU,
  ],
  "/home/turma": [
    [
      ".quadro",
      "O link da turma",
      "Envie este link aos alunos. Quem se cadastra por ele entra na sua turma.",
    ],
    [".lista", "Os seus alunos", "Quem já entrou, com o semestre e a data."],
  ],
  "/home/pedidos": [
    [
      ".lista, .folha",
      "Pedidos de professores",
      "Confira se a pessoa dá aula na instituição antes de aprovar. Depois da aprovação, ela recebe o link da turma.",
    ],
  ],
};

const CHAVE = "simpaa-tutorial";

// Sem acesso ao armazenamento do navegador, o tutorial só abre pelo menu
export const tutorialVisto = () => {
  try {
    return localStorage.getItem(CHAVE) !== null;
  } catch {
    return true;
  }
};
export const marcarTutorialVisto = () => {
  try {
    localStorage.setItem(CHAVE, "visto");
  } catch {
    // Sem armazenamento, não há o que guardar
  }
};
