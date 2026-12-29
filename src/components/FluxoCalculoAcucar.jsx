import { ChevronDown, ChevronRight } from "lucide-react";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (v, dec = 2) => {
  if (v === null || v === undefined || (typeof v === "number" && isNaN(v)))
    return "—";
  if (typeof v === "number") return v.toFixed(dec);
  return String(v);
};

// ─── Sub-componentes ──────────────────────────────────────────────────────────

const Seta = ({ label }) => (
  <div className="flex flex-col items-center my-1">
    <div className="w-0.5 h-4 bg-gray-400" />
    <ChevronDown size={16} className="text-gray-400 -mt-1" />
    {label && (
      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full border border-gray-200 mt-1">
        {label}
      </span>
    )}
  </div>
);

const SetaLateral = ({ label }) => (
  <div className="flex items-center mx-2 self-center">
    <ChevronRight size={16} className="text-gray-400" />
    {label && (
      <span className="text-xs text-gray-500 bg-gray-100 px-1 py-0.5 rounded border border-gray-200">
        {label}
      </span>
    )}
  </div>
);

const COR_CLASSES = {
  green: { borda: "border-green-500  bg-green-50", titulo: "bg-green-500" },
  blue: { borda: "border-blue-500   bg-blue-50", titulo: "bg-blue-500" },
  yellow: { borda: "border-yellow-500 bg-yellow-50", titulo: "bg-yellow-500" },
  purple: { borda: "border-purple-500 bg-purple-50", titulo: "bg-purple-500" },
  orange: { borda: "border-orange-500 bg-orange-50", titulo: "bg-orange-500" },
  red: { borda: "border-red-500    bg-red-50", titulo: "bg-red-500" },
  teal: { borda: "border-teal-500   bg-teal-50", titulo: "bg-teal-500" },
  pink: { borda: "border-pink-500   bg-pink-50", titulo: "bg-pink-500" },
  indigo: { borda: "border-indigo-500 bg-indigo-50", titulo: "bg-indigo-500" },
  gray: { borda: "border-gray-500   bg-gray-50", titulo: "bg-gray-500" },
};

