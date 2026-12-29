import { Component } from "react";
import { registrarErro } from "../services/registroDeErros";
import TelaDeErro from "./TelaDeErro";

/**
 * Se uma tela quebra ao ser desenhada, mostra um aviso no lugar da página em
 * branco e registra o erro. chave: quando muda (outra tela), tenta de novo.
 * Fica em dois lugares: em volta da tela aberta (Home.jsx), para o menu
 * continuar funcionando, e em volta de tudo (main.jsx).
 */
export default class LimiteDeErro extends Component {
  state = { erro: null, numero: null };

  static getDerivedStateFromError(erro) {
    return { erro, numero: null };
  }

  componentDidCatch(erro, info) {
    registrarErro(erro, info?.componentStack).then(
      (numero) => numero && this.state.erro === erro && this.setState({ numero }),
    );
  }

  componentDidUpdate(antes) {
    if (this.state.erro && antes.chave !== this.props.chave) this.setState({ erro: null });
  }

  render() {
    return this.state.erro ? <TelaDeErro numero={this.state.numero} /> : this.props.children;
  }
}
