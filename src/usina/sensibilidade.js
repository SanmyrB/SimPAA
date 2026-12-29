import { simularUsina } from "../calculos/usina.js";
import { camposAtivos, GRUPOS } from "./formulario.js";

export const ALVOS = [
  ["sacas", "Açúcar"],
  ["etanol", "Etanol"],
  ["vaporVE", "Vapor VE"],
];

// As caldeiras não mudam nenhum dos três, e a quantidade de regeneradores é inteira
const FORA = ["cald3", "cald4", "numRegeneradores"];
// Nestes, o nome sozinho não diz de que é
const COM_GRUPO = ["caldo", "disponibilidade", "decantador"];

/**
 * O que acontece com cada resultado quando só uma entrada cai 5%:
 * [{ nome, sacas, etanol, vaporVE }], em %. Entrada que não fecha a conta sai da lista.
 */
export function calcularSensibilidade(dados, resultado) {
  return GRUPOS.filter((g) => !FORA.includes(g.id)).flatMap((grupo) =>
    camposAtivos(grupo, dados)
      .filter(([campo]) => !FORA.includes(campo))
      .flatMap(([campo, nome]) => {
        let novo;
        try {
          novo = simularUsina({ ...dados, [campo]: parseFloat(dados[campo]) * 0.95 });
        } catch {
          return [];
        }
        const mudou = (alvo) => (novo[alvo] / resultado[alvo] - 1) * 100;
        return {
          nome:
            COM_GRUPO.includes(grupo.id) && !/ do /.test(nome)
              ? `${nome}, ${grupo.nome.toLowerCase()}`
              : nome,
          ...Object.fromEntries(ALVOS.map(([alvo]) => [alvo, mudou(alvo)])),
        };
      }),
  );
}

/** As oito entradas que mais mexem num resultado, da maior para a menor. */
export const maiores = (lista, alvo) =>
  lista
    .filter((x) => Number.isFinite(x[alvo]) && Math.abs(x[alvo]) > 0.05)
    .sort((a, b) => Math.abs(b[alvo]) - Math.abs(a[alvo]))
    .slice(0, 8);
