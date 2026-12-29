import { useState } from "react";
import Input from "./Input";

// Campo de senha com a caixa "Mostrar senha". Recebe as props do Input.
export default function CampoSenha(props) {
  const [mostrar, setMostrar] = useState(false);
  return (
    <div>
      <Input
        placeholder="Digite sua senha"
        {...props}
        type={mostrar ? "text" : "password"}
        className="[&::-ms-reveal]:hidden"
      />
      <label className="mt-1 flex w-fit items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={mostrar}
          onChange={(e) => setMostrar(e.target.checked)}
        />
        Mostrar senha
      </label>
    </div>
  );
}
