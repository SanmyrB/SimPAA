import { CANOS, CHAO, PECAS } from "./desenhos.js";

// Os dois arranjos do fluxograma, com as mesmas peças e as mesmas ligações.
// Cada peça: lugar do desenho, meio e alturas do texto, e a área de toque.

/** Computador: da esquerda para a direita, em duas linhas. */
export const DEITADO = {
  viewBox: "0 66 1340 600",
  cana: "translate(14 250)",
  chao: CHAO,
  canos: CANOS,
  pecas: Object.entries(PECAS).map(([id, p]) => {
    const [x, y, largura, altura] = p.caixa;
    return {
      id,
      lugar: `translate(${p.x} ${p.y})`,
      meio: x + largura / 2,
      nomeEm: p.y + 23,
      valorEm: p.y + 43,
      alvo: [x, y, largura, altura + 44],
    };
  }),
};

// Celular: a cana desce e se divide em açúcar, à esquerda, e etanol, à direita.
// [x, chão, escala, meio do nome, altura do desenho, espelhado]
const EM_PE_LUGAR = {
  moenda: [112, 170, 0.9, 211, 112],
  aquecimento: [26, 365, 1, 90, 104],
  decantador: [38, 555, 1, 90, 134],
  evaporacao: [168, 705, 0.7, 90, 90, true], // o caldo e o vapor chegam pela direita
  cozimento: [50, 890, 1, 90, 134],
  acucar: [34, 1010, 1, 90, 64],
  caldeira: [220, 425, 0.75, 284, 158],
  fermentacao: [222, 590, 0.68, 286, 72],
  destilacao: [238, 815, 0.85, 290, 168],
  etanol: [232, 1010, 1, 290, 88],
};
const cano = (tipo, d) => `<path class="cano ${tipo}" d="${d}"/>`;

export const EM_PE = {
  viewBox: "0 30 362 1026",
  cana: "translate(24 170) scale(0.6)",
  chao: `<path class="chao" d="M8 170 H352 M14 365 H166 M14 555 H166 M14 705 H166 M14 890 H166 M14 1010 H166 M222 425 H352 M222 590 H352 M222 815 H352 M222 1010 H352"/>`,
  canos: [
    // da moenda para o aquecimento e para a fermentação
    cano("c-caldo", "M134 170 V230 H16 V321 H26 M134 230 H211 V554 H222"),
    // aquecimento, decantador, evaporação e cozimento
    cano("c-caldo", "M154 307 H166 V435 H132 M142 465 H184 V663 H168 M15 674 H8 V818 H56"),
    cano("c-acucar", "M106 878 H156 V995 H147"),
    // bagaço para a caldeira, e o vapor dela para a evaporação
    cano("c-bagaco", "M326 118 H352 V246 H240 V344"),
    cano("c-vapor", "M240 322 H193 V684 H168"),
    // vapor da evaporação para o aquecimento
    cano("fino c-vapor", "M141 618 V604 H5 V248 H90 V263"),
    // mel do cozimento para a fermentação
    cano("fino c-caldo", "M118 854 H202 V572 H222"),
    // vinho para a destilação, vinhaça para o aquecimento e etanol para o tanque
    cano("c-caldo", "M350 566 H355 V642 H228 V772 H238"),
    cano("fino c-agua", "M238 801 H175 V337 H154"),
    cano("c-etanol", "M352 730 H356 V980 H348"),
  ].join(""),
  pecas: Object.entries(EM_PE_LUGAR).map(([id, [x, chao, escala, meio, altura, espelhado]]) => {
    const [esquerda, largura] = id === "moenda" ? [82, 262] : meio < 200 ? [12, 156] : [220, 134];
    return {
      id,
      lugar: `translate(${x} ${chao}) scale(${espelhado ? -escala : escala} ${escala})`,
      meio,
      nomeEm: chao + 20,
      valorEm: chao + 37,
      alvo: [esquerda, chao - altura, largura, altura + 44],
    };
  }),
};
