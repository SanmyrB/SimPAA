import { useEffect, useState } from "react";
import { baixar, criarExcel, criarJson } from "../utils/arquivos";

const FORMATOS = [
  ["xlsx", "Exportar Excel", "Uma aba para cada assunto, pronta para gráficos e relatórios."],
  ["json", "Exportar JSON", "Para usar em Python, MATLAB ou outro programa."],
];

/** Baixa a simulação. O conteúdo só é montado no clique. */
export default function Exportar({ nome, texto, criarAbas, criarObjeto }) {
  const [baixado, setBaixado] = useState(null);

  // O botão confirma por um instante e volta ao nome dele
  useEffect(() => {
    if (!baixado) return;
    const espera = setTimeout(() => setBaixado(null), 1600);
    return () => clearTimeout(espera);
  }, [baixado]);

  const exportar = (tipo) => {
    const hoje = new Date().toLocaleDateString("sv"); // 2026-12-29
    const arquivo =
      tipo === "xlsx" ? criarExcel(criarAbas()) : criarJson(criarObjeto());
    baixar(`simpaa-${nome}-${hoje}.${tipo}`, arquivo);
    setBaixado(tipo);
  };

  return (
    <section className="folha exportar">
      <div>
        <h2>Exportar resultados</h2>
        <p className="apoio">{texto}</p>
      </div>
      {FORMATOS.map(([tipo, rotulo, uso]) => (
        <div key={tipo}>
          <button type="button" className="acao" onClick={() => exportar(tipo)}>
            {baixado === tipo ? "Arquivo baixado" : rotulo}
          </button>
          <p className="apoio">{uso}</p>
        </div>
      ))}
    </section>
  );
}
