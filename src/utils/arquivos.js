// Excel (.xlsx) e JSON, sem biblioteca. O .xlsx é um zip de arquivos XML; aqui
// o zip vai sem compressão.
const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function crc32(bytes) {
  let c = -1;
  for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function bloco(tamanho, escrever) {
  const bytes = new Uint8Array(tamanho);
  escrever(new DataView(bytes.buffer));
  return bytes;
}

/** arquivos: [[caminho, texto], ...] */
function zipar(arquivos, tipo) {
  const texto = new TextEncoder();
  const partes = [];
  const indice = [];
  let posicao = 0;
  for (const [caminho, conteudo] of arquivos) {
    const nome = texto.encode(caminho);
    const dados = texto.encode(conteudo);
    const crc = crc32(dados);
    // A mesma ficha vai antes do arquivo e no índice do fim
    const ficha = (v, i) => {
      v.setUint16(i, 20, true); // versão
      v.setUint16(i + 2, 0x800, true); // nomes em UTF-8
      v.setUint16(i + 8, 0x21, true); // data: 1º de janeiro de 1980
      v.setUint32(i + 10, crc, true);
      v.setUint32(i + 14, dados.length, true);
      v.setUint32(i + 18, dados.length, true);
      v.setUint16(i + 22, nome.length, true);
    };
    const inicio = posicao;
    partes.push(
      bloco(30, (v) => {
        v.setUint32(0, 0x04034b50, true);
        ficha(v, 4);
      }),
      nome,
      dados,
    );
    indice.push(
      bloco(46, (v) => {
        v.setUint32(0, 0x02014b50, true);
        v.setUint16(4, 20, true);
        ficha(v, 6);
        v.setUint32(42, inicio, true);
      }),
      nome,
    );
    posicao += 30 + nome.length + dados.length;
  }
  const tamanhoDoIndice = indice.reduce((soma, b) => soma + b.length, 0);
  const fim = bloco(22, (v) => {
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, arquivos.length, true);
    v.setUint16(10, arquivos.length, true);
    v.setUint32(12, tamanhoDoIndice, true);
    v.setUint32(16, posicao, true);
  });
  return new Blob([...partes, ...indice, fim], { type: tipo });
}

const CABECALHO = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS = "http://schemas.openxmlformats.org/";
const PLANILHA = `xmlns="${NS}spreadsheetml/2006/main"`;
const DOCUMENTO = `${NS}officeDocument/2006/relationships`;
const TIPO = "application/vnd.openxmlformats-officedocument.spreadsheetml";

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escapar = (t) => String(t).replace(/[&<>"]/g, (c) => ESCAPES[c]);

const letra = (i) =>
  (i > 25 ? letra(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));

// Estilos (s): 0 texto, 1 título, 2 inteiro, 3 com duas casas
const ESTILOS = `<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00##"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F3A56"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>`;

function celula(valor, linha, coluna) {
  const lugar = letra(coluna) + (linha + 1);
  if (typeof valor === "number") {
    if (!Number.isFinite(valor)) return "";
    return `<c r="${lugar}" s="${Number.isInteger(valor) ? 2 : 3}"><v>${valor}</v></c>`;
  }
  if (valor == null || valor === "") return "";
  return `<c r="${lugar}" t="inlineStr" s="${linha ? 0 : 1}"><is><t xml:space="preserve">${escapar(valor)}</t></is></c>`;
}

function folha(linhas) {
  const larguras = linhas[0].map((_, c) => {
    const letras = linhas.map((l) => (typeof l[c] === "string" ? l[c].length + 3 : 0));
    return Math.min(60, Math.max(14, ...letras));
  });
  const colunas = larguras
    .map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`)
    .join("");
  const corpo = linhas
    .map((l, i) => `<row r="${i + 1}">${l.map((v, c) => celula(v, i, c)).join("")}</row>`)
    .join("");
  return `${CABECALHO}<worksheet ${PLANILHA}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${colunas}</cols><sheetData>${corpo}</sheetData></worksheet>`;
}

/** abas: [["Nome", [["Título 1", "Título 2"], [valor, valor], ...]], ...] */
export function criarExcel(abas) {
  const porAba = (f) => abas.map(([nome], i) => f(i + 1, nome)).join("");
  return zipar(
    [
      [
        "[Content_Types].xml",
        `${CABECALHO}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TIPO}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${TIPO}.styles+xml"/>${porAba((n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${TIPO}.worksheet+xml"/>`)}</Types>`,
      ],
      [
        "_rels/.rels",
        `${CABECALHO}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${DOCUMENTO}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      ],
      [
        "xl/workbook.xml",
        `${CABECALHO}<workbook ${PLANILHA} xmlns:r="${DOCUMENTO}"><sheets>${porAba((n, nome) => `<sheet name="${escapar(nome)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets></workbook>`,
      ],
      [
        "xl/_rels/workbook.xml.rels",
        `${CABECALHO}<Relationships xmlns="${NS}package/2006/relationships">${porAba((n) => `<Relationship Id="rId${n}" Type="${DOCUMENTO}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}<Relationship Id="rId${abas.length + 1}" Type="${DOCUMENTO}/styles" Target="styles.xml"/></Relationships>`,
      ],
      ["xl/styles.xml", `${CABECALHO}<styleSheet ${PLANILHA}>${ESTILOS}</styleSheet>`],
      ...abas.map(([, linhas], i) => [`xl/worksheets/sheet${i + 1}.xml`, folha(linhas)]),
    ],
    `${TIPO}.sheet`,
  );
}

export const criarJson = (objeto) =>
  new Blob([JSON.stringify(objeto, null, 2)], { type: "application/json" });

export function baixar(nome, arquivo) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(arquivo);
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
