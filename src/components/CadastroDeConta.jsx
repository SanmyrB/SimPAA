import { createElement, useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import Button from "./Button";
import Input from "./Input";
import CampoSenha from "./CampoSenha";
import CaixaDeAceite from "./CaixaDeAceite";
import Aviso from "./Aviso";
import ConfirmarEmail from "./ConfirmarEmail";
import { criarConta } from "../services/conta";
import { useAuth } from "../context/useAuth";
import { LIMITE_DE_EMAIL, mensagemDoErro } from "../utils/erros";
import { REGRA_DA_SENHA, senhaForte } from "../utils/senha";

const texto = (nome) =>
  Yup.string().trim().max(80, "Use até 80 letras").required(`Preencha: ${nome}`);

const REGRAS = {
  nome: texto("nome"),
  email: Yup.string()
    .email("Digite um e-mail válido")
    .required("E-mail é obrigatório"),
  emailConf: Yup.string()
    .required("Confirmação de e-mail é obrigatória")
    .oneOf([Yup.ref("email")], "Os e-mails não são iguais"),
  ies: texto("instituição"),
  curso: texto("curso"),
  semestre: Yup.string().matches(/^([1-9]|1[0-2])$/, {
    message: "O semestre vai de 1 a 12",
    excludeEmptyString: true,
  }),
  senha: Yup.string()
    .required("Senha é obrigatória")
    .test("forte", `Use ${REGRA_DA_SENHA}`, (s) => senhaForte(s ?? "")),
};

// tipo: "professor" ou "estudante". convite: { codigo, curso } de quem abriu o
// link de um professor; a instituição vem dele. aoEnviar: chamado quando os
// dados foram aceitos e falta só o código do e-mail.
export default function CadastroDeConta({ tipo, convite, aoEnviar }) {
  const { configurado } = useAuth();
  const [aviso, setAviso] = useState(null);
  const [conta, setConta] = useState(null); // enviada, à espera do código
  const professor = tipo === "professor";

  const campos = [
    ["nome", { label: "Nome", autoComplete: "name", placeholder: "Digite seu nome" }],
    ["email", {
      label: "E-mail",
      type: "email",
      autoComplete: "username",
      placeholder: professor ? "De preferência, o da instituição" : "Digite seu e-mail",
    }],
    ["emailConf", { label: "Confirme seu e-mail", type: "email", placeholder: "Digite o e-mail de novo" }],
    !convite && ["ies", { label: "Instituição de ensino (IES)", placeholder: "Ex.: UFMS" }],
    ["curso", {
      label: professor ? "Curso em que dá aula" : "Curso",
      placeholder: "Ex.: Engenharia Química",
    }],
    !professor && ["semestre", { label: "Semestre (opcional)", inputMode: "numeric", placeholder: "Ex.: 7" }],
    ["senha", { Campo: CampoSenha, label: "Senha", autoComplete: "new-password", placeholder: "Crie uma senha" }],
  ].filter(Boolean);

  const formik = useFormik({
    initialValues: {
      ...Object.fromEntries(campos.map(([nome]) => [nome, ""])),
      curso: convite?.curso ?? "",
      aceite: false,
    },
    validationSchema: Yup.object({
      ...Object.fromEntries(campos.map(([nome]) => [nome, REGRAS[nome]])),
      aceite: Yup.boolean().oneOf([true], "Para criar a conta, leia e aceite os termos"),
    }),
    onSubmit: async ({ email, senha, nome, ies, curso, semestre }) => {
      setAviso(null);
      const nova = {
        email,
        senha,
        dados: {
          nome,
          ies,
          curso,
          semestre,
          ...(professor && { tipo }),
          ...(convite && { convite: convite.codigo }),
        },
      };
      try {
        await criarConta(nova);
      } catch (erro) {
        // "Já existe" recebe a mesma resposta de uma conta nova, e também o
        // pedido repetido, que só esbarra no limite se já houver cadastro
        if (!["user_already_exists", "email_exists", LIMITE_DE_EMAIL].includes(erro.code)) {
          setAviso({ erro: mensagemDoErro(erro) });
          return;
        }
      }
      setConta(nova);
      aoEnviar?.();
    },
  });

  if (conta) return <ConfirmarEmail conta={conta} professor={professor} />;

  return (
    <form onSubmit={formik.handleSubmit} noValidate className="cadastro mt-4">
      {campos.map(([nome, { Campo, ...props }]) => (
        <div key={nome} className={nome}>
          {createElement(Campo ?? Input, { ...props, ...formik.getFieldProps(nome) })}
          {formik.touched[nome] && formik.errors[nome] && (
            <Aviso aviso={{ erro: formik.errors[nome] }} />
          )}
        </div>
      ))}
      <div>
        <CaixaDeAceite
          marcado={formik.values.aceite}
          aoMudar={(v) => formik.setFieldValue("aceite", v)}
        />
        {formik.touched.aceite && formik.errors.aceite && (
          <Aviso aviso={{ erro: formik.errors.aceite }} />
        )}
      </div>
      <Aviso aviso={aviso} />
      <Button type="submit" disabled={formik.isSubmitting || !configurado}>
        {formik.isSubmitting
          ? "Cadastrando..."
          : professor
            ? "Pedir cadastro de professor"
            : "Criar conta de estudante"}
      </Button>
    </form>
  );
}
