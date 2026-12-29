import Button from "../components/Button";
import Input from "../components/Input";
import { Link } from "react-router-dom";
import * as Yup from "yup";
import axios from "axios";

const Inicio = () => {
  async function buscarDados() {
    try {
      // O await garante que o código espere a API responder antes de prosseguir
      const response = await axios.get("http://localhost:3001/coletores");

      // O axios joga o corpo da resposta dentro de .data
      console.log("Dados dos coletores:", response.data);
    } catch (error) {
      console.error("Erro ao consumir a API:", error);
    }
  }

  // Executa a função
  buscarDados();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Página Inicial</h1>
      <p>Bem-vindo ao sistema! Selecione uma opção no menu lateral.</p>
    </div>
  );
};

export default Inicio;
