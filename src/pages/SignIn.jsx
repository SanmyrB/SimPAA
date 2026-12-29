import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import Button from "../components/Button";
import Input from "../components/Input";
import CampoSenha from "../components/CampoSenha";
import Aviso from "../components/Aviso";
import TelaDeEntrada from "../components/TelaDeEntrada";
import { useAuth } from "../context/useAuth";
import { entrar } from "../services/conta";
import { mensagemDoErro } from "../utils/erros";

const validationSchema = Yup.object({
  email: Yup.string()
    .email("Digite um e-mail válido")
    .required("E-mail é obrigatório"),
  senha: Yup.string().required("Senha é obrigatória"),
});

const SignIn = () => {
  const { configurado, usuario } = useAuth();
  const [erro, setErro] = useState("");

  const formik = useFormik({
    initialValues: { email: "", senha: "" },
    validationSchema,
    onSubmit: async ({ email, senha }) => {
      setErro("");
      try {
        await entrar(email, senha);
      } catch (e) {
        setErro(mensagemDoErro(e));
      }
    },
  });

  if (usuario) return <Navigate to="/home" replace />;

  return (
    <TelaDeEntrada titulo="Entre com sua conta">
      {!configurado && (
        <Aviso
          aviso={{
            erro: "Falta configurar o Supabase: preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY no .env (veja supabase/LEIA-ME.md).",
          }}
        />
      )}
      <form onSubmit={formik.handleSubmit} noValidate className="mt-4 space-y-4">
        <div>
          <Input
            label="E-mail"
            type="email"
            autoComplete="username"
            placeholder="Digite seu e-mail"
            {...formik.getFieldProps("email")}
          />
          {formik.touched.email && formik.errors.email && (
            <Aviso aviso={{ erro: formik.errors.email }} />
          )}
        </div>
        <div>
          <CampoSenha
            label="Senha"
            autoComplete="current-password"
            {...formik.getFieldProps("senha")}
          />
          {formik.touched.senha && formik.errors.senha && (
            <Aviso aviso={{ erro: formik.errors.senha }} />
          )}
        </div>
        <Aviso aviso={erro && { erro }} />
        <Button type="submit" disabled={formik.isSubmitting || !configurado}>
          {formik.isSubmitting ? "Entrando..." : "Entrar"}
        </Button>
      </form>
      <p className="mt-4 text-center">
        <Link to="/redefinir-senha" className="text-blue-600 hover:text-blue-800">
          Esqueceu a senha?
        </Link>
      </p>
      <p className="mt-2 text-center">
        Não tem uma conta?{" "}
        <Link to="/signup" className="font-bold text-blue-600 hover:text-blue-800">
          Registre-se
        </Link>
      </p>
    </TelaDeEntrada>
  );
};

export default SignIn;
