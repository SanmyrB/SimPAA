// Regrava referencia.json com os resultados do código atual: npm run referencia
// Rode depois de mudar um cálculo e confira a diferença no git antes do commit.
import { writeFileSync } from "node:fs";
import { simularPontoMix } from "../oscilacaoMix.js";
import { gerarSafra } from "../safra.js";
import {
  lerFormulario,
  simularDestilaria,
  simularExtracao,
  simularFabrica,
} from "../simulacao.js";
import {
  FORMULARIO,
  SAFRA_FAIXAS,
  SAFRA_FIXOS,
  sorteioFixo,
} from "./cenarioBase.js";

const entradas = lerFormulario(FORMULARIO);
const Extracao = simularExtracao(entradas);
const fabrica = simularFabrica(entradas, Extracao);

const referencia = {
  acucar: { Extracao, ...fabrica },
  alcool: simularDestilaria(entradas, Extracao, fabrica),
  mix: Array.from({ length: 21 }, (_, i) => simularPontoMix(FORMULARIO, i * 5)),
  safra: await gerarSafra(
    SAFRA_FIXOS,
    SAFRA_FAIXAS,
    2e6,
    () => {},
    sorteioFixo(2026),
  ),
};

writeFileSync(
  new URL("referencia.json", import.meta.url),
  JSON.stringify(referencia, null, 2) + "\n",
);
