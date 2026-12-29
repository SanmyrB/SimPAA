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

const Bloco = ({ titulo, cor = "gray", entradas = [], saidas = [] }) => {
  const corClasses = {
    green: "border-green-500 bg-green-50",
    blue: "border-blue-500 bg-blue-50",
    yellow: "border-yellow-500 bg-yellow-50",
    purple: "border-purple-500 bg-purple-50",
    orange: "border-orange-500 bg-orange-50",
    red: "border-red-500 bg-red-50",
    teal: "border-teal-500 bg-teal-50",
    gray: "border-gray-500 bg-gray-50",
  };

  const tituloClasses = {
    green: "bg-green-500",
    blue: "bg-blue-500",
    yellow: "bg-yellow-500",
    purple: "bg-purple-500",
    orange: "bg-orange-500",
    red: "bg-red-500",
    teal: "bg-teal-500",
    gray: "bg-gray-500",
  };

  return (
    <div
      className={`rounded-lg border-2 shadow-sm overflow-hidden min-w-[220px] ${corClasses[cor]}`}
    >
      {/* Cabeçalho */}
      <div
        className={`${tituloClasses[cor]} text-white text-center py-1.5 px-3`}
      >
        <span className="text-sm font-bold tracking-wide">{titulo}</span>
      </div>

      <div className="p-3 space-y-2">
        {/* Entradas */}
        {entradas.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase text-gray-500 mb-1">
              Entradas
            </p>
            {entradas.map(({ label, value, unit }, i) => (
              <div key={i} className="flex justify-between text-xs gap-2">
                <span className="text-gray-600">{label}</span>
                <span className="font-mono font-semibold text-gray-800 whitespace-nowrap">
                  {fmt(value)}{" "}
                  <span className="font-normal text-gray-500">{unit}</span>
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Divisor */}
        {entradas.length > 0 && saidas.length > 0 && (
          <hr className="border-gray-300" />
        )}

        {/* Saídas */}
        {saidas.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase text-gray-500 mb-1">
              Saídas
            </p>
            {saidas.map(({ label, value, unit }, i) => (
              <div key={i} className="flex justify-between text-xs gap-2">
                <span className="text-gray-600">{label}</span>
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

const BlocoDestaque = ({ titulo, value, unit, cor = "gray" }) => {
  const corClasses = {
    green: "border-green-500 bg-green-100 text-green-800",
    blue: "border-blue-500 bg-blue-100 text-blue-800",
    purple: "border-purple-500 bg-purple-100 text-purple-800",
    orange: "border-orange-500 bg-orange-100 text-orange-800",
    gray: "border-gray-500 bg-gray-100 text-gray-800",
  };
  return (
    <div
      className={`rounded-lg border-2 shadow-sm px-6 py-4 text-center ${corClasses[cor]}`}
    >
      <p className="text-xs font-semibold uppercase tracking-wider mb-1 opacity-70">
        {titulo}
      </p>
      <p className="text-3xl font-black">
        {fmt(value, 1)} <span className="text-lg font-semibold">{unit}</span>
      </p>
    </div>
  );
};

// ─── Componente principal ─────────────────────────────────────────────────────

/**
 * Visualiza o fluxo completo de cálculo da destilaria:
 *   Extração + Cozedores + FiltroPrensa
 *     ↓
 *   Tanque de Mistura → Fermentação → Coluna AA1 → Coluna B
 *     ↓
 *   Produção Diária de Etanol
 *
 * @param {{ resultados: object, resultadosDestilacao: object, dados: object }} props
 */
const FluxoCalculoDest = ({ resultados, resultadosDestilacao, dados }) => {
  if (!resultados && !resultadosDestilacao) {
    return (
      <div className="text-center text-gray-400 py-12 border-2 border-dashed border-gray-200 rounded-lg">
        <p className="text-sm">
          Execute o cálculo para visualizar o fluxo do processo.
        </p>
      </div>
    );
  }

  // ── Extração ──
  const ext = resultados?.Extracao?.Extração;
  const caldoParaDest =
    ext?.["Vazão de Caldo Misto (m³/h)"] != null &&
    ext?.["Vazão de Caldo para a Fábrica (m³/h)"] != null
      ? ext["Vazão de Caldo Misto (m³/h)"] -
        ext["Vazão de Caldo para a Fábrica (m³/h)"]
      : null;

  // ── Cozedores ──
  const coz = resultados?.Cozedores?.Cozedores;

  // ── FiltroPrensa ──
  const fp = resultados?.FiltroPrensa?.["Filtro Prensa"];

  // ── Tanque Mistura ──
  const tm = resultadosDestilacao?.TanqueMistura?.["Tanque de Mistura"];

  // ── Fermentação ──
  const ferm = resultadosDestilacao?.Fermentacao?.Fermentacao;

  // ── Colunas ──
  const aa1 = resultadosDestilacao?.ColunaAA1?.["Coluna AA1"];
  const colB = resultadosDestilacao?.ColunaB?.["Coluna B"];

  const mEt_retornado = aa1 ? aa1["S1 (ton/h)"] + aa1["S2 (ton/h)"] : null;

  return (
    <div className="w-full overflow-x-auto py-4">
      <h3 className="text-lg font-bold mb-6 text-gray-700">
        Fluxo do Processo de Cálculo
      </h3>

      {/* ── Linha 1: entradas do tanque de mistura (lado a lado) ── */}
      <div className="flex justify-center items-end gap-4 mb-0">
        {/* Extração */}
        <Bloco
          titulo="Extração"
          cor="green"
          entradas={[
            {
              label: "Tonelada de Cana",
              value: ext?.["Tonelada de Cana por hora"],
              unit: "t/h",
            },
            {
              label: "Brix Caldo Primário",
              value: dados?.brixCaldoPrimario,
              unit: "º",
            },
          ]}
          saidas={[
            {
              label: "Caldo p/ Destilaria",
              value: caldoParaDest,
              unit: "m³/h",
            },
            {
              label: "Brix Caldo Misto",
              value: ext?.["Brix do Caldo Misto (º)"],
              unit: "º",
            },
          ]}
        />

        <SetaLateral label="caldo" />

        {/* Tanque de Mistura — bloco central */}
        <div className="flex flex-col items-center">
          <Bloco
            titulo="Tanque de Mistura"
            cor="blue"
            entradas={[
              { label: "Caldo p/ Dest.", value: caldoParaDest, unit: "m³/h" },
              {
                label: "Mel Final",
                value: coz?.["Vazão de Mel Final"],
                unit: "ton/h",
              },
              {
                label: "Filtrado",
                value: fp?.["Vazão de Filtrado (ton/h)"],
                unit: "ton/h",
              },
            ]}
            saidas={[
              {
                label: "Mosto",
                value: tm?.["Vazão do Mosto (m³/h)"],
                unit: "m³/h",
              },
              { label: "Brix Mosto", value: tm?.["ºBrix do Mosto"], unit: "º" },
              {
                label: "Pureza Mosto",
                value: tm?.["Pureza do Mosto (%)"],
                unit: "%",
              },
            ]}
          />
        </div>

        <SetaLateral label="mel" />

        {/* Cozedores */}
        <Bloco
          titulo="Cozedores"
          cor="yellow"
          entradas={[
            { label: "Brix Mel Final", value: dados?.brixMelF, unit: "º" },
            { label: "Pureza Mel Final", value: dados?.purezMelF, unit: "%" },
          ]}
          saidas={[
            {
              label: "Mel Final",
              value: coz?.["Vazão de Mel Final"],
              unit: "ton/h",
            },
          ]}
        />
      </div>

      {/* Filtro Prensa → Tanque de Mistura (seta extra) */}
      <div className="flex justify-center">
        <div className="flex flex-col items-center">
          <Seta label="mosto" />
        </div>
      </div>

      {/* ── Linha 2: Fermentação ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Fermentação"
          cor="orange"
          entradas={[
            {
              label: "Mosto",
              value: tm?.["Vazão do Mosto (ton/h)"],
              unit: "ton/h",
            },
            { label: "Brix Mosto", value: tm?.["ºBrix do Mosto"], unit: "º" },
            {
              label: "Pureza Mosto",
              value: tm?.["Pureza do Mosto (%)"],
              unit: "%",
            },
          ]}
          saidas={[
            {
              label: "Vinho Fermentado",
              value: ferm?.["Vazão do Vinho Fermentado (m³/h)"],
              unit: "m³/h",
            },
            {
              label: "Densidade Vinho",
              value: ferm?.["Densidade do Vinho (kg/m³)"],
              unit: "kg/m³",
            },
            {
              label: "GL do Vinho",
              value:
                ferm?.["GL do Vinho"] != null
                  ? ferm["GL do Vinho"] * 100
                  : null,
              unit: "º",
            },
            {
              label: "Etanol Disponível",
              value: ferm?.["Vazão de Etanol Disponível (m³/h)"],
              unit: "m³/h",
            },
            {
              label: "Fração de Etanol",
              value: ferm?.["Concentração de Etanol no Vinho"],
              unit: "",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label="vinho + fração Et." />
      </div>

      {/* ── Linha 3: Coluna AA1 ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Coluna AA1"
          cor="purple"
          entradas={[
            {
              label: "Vinho (vazIn)",
              value: ferm?.["Vazão do Vinho Fermentado (ton/h)"],
              unit: "ton/h",
            },
            {
              label: "Teor de Entrada",
              value: ferm?.["INPM do Vinho (% m/m)"],
              unit: "°INPM",
            },
            { label: "Fração Topo (92%)", value: 0.92, unit: "" },
            { label: "Fração Líq. (7%)", value: 0.07, unit: "" },
          ]}
          saidas={[
            { label: "S1 — Vapor Topo", value: aa1?.["S1 (ton/h)"], unit: "ton/h" },
            { label: "S2 — Líquido Lateral", value: aa1?.["S2 (ton/h)"], unit: "ton/h" },
            { label: "S3 — Fundo (perda)", value: aa1?.["S3 (ton/h)"], unit: "ton/h" },
            {
              label: "Etanol Retornado",
              value: aa1?.["Retorno de etanol total (m³/h)"],
              unit: "m³/h",
            },
            {
              label: "Etanol Perdido",
              value: aa1?.["Etanol perdido (m³/h)"],
              unit: "m³/h",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label={`S1+S2 = ${fmt(mEt_retornado)} ton/h`} />
      </div>

      {/* ── Linha 4: Coluna B ── */}
      <div className="flex justify-center">
        <Bloco
          titulo="Coluna B"
          cor="teal"
          entradas={[
            { label: "Entrada (S1+S2)", value: mEt_retornado, unit: "ton/h" },
            { label: "Fração Topo (93,2%)", value: 0.932, unit: "" },
            { label: "Fração Líq. (5,8%)", value: 0.058, unit: "" },
          ]}
          saidas={[
            { label: "S1 — AEHC Topo", value: colB?.["S1 (ton/h)"], unit: "ton/h" },
            { label: "S2 — Óleo fúsel", value: colB?.["S2 (ton/h)"], unit: "ton/h" },
            { label: "S3 — Fundo (perda)", value: colB?.["S3 (ton/h)"], unit: "ton/h" },
            {
              label: "Etanol Perdido",
              value: colB?.["Etanol perdido (m³/h)"],
              unit: "m³/h",
            },
            {
              label: "Vazão de AEHC",
              value: colB?.["Vazão de AEHC (m³/h)"],
              unit: "m³/h",
            },
          ]}
        />
      </div>

      <div className="flex justify-center">
        <Seta label={`S1 × disponibilidade`} />
      </div>

      {/* ── Resultado final ── */}
      <div className="flex justify-center">
        <BlocoDestaque
          titulo="Produção Diária de Etanol (AEHC)"
          value={colB?.["Total Produzido (m³/dia)"]}
          unit="m³/dia"
          cor="green"
        />
      </div>
    </div>
  );
};

export default FluxoCalculoDest;