const Bloco = ({ titulo, cor = "gray", entradas = [], saidas = [] }) => {
  const { borda, titulo: tituloCor } = COR_CLASSES[cor] ?? COR_CLASSES.gray;

  return (
    <div
      className={`rounded-lg border-2 shadow-sm overflow-hidden min-w-[210px] ${borda}`}
    >
      <div className={`${tituloCor} text-white text-center py-1.5 px-3`}>
        <span className="text-sm font-bold tracking-wide">{titulo}</span>
      </div>

      <div className="p-3 space-y-2">
        {entradas.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase text-gray-500 mb-1">
              Entradas
            </p>
            {entradas.map(({ label, value, unit }, i) => (
              <div key={i} className="flex justify-between text-xs gap-2">
                <span className="text-gray-600 truncate">{label}</span>
                <span className="font-mono font-semibold text-gray-800 whitespace-nowrap">
                  {fmt(value)}{" "}
                  <span className="font-normal text-gray-500">{unit}</span>
                </span>
              </div>
            ))}
          </div>
        )}

        {entradas.length > 0 && saidas.length > 0 && (
          <hr className="border-gray-300" />
        )}

        {saidas.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase text-gray-500 mb-1">
              Saídas
            </p>
            {saidas.map(({ label, value, unit }, i) => (
              <div key={i} className="flex justify-between text-xs gap-2">
                <span className="text-gray-600 truncate">{label}</span>
                <span className="font-mono font-semibold text-gray-800 whitespace-nowrap">
                  {fmt(value)}{" "}
                  <span className="font-normal text-gray-500">{unit}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const BlocoDestaque = ({ titulo, value, unit, cor = "gray", dec = 0 }) => {
  const destaques = {
    green: "border-green-500  bg-green-100  text-green-800",
    blue: "border-blue-500   bg-blue-100   text-blue-800",
    orange: "border-orange-500 bg-orange-100 text-orange-800",
    yellow: "border-yellow-500 bg-yellow-100 text-yellow-800",
    gray: "border-gray-500   bg-gray-100   text-gray-800",
  };
  return (
    <div
      className={`rounded-lg border-2 shadow-sm px-6 py-4 text-center ${destaques[cor] ?? destaques.gray}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">
        {titulo}
      </p>
      <p className="text-3xl font-black">
        {fmt(value, dec)} <span className="text-lg font-semibold">{unit}</span>
      </p>
    </div>
  );
};

// ─── Linha horizontal com múltiplos blocos e setas entre eles ─────────────────

const LinhaHorizontal = ({ blocos }) => (
  <div className="flex justify-center items-start gap-0">
    {blocos.map((bloco, i) => (
      <div key={i} className="flex items-center">
        {i > 0 && <SetaLateral />}
        <Bloco {...bloco} />
      </div>
    ))}
  </div>
);

// ─── Componente principal ─────────────────────────────────────────────────────

/**
 * Visualiza o fluxo completo de cálculo da produção de açúcar:
 *   Extração
 *     ↓
 *   [Regeneradores | Sulfitação | Caleação]  (Tratamento)
 *     ↓
 *   Trocador de Calor → Balão Flash → Filtro Rotativo
 *     ↓
 *   Decantador → Filtro Prensa (lodo)
 *     ↓ (caldo)
 *   Peneira Rotativa → Evaporadores → Cozedores
 *     ↓
 *   ■ Total de Sacas ■
 *
 * @param {{ resultados: object, dados: object }} props
 */
const FluxoCalculoAcucar = ({ resultados, dados }) => {
  if (!resultados) {
    return (
      <div className="text-center text-gray-400 py-12 border-2 border-dashed border-gray-200 rounded-lg">
        <p className="text-sm">
          Execute o cálculo para visualizar o fluxo do processo.
        </p>
      </div>
    );
  }

  // ── Atalhos ──
  const ext = resultados?.Extracao?.Extração;
  const regen = resultados?.Regeneradores?.Aquecedor;
  const sulf = resultados?.Sulfitacao?.Sulfitacao;
  const cal = resultados?.Caleacao?.Caleacao;
  const tc = resultados?.TrocadorCalor?.TrocadorCalor;
  const flash = resultados?.Flash?.["Balao Flash"];
  const fr = resultados?.FiltroRotativo?.["Filtro Rotativo"];
  const dec = resultados?.Decantador?.Decantador;
  const fp = resultados?.FiltroPrensa?.["Filtro Prensa"];
  const pr = resultados?.PeneiraRotativa?.["Peneira Rotativa"];
  const evap = resultados?.Evaporadores?.Evaporadores;
  const coz = resultados?.Cozedores?.Cozedores;

  const brixMisto = ext?.["Brix do Caldo Misto (º)"];
  const caldoFabrica = ext?.["Vazão de Caldo para a Fábrica (m³/h)"];

  const tempRegOut = regen?.["Lista de Temperaturas (ºC)"]?.slice(-1)[0];
  const tempTCOut = tc?.["Lista de Temperaturas (ºC)"]?.slice(-1)[0];

  return (
    <div className="w-full overflow-x-auto py-4">
      <h3 className="text-lg font-bold mb-6 text-gray-700">
        Fluxo do Processo de Cálculo — Produção de Açúcar
      </h3>

      {/* ── 1. Extração ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Extração (Moenda)"
          cor="green"
          entradas={[
            {
              label: "Tonelada de Cana/dia",
              value: dados?.toneladaCana,
              unit: "t/dia",
            },
            { label: "Fibra da Cana", value: dados?.fibraCana, unit: "%" },
            { label: "Extração", value: dados?.extracaoMoenda, unit: "%" },
            {
              label: "Umidade do Bagaço",
              value: dados?.umidadeBagaço,
              unit: "%",
            },
            {
              label: "Brix Caldo Primário",
              value: dados?.brixCaldoPrimario,
              unit: "º",
            },
          ]}
          saidas={[
            {
              label: "Caldo Misto",
              value: ext?.["Vazão de Caldo Misto (m³/h)"],
              unit: "m³/h",
            },
            { label: "Brix Caldo Misto", value: brixMisto, unit: "º" },
            {
              label: "Cana/hora",
              value: ext?.["Tonelada de Cana por hora"],
              unit: "t/h",
            },
            {
              label: "Disponibilidade",
              value: ext?.["Disponibilidade Geral (h)"],
              unit: "h/dia",
            },
            { label: "Embebição", value: ext?.["Embebição (%)"], unit: "%" },
            {
              label: "Bagaço",
              value: ext?.["Vazão de Bagaço (ton/h)"],
              unit: "ton/h",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label="caldo misto" />
      </div>

      {/* ── 2. Tratamento (Regeneradores | Sulfitação | Caleação) ── */}
      <LinhaHorizontal
        blocos={[
          {
            titulo: "Regeneradores",
            cor: "blue",
            entradas: [
              {
                label: "Temp. Entrada",
                value: dados?.temperaturaCaldoPrimario,
                unit: "ºC",
              },
              { label: "Brix", value: brixMisto, unit: "º" },
              {
                label: "Vazão Entrada",
                value: caldoFabrica,
                unit: "m³/h",
              },
            ],
            saidas: [
              { label: "Temp. Saída", value: tempRegOut, unit: "ºC" },
              {
                label: "Fluido Quente",
                value: regen?.["Vazão do Fluido Quente (ton/h)"],
                unit: "t/h",
              },
              {
                label: "Carga Térmica",
                value: regen?.["Carga térmica (10^6 kcal/h)"],
                unit: "×10⁶ kcal/h",
              },
            ],
          },
          {
            titulo: "Sulfitação",
            cor: "yellow",
            entradas: [
              {
                label: "Vazão Caldo",
                value: caldoFabrica,
                unit: "m³/h",
              },
            ],
            saidas: [
              {
                label: "Enxofre",
                value: sulf?.["Vazão de Enxofre (kg/h)"],
                unit: "kg/h",
              },
              {
                label: "Oxigênio",
                value: sulf?.["Vazão de Oxigênio (kg/h)"],
                unit: "kg/h",
              },
            ],
          },
          {
            titulo: "Caleação",
            cor: "orange",
            entradas: [
              {
                label: "Vazão Caldo",
                value: caldoFabrica,
                unit: "m³/h",
              },
              {
                label: "Brix Entrada",
                value: brixMisto,
                unit: "º",
              },
            ],
            saidas: [
              {
                label: "Brix Saída",
                value: cal?.["Brix Saída (°Bx)"],
                unit: "º",
              },
              {
                label: "Vazão Saída",
                value: cal?.["Vazão Caldo Saída (kg/h)"],
                unit: "kg/h",
              },
              {
                label: "Vazão de Cal",
                value: cal?.["Vazão de Cal (kg/h)"],
                unit: "kg/h",
              },
            ],
          },
        ]}
      />

      <div className="flex justify-center">
        <Seta label="caldo tratado" />
      </div>

      {/* ── 3. Trocador de Calor ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Trocador de Calor"
          cor="red"
          entradas={[
            { label: "Temp. Entrada", value: tempRegOut, unit: "ºC" },
            { label: "Brix", value: cal?.["Brix Saída (°Bx)"], unit: "º" },
            {
              label: "Vazão",
              value: cal?.["Vazão Caldo Saída (kg/h)"]
                ? cal["Vazão Caldo Saída (kg/h)"] / 1000
                : null,
              unit: "ton/h",
            },
          ]}
          saidas={[
            { label: "Temp. Saída", value: tempTCOut, unit: "ºC" },
            {
              label: "Consumo de Vapor",
              value: tc?.["Consumo de vapor (t/h)"],
              unit: "t/h",
            },
            {
              label: "Carga Térmica",
              value: tc?.["Carga térmica (10^6 kcal/h)"],
              unit: "×10⁶ kcal/h",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label={`${fmt(tempTCOut)} ºC → 99 ºC`} />
      </div>

      {/* ── 4. Balão Flash ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Balão Flash"
          cor="purple"
          entradas={[
            { label: "Temp. Entrada", value: tempTCOut, unit: "ºC" },
            { label: "Temp. Saída", value: 99, unit: "ºC" },
            { label: "Brix", value: cal?.["Brix Saída (°Bx)"], unit: "º" },
          ]}
          saidas={[
            {
              label: "Vazão Saída",
              value: flash?.["Vazão de Saída do Balão Flash (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Brix Saída",
              value: flash?.["Brix de Saída do Balão Flash (º)"],
              unit: "º",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label="caldo clarificado" />
      </div>

      {/* ── 5. Filtro Rotativo ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Filtro Rotativo"
          cor="teal"
          entradas={[
            {
              label: "Vazão Entrada",
              value: flash?.["Vazão de Saída do Balão Flash (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Brix Entrada",
              value: flash?.["Brix de Saída do Balão Flash (º)"],
              unit: "º",
            },
          ]}
          saidas={[
            {
              label: "Vazão Saída",
              value: fr?.["Vazão de Saída do Filtro Rotativo (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Brix Saída",
              value: fr?.["Brix de Saída do Filtro Rotativo (º)"],
              unit: "º",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta />
      </div>

      {/* ── 6. Decantador + Filtro Prensa (lado a lado) ── */}
      <div className="flex justify-center items-start gap-0">
        {/* Decantador */}
        <Bloco
          titulo="Decantador"
          cor="indigo"
          entradas={[
            {
              label: "Vazão Entrada",
              value: fr?.["Vazão de Saída do Filtro Rotativo (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Brix Entrada",
              value: fr?.["Brix de Saída do Filtro Rotativo (º)"],
              unit: "º",
            },
            { label: "Retenção", value: 17, unit: "%" },
          ]}
          saidas={[
            {
              label: "Caldo Decantado",
              value: dec?.["Vazão de Caldo na Saída do Decantador (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Brix Decantado",
              value: dec?.["Brix do Caldo na Saída do Decantador (º)"],
              unit: "º",
            },
            {
              label: "Lodo",
              value: dec?.["Vazão de Lodo (ton/h)"],
              unit: "ton/h",
            },
          ]}
        />

        {/* Seta lateral para Filtro Prensa */}
        <SetaLateral label="lodo" />

        {/* Filtro Prensa */}
        <Bloco
          titulo="Filtro Prensa"
          cor="pink"
          entradas={[
            {
              label: "Lodo",
              value: dec?.["Vazão de Lodo (ton/h)"],
              unit: "ton/h",
            },
            { label: "Brix Lodo", value: dados?.brixLodo, unit: "º" },
          ]}
          saidas={[
            {
              label: "Filtrado",
              value: fp?.["Vazão de Filtrado (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Brix Filtrado",
              value: fp?.["Brix do Filtrado (º)"],
              unit: "º",
            },
            {
              label: "Massa Torta",
              value: fp?.["Massa da Torta (ton/h)"],
              unit: "ton/h",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label="caldo decantado" />
      </div>

      {/* ── 7. Peneira Rotativa ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Peneira Rotativa"
          cor="teal"
          entradas={[
            {
              label: "Vazão Entrada",
              value: dec?.["Vazão de Caldo na Saída do Decantador (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Brix Entrada",
              value: dec?.["Brix do Caldo na Saída do Decantador (º)"],
              unit: "º",
            },
          ]}
          saidas={[
            {
              label: "Vazão Saída",
              value:
                pr?.["Vazão de Caldo na Saída da Peneira Rotativa (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Brix Saída",
              value: pr?.["Brix de Saída da Peneira Rotativa (º)"],
              unit: "º",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label="caldo para evaporação" />
      </div>

      {/* ── 8. Evaporadores ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Evaporadores"
          cor="blue"
          entradas={[
            {
              label: "Brix Entrada",
              value: pr?.["Brix de Saída da Peneira Rotativa (º)"],
              unit: "º",
            },
            {
              label: "Vazão Entrada",
              value:
                pr?.["Vazão de Caldo na Saída da Peneira Rotativa (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Pressão Vapor",
              value: dados?.pressaoVapor,
              unit: "kgf/cm²",
            },
            { label: "Brix Alvo Xarope", value: dados?.brixXarope, unit: "º" },
          ]}
          saidas={[
            {
              label: "Brix Final (Xarope)",
              value: evap?.["Brix Final (º)"],
              unit: "º",
            },
            {
              label: "Injeção Vapor VE",
              value: evap?.["Injeção de Vapor VE (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Consumo Total Vapor",
              value:
                evap?.["Consumo Total de Vapor (kg/h)"] != null
                  ? evap["Consumo Total de Vapor (kg/h)"] / 1000
                  : null,
              unit: "ton/h",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label="xarope" />
      </div>

      {/* ── 9. Cozedores ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Cozedores"
          cor="orange"
          entradas={[
            {
              label: "Brix Xarope",
              value: evap?.["Brix Final (º)"],
              unit: "º",
            },
            { label: "Pol Xarope", value: dados?.polXarope, unit: "º" },
            { label: "Brix Mel Final", value: dados?.brixMelF, unit: "º" },
            { label: "Pureza Mel Final", value: dados?.purezMelF, unit: "%" },
          ]}
          saidas={[
            {
              label: "Açúcar Final",
              value: coz?.["Vazão de Açúcar Final"],
              unit: "ton/h",
            },
            {
              label: "Mel Final",
              value: coz?.["Vazão de Mel Final"],
              unit: "ton/h",
            },
            { label: "SJM", value: coz?.["SJM (%)"], unit: "%" },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label={`disponibilidade × produção`} />
      </div>

      {/* ── Resultado final ── */}
      <div className="flex justify-center gap-6">
        <BlocoDestaque
          titulo="Total de Sacas"
          value={coz?.["Total de Sacas"]}
          unit="sacas/dia"
          cor="yellow"
          dec={0}
        />
        <BlocoDestaque
          titulo="SJM"
          value={coz?.["SJM (%)"] != null ? parseFloat(coz["SJM (%)"]) : null}
          unit="%"
          cor="orange"
          dec={2}
        />
      </div>
    </div>
  );
};

export default FluxoCalculoAcucar;
