/** Número no formato brasileiro: 1234.5 vira "1.234,50". */
export const numero = (valor, casas = 2) =>
  Number.isFinite(valor)
    ? valor.toLocaleString("pt-BR", {
        minimumFractionDigits: casas,
        maximumFractionDigits: casas,
      })
    : "N/A";
