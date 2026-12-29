import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Mail, X } from "lucide-react";
import { AUTOR, DO_TCC_PARA_HOJE, EMAIL_DE_CONTATO, LINKS_DO_AUTOR } from "../utils/legal";

// Os três primeiros repetem, em poucas palavras, a Política de Privacidade:
// ao mudar um, confira o outro.
const TOPICOS = [
  [
    "Onde ficam os seus dados",
    "Nome, e-mail, instituição, curso e semestre ficam no banco do Supabase. As simulações rodam no seu navegador e não são enviadas.",
  ],
  [
    "O que protege a sua conta",
    "Senha forte, conexão cifrada e, se você ativar em Minha conta, um código do celular a cada login.",
  ],
  [
    "Para ir embora",
    "Apagar a conta, em Minha conta, tira os seus dados do banco na hora.",
  ],
  [
    "De onde vêm as contas",
    "Do TCC, revisado com os livros de Hugot e de Rein. O repositório mostra cada correção, com o motivo e a página.",
  ],
];

/** Janela "Quem faz". Só é montada enquanto está aberta. */
export default function QuemFaz({ aoFechar }) {
  const janela = useRef(null);
  useEffect(() => {
    janela.current.showModal();
  }, []);

  return (
    <dialog
      ref={janela}
      className="quem-faz"
      aria-labelledby="quem-faz"
      onClose={aoFechar}
      onClick={(e) => e.target === janela.current && janela.current.close()}
    >
      <div>
        <header>
          <h2 id="quem-faz">Quem faz o SimPAA</h2>
          <button type="button" aria-label="Fechar" onClick={() => janela.current.close()}>
            <X size={22} aria-hidden="true" />
          </button>
        </header>

        <section className="autor">
          <h3>{AUTOR}</h3>
          <p>
            O SimPAA nasceu como Trabalho de Conclusão de Curso na UFMS, em 2026.
            Ele é gratuito e serve para professores e estudantes de engenharia
            química verem como uma usina de açúcar e álcool funciona.
          </p>
          <ul>
            {LINKS_DO_AUTOR.map(([nome, endereco]) => (
              <li key={nome}>
                <a href={endereco} target="_blank" rel="noopener noreferrer">
                  {nome}
                </a>
              </li>
            ))}
          </ul>
          <p>{DO_TCC_PARA_HOJE}</p>
          {EMAIL_DE_CONTATO && (
            <p className="contato">
              <Mail size={16} aria-hidden="true" />
              <a href={`mailto:${EMAIL_DE_CONTATO}`}>{EMAIL_DE_CONTATO}</a>
            </p>
          )}
        </section>

        <div className="topicos">
          {TOPICOS.map(([titulo, texto]) => (
            <section key={titulo}>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </section>
          ))}
        </div>

        <footer>
          <Link to="/termos" onClick={aoFechar}>
            Termos de Uso
          </Link>
          <Link to="/privacidade" onClick={aoFechar}>
            Política de Privacidade
          </Link>
        </footer>
      </div>
    </dialog>
  );
}
