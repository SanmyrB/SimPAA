// O que o modelo não responde. Aparece junto dos resultados e vai nos arquivos
// exportados. Ao mudar um cálculo, confira se a lista ainda vale.

// Muda junto com os números: o teste de limites.test.js trava quando
// referencia.json muda e esta versão continua a mesma.
export const VERSAO_DO_CALCULO = "2026.12.29";

const DA_USINA = [
  `A água de embebição é fixa em 250% da fibra e só dilui o caldo. Na usina, ela também extrai mais açúcar; aqui, a extração é a que você digita.`,
  `O vapor consumido é só o dos evaporadores. Colunas de destilação e cozedores não entram na conta.`,
  `O caldo da destilaria vai direto para a fermentação, sem tratamento nem concentração. Por isso o vinho sai mais fraco que o usual.`,
  `A área dos evaporadores não limita a evaporação.`,
];
const DE_TODOS = `Os resultados não foram comparados com uma usina real.`;

export const LIMITES = {
  usina: [...DA_USINA, DE_TODOS],
  mix: [...DA_USINA, `A receita não desconta custos.`, DE_TODOS],
  safra: [...DA_USINA, `O mix é o mesmo em todos os dias da safra.`, DE_TODOS],
};
