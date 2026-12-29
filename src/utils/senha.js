// Senha forte: a mesma regra do servidor (Supabase, em Authentication >
// Providers > Email). Símbolo é o sinal do teclado americano.
export const REGRA_DA_SENHA =
  "12 ou mais caracteres, com maiúscula, minúscula, número e símbolo, sem ç nem acento";

const REGRAS = [/^.{12,}$/, /[a-z]/, /[A-Z]/, /\d/, /[!-/:-@[-`{-~]/, /^[ -~]*$/];

export const senhaForte = (senha) => REGRAS.every((r) => r.test(senha));
