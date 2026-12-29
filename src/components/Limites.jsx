import { LIMITES, VERSAO_DO_CALCULO } from "../usina/limites";

/** O que o modelo não responde, junto dos resultados. tela: usina, mix ou safra */
export default function Limites({ tela }) {
  return (
    <section className="folha limites">
      <h2>O que este modelo não considera</h2>
      <ul>
        {LIMITES[tela].map((texto) => (
          <li key={texto}>{texto}</li>
        ))}
      </ul>
      <p className="apoio">
        Versão do cálculo: {VERSAO_DO_CALCULO}. Cite no relatório, porque uma
        correção pode mudar os números.
      </p>
    </section>
  );
}
