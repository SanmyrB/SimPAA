/** Número no formato brasileiro: 1234.5 vira "1.234,50". */
export const numero = (valor, casas = 2) =>
  Number.isFinite(valor)
    ? valor.toLocaleString("pt-BR", {
        minimumFractionDigits: casas,
        maximumFractionDigits: casas,
      })
    : "N/A";

/** Dinheiro, sem centavos: R$ 1.234 */
export const reais = (valor) =>
  valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });
