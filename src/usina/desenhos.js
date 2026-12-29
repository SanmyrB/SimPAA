// Desenhos em traço dos equipamentos, em SVG. "ag" = aguada, "f" = traço fino, "li" = o líquido.
export const DESENHOS = {};
const D = DESENHOS;
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

// touceira de cana: colmos com nós e folhas em arco
D.cana = `
  ${[[8, 118, -4], [26, 142, 2], [44, 128, 5], [62, 150, -3], [80, 122, 6]].map(([x, h, t]) => `
    <path class="ag" d="M${x} 0 C ${x + 1} ${-h / 2}, ${x + t} ${-h * .8}, ${x + t} ${-h} l5 0 C ${x + t + 5} ${-h * .8}, ${x + 6} ${-h / 2}, ${x + 6} 0 Z"/>
    <path class="f" d="${serie(6, (i) => { const y = -(i + 1) * h / 7, d = t * Math.pow((i + 1) / 7, 1.6); return `M${x - 1.5 + d} ${y} q4 2.5 8.5 0 `; })}"/>
    <path d="M${x + t + 2} ${-h} C ${x + t - 6} ${-h - 22}, ${x + t - 22} ${-h - 24}, ${x + t - 32} ${-h - 4} M${x + t + 3} ${-h} C ${x + t + 10} ${-h - 26}, ${x + t + 26} ${-h - 24}, ${x + t + 34} ${-h - 2} M${x + t + 3} ${-h} C ${x + t + 1} ${-h - 20}, ${x + t + 6} ${-h - 34}, ${x + t + 12} ${-h - 40}"/>
    <path class="f" d="M${x + t} ${-h + 14} C ${x + t - 12} ${-h - 2}, ${x + t - 22} ${-h + 4}, ${x + t - 27} ${-h + 20} M${x + t + 5} ${-h + 20} C ${x + t + 16} ${-h + 2}, ${x + t + 26} ${-h + 8}, ${x + t + 30} ${-h + 26}"/>`).join("")}`;

// rolo da moenda, com os frisos e o eixo
const rolo = (x, y, r) => `<circle class="ag" cx="${x}" cy="${y}" r="${r}"/><circle class="f" cx="${x}" cy="${y}" r="${r - 4}" stroke-dasharray="2 3"/><circle cx="${x}" cy="${y}" r="${r * .32}"/><circle class="ch" cx="${x}" cy="${y}" r="1.8"/>`;
const terno = (x) => `<path d="M${x - 33} 0 L${x - 27} -66 Q${x - 26} -100 ${x} -102 Q${x + 26} -100 ${x + 27} -66 L${x + 33} 0"/>${rolo(x, -72, 19)}${rolo(x - 18, -36, 17)}${rolo(x + 18, -36, 17)}<path class="f" d="M${x - 4} -102 v-9 h8 v9 M${x - 29} -12 h58"/>`;
D.moenda = `${terno(36)}${terno(110)}${terno(184)}
  <path d="M-34 -98 L4 -82 M-34 -92 L2 -76 M54 -52 L92 -82 M56 -46 L92 -76 M128 -52 L166 -82 M130 -46 L166 -76 M202 -52 L238 -64 M204 -46 L238 -58"/>
  <path class="f" d="${serie(5, (i) => `M${-31 + i * 8} ${-97 + i * 3.4} l7 -7 `)}M64 -57 l5 -6 M74 -65 l5 -6 M138 -57 l5 -6 M148 -65 l5 -6 M212 -55 l4 -6 M224 -59 l4 -6"/>
  <path class="ag" d="M8 -12 h204 l-6 12 h-192 Z"/>`;

// aquecedores: casco deitado, tubos à mostra num corte
const casco = (y) => `<path class="ag" d="M12 ${y} h104 q12 0 12 -16 q0 -16 -12 -16 h-104 q-12 0 -12 16 q0 16 12 16 Z"/><path d="M14 ${y} v-32 M114 ${y} v-32"/><path class="f" d="M34 ${y - 25} h62 M34 ${y - 19} h62 M34 ${y - 13} h62 M34 ${y - 7} h62 M34 ${y - 28} q-5 12 0 24 M96 ${y - 28} q5 12 0 24"/>`;
D.aquecedor = `${casco(-12)}${casco(-58)}<path d="M26 0 v-12 M102 0 v-12 M20 0 h12 M96 0 h12 M26 -44 v-14 M102 -44 v-14 M64 -90 v-12 M58 -102 h12"/>`;

// decantador: tanque com bandejas, raspador e fundo cônico
D.decantador = `<path class="ag" d="M0 -112 h104 v72 L58 -14 h-12 L0 -40 Z"/><path d="M-4 -112 h112 M8 -36 V0 M96 -36 V0 M2 0 h12 M90 0 h12 M46 -14 v8 h12 v-8"/>
  <path class="f" d="M52 -122 V-18 M10 -92 L48 -82 M94 -92 L56 -82 M10 -72 L48 -62 M94 -72 L56 -62 M10 -52 L48 -42 M94 -52 L56 -42"/>
  <path d="M42 -122 h20 v-8 h-20 Z M10 -112 v-8 M94 -112 v-8 M10 -120 h28 M66 -120 h28"/>`;

// múltiplo efeito: cinco corpos, com a tubulação de vapor de um para o outro
const corpo = (x, i) => `<path class="ag" d="M${x} -24 V-94 q0 -20 17 -20 q17 0 17 20 V-24 q-17 12 -34 0 Z"/>
  <path d="M${x} -52 h34 M${x} -28 h34 M${x + 4} -20 V0 M${x + 30} -20 V0"/><path class="f" d="${serie(6, (k) => `M${x + 5 + k * 5} -50 v20 `)}M${x + 12} -76 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0"/>
  ${i < 4 ? `<path d="M${x + 17} -114 v-10 h22 V-42 h7"/>` : `<path d="M${x + 17} -114 v-10 h16"/>`}`;
D.evaporadores = serie(5, (i) => corpo(i * 46, i));

// cozedor a vácuo e centrífuga
D.cozedor = `<path class="ag" d="M6 -58 V-92 q0 -26 34 -26 q34 0 34 26 V-58 L48 -30 h-16 Z"/><path d="M6 -84 h68 M6 -64 h68 M40 -118 v-12 h14 M32 -30 v6 h16 v-6 M12 -52 V0 M68 -52 V0"/>
  <path class="f" d="${serie(9, (k) => `M${12 + k * 7} -82 v16 `)}"/>
  <path class="ag" d="M24 -18 h32 v18 h-32 Z"/><path class="f" d="M24 -12 h32 M40 -18 v18 M31 -6 l4 4 M46 -6 l4 4"/>`;

// pilha de sacas
const saca = (x, y) => `<path class="ag" d="M${x} ${y} q-4 -9 1 -18 q18 -4 34 0 q5 9 1 18 q-18 4 -36 0 Z"/><path class="f" d="M${x + 5} ${y - 16} v13 M${x + 13} ${y - 10} h12"/>`;
D.sacas = [[0, 0], [38, 0], [76, 0], [18, -20], [56, -20], [37, -40]].map(([x, y]) => saca(x, y)).join("");

// caldeira com chaminé
D.caldeira = `<path class="ag" d="M0 0 V-86 L26 -108 H104 V0 Z"/><path d="M104 -34 h26 M104 -52 h26 M130 0 L134 -168 h16 L154 0 Z M133 -148 h18 M20 0 v-30 q14 -14 28 0 V0"/>
  <path class="ag" d="M34 -128 h56 q8 0 8 -9 q0 -9 -8 -9 h-56 q-8 0 -8 9 q0 9 8 9 Z"/>
  <path d="M42 -128 v20 M82 -128 v20"/>
  <path class="f" d="${serie(7, (k) => `M${56 + k * 7} -98 v64 `)}M26 -4 q2 -14 8 -20 q0 8 5 10 q3 4 1 10 M0 -86 h104 M50 -128 v20 M58 -128 v20 M66 -128 v20 M74 -128 v20"/>
  <path class="f" d="M142 -174 q-8 -12 4 -18 q14 -6 6 -20 q10 -10 26 -4 M146 -176 q10 -6 18 -4 q12 -2 14 -14"/>`;

// dornas de fermentação
const dorna = (x) => `<path class="ag" d="M${x} -16 V-82 q28 -18 56 0 V-16 L${x + 32} -4 h-8 Z"/><path d="M${x} -82 q28 10 56 0 M${x + 6} -13 V0 M${x + 50} -13 V0 M${x + 28} -91 v-9"/><path class="f" d="M${x} -58 h56 M${x} -37 h56"/><g class="f">${[[14, -46], [22, -50], [33, -45], [42, -49], [18, -28], [38, -26], [28, -64], [44, -66], [12, -68]].map(([a, b]) => `<circle cx="${x + a}" cy="${b}" r="2.1"/>`).join("")}</g>`;
D.dornas = serie(3, (i) => dorna(i * 66));

// colunas de destilação: os pratos lembram os nós da cana
const coluna = (x, h, l) => `<path class="ag" d="M${x} 0 V${-h} q${l / 2} -14 ${l} 0 V0 Z"/><path class="f" d="${serie(Math.floor(h / 13), (k) => `M${x} ${-(k + 1) * 13} q${l / 2} 4 ${l} 0 `)}"/><path d="M${x + l / 2} ${-h - 7} v-9 h20"/>`;
D.colunas = `${coluna(0, 168, 26)}${coluna(62, 136, 24)}<path class="ag" d="M42 -178 h20 v-14 h-20 Z M104 -146 h20 v-14 h-20 Z"/><path d="M26 -150 h16 V-40 h20 M124 -152 h10 v52"/><path class="f" d="M45 -185 h14 M107 -153 h14"/><path d="M-5 0 h36 M57 0 h34"/>`;

// tanque de etanol
D.tanque = `<path class="ag" d="M0 0 V-62 q58 -26 116 0 V0 Z"/><path d="M0 -62 q58 18 116 0 M96 -4 V-66 M106 -4 V-64"/><path class="f" d="${serie(9, (k) => `M96 ${-10 - k * 6} h10 `)}M0 -42 h96 M0 -21 h96 M58 -75 v-9 h10"/>`;

D.sulfitacao = `<path class="ag" d="M10 0 V-112 q18 -14 36 0 V0 Z"/><path class="li" d="M10 0 V-20 q18 6 36 0 V0 Z"/><path d="M28 -119 v-11 h18 M46 -92 h26 v-16 M46 -30 h34 M4 0 h48"/><path class="f" d="M10 -92 q18 6 36 0 M10 -48 q18 6 36 0 M15 -84 l5 6 M24 -84 l5 6 M33 -84 l5 6 M15 -74 l5 6 M24 -74 l5 6 M33 -74 l5 6 M15 -64 l5 6 M24 -64 l5 6 M33 -64 l5 6"/><path class="ag" d="M80 -44 h40 v28 h-40 Z M84 -16 v16 M116 -16 v16"/><path class="f" d="M90 -20 q-4 -9 3 -16 q1 6 5 8 q4 4 0 8 M104 -20 q-3 -7 2 -12 q2 5 4 6 q2 3 0 6"/>`;
D.caleacao = `<path class="ag" d="M0 0 V-74 h96 V0 Z"/><path class="li" d="M0 0 V-46 q12 -5 24 0 t24 0 t24 0 t24 0 V0 Z"/><path d="M-5 -74 h106 M48 -92 V-16 M30 -16 h36 M38 -106 h20 v14 h-20 Z M-6 0 h108"/><path class="f" d="M32 -16 v-7 h12 v7 M52 -16 v-7 h12 v7 M42 -106 v14 M48 -106 v14 M54 -106 v14"/><path class="ag" d="M100 -112 h34 l-11 22 h-12 Z"/><path d="M117 -90 v10 h-26 v8"/><path class="f" d="M106 -106 h22 M109 -100 h16"/>`;
D.flash = `<path class="ag" d="M18 -40 V-74 q0 -22 28 -22 q28 0 28 22 V-40 L52 -20 h-12 Z"/><path class="li" d="M18 -44 q14 6 28 0 t28 0 v4 L52 -20 h-12 L18 -40 Z"/><path d="M46 -96 v-26 M36 -122 h20 M46 -20 v20 M-14 -62 h32 M24 -34 V0 M68 -34 V0"/><path class="f" d="M40 -130 q-7 -9 2 -14 q8 -5 2 -14 M52 -130 q-5 -8 3 -13 q8 -6 3 -13 M24 -62 l10 4 M24 -62 l10 -4 M30 -50 v-6 M42 -50 v-8 M56 -50 v-7"/>`;
D.filtro = `<circle class="ag" cx="56" cy="-54" r="42"/><circle cx="56" cy="-54" r="9"/><path class="li" d="M4 0 V-30 h16 q36 34 72 0 h16 V0 Z"/><path d="M-2 0 h116 M96 -70 l22 -6 l4 12"/><path class="f" d="${serie(12, (k) => { const a = (k * Math.PI) / 6; return `M${(56 + 11 * Math.cos(a)).toFixed(1)} ${(-54 + 11 * Math.sin(a)).toFixed(1)} L${(56 + 40 * Math.cos(a)).toFixed(1)} ${(-54 + 40 * Math.sin(a)).toFixed(1)} `; })}M118 -56 l6 8 M124 -58 l6 8"/>`;
D.prensa = `<path d="M-6 0 h148 M4 0 V-70 M132 0 V-70"/><path class="ag" d="M-4 -70 h16 v52 h-16 Z M124 -70 h16 v52 h-16 Z"/>${serie(10, (k) => `<path class="${k % 2 ? "li" : "ag"}" d="M${16 + k * 10.4} -66 h8 v44 h-8 Z"/>`)}<path d="M12 -44 h4 M140 -44 h18 M158 -52 v16"/><path class="f" d="${serie(10, (k) => `M${20 + k * 10.4} -60 v32 `)}M18 -10 h100 M30 -4 h70"/>`;
D.peneira = `<path class="ag" d="M8 -70 L112 -48 V-18 L8 -40 Z"/><path d="M20 -38 V0 M100 -20 V0 M12 0 h16 M92 0 h16 M-10 -72 h18 M112 -30 h16"/><path class="f" d="${serie(12, (k) => `M${14 + k * 8.4} ${(-67 + k * 1.8).toFixed(1)} v28 `)}M10 -58 l100 21 M10 -49 l100 21"/><path class="li" d="M34 -30 h54 l-6 12 h-42 Z"/>`;
D.bagaco = `<path class="ag" d="M0 0 C 18 -22, 30 -58, 62 -66 C 96 -62, 110 -26, 132 0 Z"/><path class="f" d="${serie(26, (k) => { const x = 18 + ((k * 37) % 98), y = -4 - ((k * 23) % 40) * (1 - Math.abs(x - 64) / 70); return `M${x} ${y.toFixed(1)} l${k % 2 ? 9 : 7} ${k % 3 ? -4 : 3} `; })}"/><path d="M66 -104 L132 -128 M70 -96 L134 -118 M62 -98 q-2 14 0 26 M68 -96 q0 12 2 22"/><path class="f" d="M76 -100 v-7 M90 -105 v-7 M104 -110 v-7 M118 -115 v-7"/>`;
D.etanol = D.tanque; D.mistura = D.caleacao; D.trocadores = D.regeneradores = D.aquecedor; D.cozedores = D.cozedor;
D.colunaA = `<g transform="translate(20 0)">${coluna(0, 150, 30)}<path class="ag" d="M46 -160 h26 v-16 h-26 Z"/><path d="M30 -150 h16 M-5 0 h40 M-20 -112 h20 M30 -10 h26"/><path class="f" d="M50 -168 h18"/><path class="li" d="M0 0 V-13 q15 4 30 0 V0 Z"/></g>`;
D.corpo = corpo(0, 4);

// ---------- Fluxograma da tela inicial ----------
// Lugar de cada peça; caixa = área clicável [x, y, largura, altura]
export const PECAS = {
  moenda: { nome: "Moenda", x: 152, y: 250, caixa: [118, 128, 268, 130] },
  aquecimento: { nome: "Aquecimento", x: 446, y: 250, peca: "aquecedor", caixa: [432, 138, 156, 120] },
  decantador: { nome: "Decantador", x: 632, y: 250, caixa: [620, 110, 128, 148] },
  evaporacao: { nome: "Evaporação", x: 784, y: 250, peca: "evaporadores", caixa: [772, 112, 246, 146] },
  cozimento: { nome: "Cozimento", x: 1060, y: 250, peca: "cozedor", caixa: [1052, 108, 96, 150] },
  acucar: { nome: "Açúcar", x: 1194, y: 250, peca: "sacas", caixa: [1184, 176, 134, 82] },
  caldeira: { nome: "Caldeira", x: 60, y: 590, caixa: [46, 372, 206, 226] },
  fermentacao: { nome: "Fermentação", x: 480, y: 590, peca: "dornas", caixa: [468, 480, 212, 118] },
  destilacao: { nome: "Destilação", x: 800, y: 590, peca: "colunas", caixa: [784, 388, 156, 210] },
  etanol: { nome: "Etanol", x: 1080, y: 590, peca: "tanque", caixa: [1066, 494, 144, 104] },
};
// Tubulação, na ordem do processo
export const CANOS = `
  <path class="cano c-caldo" d="M322 250 V292 H420 V206 H446 M420 292 V540 H480"/>
  <path class="cano c-caldo" d="M574 192 H606 V138 H632 M736 160 H760 V206 H784 M1002 206 H1034 V178 H1066"/>
  <path class="cano c-acucar" d="M1116 238 H1190"/>
  <path class="cano c-bagaco" d="M390 192 H404 V330 H86 V482"/>
  <path class="cano c-vapor" d="M158 453 V360 H770 V212 H784"/>
  <path class="cano fino c-vapor" d="M823 126 V96 H510 V148"/>
  <path class="cano fino c-caldo" d="M1170 250 V436 H640 V498"/>
  <path class="cano c-caldo" d="M674 540 H800"/>
  <path class="cano fino c-agua" d="M800 574 H764 V656 H436 V222 H446"/>
  <path class="cano c-etanol" d="M934 490 V560 H1080"/>`;

export const CHAO = `<path class="chao" d="M10 250 H1330 M10 590 H1330"/><path class="f" d="${serie(24, (i) => `M${22 + i * 56} 250 l-7 7 M${22 + i * 56} 590 l-7 7 `)}"/>`;
