import { useState } from "react";
import { Link } from "react-router-dom";
import CadastroDeConta from "../components/CadastroDeConta";
import TelaDeEntrada from "../components/TelaDeEntrada";

const TIPOS = [
  ["estudante", "Estudante", "Recebeu um link do seu professor? Abra o link para já entrar na turma. Sem ele, a conta funciona igual, e dá para entrar numa turma depois."],
  ["professor", "Professor", "O cadastro de professor passa por aprovação. Enquanto espera, você já pode usar o simulador."],
];

const SignUp = () => {
  const [tipo, setTipo] = useState("estudante");
  const [enviado, setEnviado] = useState(false); // falta só o código do e-mail

  return (
    <TelaDeEntrada titulo={enviado ? "Confirme o seu e-mail" : "Crie sua conta"}>
      {!enviado && (
        <>
          <fieldset className="mt-4">
            <legend className="mb-2 font-semibold">Você é</legend>
            <div className="tipo">
              {TIPOS.map(([id, nome]) => (
                <label key={id}>
                  <input
                    type="radio"
                    name="tipo"
                    value={id}
                    checked={tipo === id}
                    onChange={() => setTipo(id)}
                  />
                  {nome}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="mt-2 text-sm text-gray-600">
            {TIPOS.find(([id]) => id === tipo)[2]}
          </p>
        </>
      )}
      <CadastroDeConta key={tipo} tipo={tipo} aoEnviar={() => setEnviado(true)} />
      <p className="mt-4 text-center">
        Já tem uma conta?{" "}
        <Link to="/">
          Entre aqui
        </Link>
      </p>
    </TelaDeEntrada>
  );
};

export default SignUp;
