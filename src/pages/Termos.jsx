import { Link } from "react-router-dom";
import DocumentoLegal, { Contato } from "../components/DocumentoLegal";
import { AUTOR } from "../utils/legal";

// Ao mudar algo importante, troque VERSAO_DOS_TERMOS em utils/legal.js
const Termos = () => (
  <DocumentoLegal titulo="Termos de Uso">
    <h2>1. O que é o SimPAA</h2>
    <p>
      O SimPAA, Simulador de Produção de Açúcar e Álcool, é um site gratuito para
      o ensino de engenharia química. Ele calcula a produção de açúcar, etanol,
      vapor e eletricidade de uma usina a partir dos dados que você digita.
    </p>

    <h2>2. Aceite</h2>
    <p>
      Ao criar uma conta, você concorda com estes Termos e com a{" "}
      <Link to="/privacidade">Política de Privacidade</Link>. O SimPAA é para
      professores e estudantes do ensino superior. Quem tem menos de 18 anos
      precisa da autorização de um responsável.
    </p>

    <h2>3. A sua conta</h2>
    <ul>
      <li>Use dados verdadeiros e um e-mail que só você acessa.</li>
      <li>Guarde a sua senha em segredo. Se suspeitar de acesso indevido, troque-a e avise pelo contato abaixo.</li>
      <li>A conta de professor passa pela aprovação do administrador, que confere se a pessoa dá aula na instituição informada.</li>
    </ul>

    <h2>4. Turmas</h2>
    <ul>
      <li>O professor aprovado recebe um link para enviar aos seus alunos. Quem entra por ele passa a fazer parte da turma.</li>
      <li>O professor vê o nome, o semestre e a data de entrada de cada aluno. Ele não vê as simulações.</li>
      <li>O aluno pode sair da turma quando quiser, e a conta continua. O professor pode remover um aluno, trocar o link ou fechar os cadastros.</li>
      <li>O professor deve enviar o link só para os seus alunos.</li>
    </ul>

    <h2>5. Uso permitido</h2>
    <p>Não é permitido:</p>
    <ul>
      <li>tentar acessar dados de outras pessoas ou contornar a segurança;</li>
      <li>sobrecarregar o site ou automatizar acessos em massa;</li>
      <li>se passar por professor ou por outra pessoa;</li>
      <li>registrar conteúdo ilegal ou ofensivo no nome, no curso ou na instituição.</li>
    </ul>

    <h2>6. Os resultados são para estudo</h2>
    <p>
      Os cálculos usam modelos simplificados, dados de referência e valores
      sorteados. Eles não substituem o projeto, a operação nem a análise de
      segurança de uma usina real. Para essas decisões, procure um profissional
      habilitado. As receitas mostradas não incluem custos e não são recomendação
      financeira.
    </p>

    <h2>7. Disponibilidade</h2>
    <p>
      O SimPAA é gratuito e oferecido como está. Ele pode ficar fora do ar, mudar
      ou ser encerrado. As simulações não ficam guardadas: use Exportar para levar
      os resultados. Se o site for encerrado, avisamos antes, no próprio site ou
      por e-mail.
    </p>

    <h2>8. Responsabilidade</h2>
    <p>
      Dentro do que a lei permite, o SimPAA não responde por decisões tomadas com
      base nos resultados, por dados digitados de forma errada nem por falhas de
      terceiros, como a sua internet ou os fornecedores do serviço. Nada aqui
      afasta direitos que a lei garante a você.
    </p>

    <h2>9. Encerramento</h2>
    <p>
      Você pode apagar a sua conta quando quiser, em Minha conta. Contas que
      descumprirem estes Termos podem ser suspensas.
    </p>

    <h2>10. Autoria</h2>
    <p>
      O código, o nome e os desenhos do SimPAA são de {AUTOR}. O código está
      aberto para leitura no GitHub. As simulações e os arquivos que você exporta
      são seus. Em trabalhos e relatórios, cite o SimPAA como fonte.
    </p>

    <h2>11. Mudanças e lei aplicável</h2>
    <p>
      A data da versão fica no topo. Se mudarmos algo importante, pedimos um novo
      aceite. Estes Termos seguem as leis do Brasil, e eventuais disputas são
      resolvidas no foro do seu domicílio.
    </p>

    <h2>12. Contato</h2>
    <p>
      <Contato />.
    </p>
  </DocumentoLegal>
);

export default Termos;
