import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import Button from "../components/Button";
import Input from "../components/Input";
import CampoSenha from "../components/CampoSenha";
import Aviso from "../components/Aviso";
import ConfirmarEmail from "../components/ConfirmarEmail";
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
  const [semConfirmar, setSemConfirmar] = useState(null); // conta sem o código do e-mail

  const formik = useFormik({
    initialValues: { email: "", senha: "" },
    validationSchema,
    onSubmit: async ({ email, senha }) => {
      setErro("");
      try {
        await entrar(email, senha);
      } catch (e) {
        // O servidor só responde isto depois de conferir a senha
        if (e.code === "email_not_confirmed") return setSemConfirmar({ email, senha });
        setErro(mensagemDoErro(e));
      }
    },
  });

  if (usuario) return <Navigate to="/home" replace />;
  if (semConfirmar)
    return (
      <TelaDeEntrada titulo="Confirme o seu e-mail">
        <ConfirmarEmail conta={semConfirmar} />
      </TelaDeEntrada>
    );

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
        <Link to="/redefinir-senha">
          Esqueceu a senha?
        </Link>
      </p>
      <p className="mt-2 text-center">
        Não tem uma conta?{" "}
        <Link to="/signup">
          Registre-se
        </Link>
      </p>
    </TelaDeEntrada>
  );
};

export default SignIn;
