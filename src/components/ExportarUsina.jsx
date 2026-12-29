import { useEffect, useState } from "react";
import { abasDaUsina, objetoDaUsina } from "../usina/exportar";
import { baixar, criarExcel, criarJson } from "../utils/arquivos";

const FORMATOS = [
  {
    tipo: "xlsx",
    nome: "Exportar Excel",
    texto: "Uma aba para cada assunto, pronta para gráficos e relatórios.",
    criar: (dados, r) => criarExcel(abasDaUsina(dados, r)),
  },
  {
    tipo: "json",
    nome: "Exportar JSON",
    texto: "Para usar em Python, MATLAB ou outro programa.",
    criar: (dados, r) => criarJson(objetoDaUsina(dados, r)),
  },
];

export default function ExportarUsina({ dados, resultado }) {
  const [baixado, setBaixado] = useState(null);

  // O botão confirma por um instante e volta ao nome dele
  useEffect(() => {
    if (!baixado) return;
    const espera = setTimeout(() => setBaixado(null), 1600);
    return () => clearTimeout(espera);
  }, [baixado]);

  const exportar = ({ tipo, criar }) => {
    const hoje = new Date().toLocaleDateString("sv"); // 2026-12-29
    baixar(`simpaa-usina-${hoje}.${tipo}`, criar(dados, resultado));
    setBaixado(tipo);
  };

  return (
    <section className="folha exportar">
      <div>
        <h2>Exportar resultados</h2>
        <p className="apoio">
          Vai a simulação inteira: dados de entrada, resultados, evaporadores
          efeito por efeito, índices e todos os valores calculados.
        </p>
      </div>
      {FORMATOS.map((formato) => (
        <div key={formato.tipo}>
          <button type="button" className="acao" onClick={() => exportar(formato)}>
            {baixado === formato.tipo ? "Arquivo baixado" : formato.nome}
          </button>
          <p className="apoio">{formato.texto}</p>
        </div>
      ))}
    </section>
  );
}
