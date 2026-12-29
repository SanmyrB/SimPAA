import DocumentoLegal, { Contato } from "../components/DocumentoLegal";

// LGPD, Lei 13.709/2018. Ao mudar algo importante, troque VERSAO_DOS_TERMOS em
// utils/legal.js. A janela QuemFaz.jsx resume este texto.
const Privacidade = () => (
  <DocumentoLegal titulo="Política de Privacidade">
    <p>
      Esta política explica quais dados o SimPAA guarda, para quê, quem vê e como
      você controla tudo isso, conforme a Lei Geral de Proteção de Dados (LGPD).
    </p>

    <h2>1. Quem cuida dos seus dados</h2>
    <p>
      O responsável (o “controlador”, na LGPD) é <Contato />, pessoa física.
    </p>

    <h2>2. Quais dados guardamos</h2>
    <ul>
      <li>
        <strong>Cadastro:</strong> nome, e-mail, instituição, curso, semestre
        (opcional) e senha. A senha é guardada cifrada (hash) pelo fornecedor do
        login, e nem nós conseguimos lê-la.
      </li>
      <li>
        <strong>Pedido de professor:</strong> a data do pedido, a resposta, quando
        ela foi dada e por quem.
      </li>
      <li>
        <strong>Turma:</strong> de qual professor você é aluno e a data em que
        entrou.
      </li>
      <li>
        <strong>Verificação em duas etapas</strong>, se você ativar: a ligação com
        o seu app autenticador.
      </li>
      <li>
        <strong>Aceite:</strong> a versão destes textos que você aceitou e quando.
      </li>
      <li>
        <strong>Mensagens:</strong> se você nos escrever, o seu e-mail e o que você
        contou, para entender e responder.
      </li>
      <li>
        <strong>Erros do site:</strong> quando uma tela quebra, a mensagem técnica,
        a página, o navegador, a versão do site e a sua conta. O que você digitou
        no simulador não vai.
      </li>
      <li>
        <strong>Dados técnicos:</strong> registros de acesso, como endereço IP,
        navegador, data e hora, guardados pelos fornecedores para segurança.
      </li>
    </ul>
    <p>
      <strong>As simulações não são enviadas.</strong> As contas rodam no seu
      navegador, e o que você digita nelas some quando você fecha a página. Não
      pedimos CPF, telefone, endereço nem localização, e não usamos cookies de
      publicidade nem ferramentas de rastreamento.
    </p>

    <h2>3. Para que usamos</h2>
    <ul>
      <li>
        <strong>Fazer o site funcionar</strong> (login, perfil, turmas e pedidos de
        professor) e falar com você sobre a conta: execução de contrato (art. 7º,
        V, da LGPD).
      </li>
      <li>
        <strong>Segurança</strong> (registros de acesso, confirmação de e-mail e
        limite de tentativas) e correção de erros do site: legítimo interesse (art. 7º, IX).
      </li>
    </ul>
    <p>Não vendemos, não alugamos e não usamos os seus dados para publicidade.</p>

    <h2>4. Quem vê os seus dados</h2>
    <ul>
      <li>
        <strong>O seu professor</strong>, se você está numa turma: nome, semestre e
        data de entrada.
      </li>
      <li>
        <strong>Quem tem o link de um professor:</strong> nome, curso e instituição
        desse professor.
      </li>
      <li>
        <strong>O administrador:</strong> nome, e-mail, curso e instituição de quem
        pede a conta de professor. Ele também administra o banco de dados e acessa
        o que está nele para manter o serviço.
      </li>
      <li>
        <strong>Fornecedores</strong> (os “operadores”, na LGPD): Supabase (banco
        de dados e login), Google (envio dos e-mails do login), Vercel (hospedagem
        do site) e GitHub (cópia de segurança cifrada). Eles tratam os dados só para prestar esse serviço.
      </li>
      <li>
        <strong>Autoridades:</strong> quando a lei ou uma ordem judicial exigir.
      </li>
    </ul>

    <h2>5. Dados fora do Brasil</h2>
    <p>
      Esses fornecedores podem guardar dados fora do Brasil. A transferência é
      necessária para prestar o serviço e segue o art. 33 da LGPD.
    </p>

    <h2>6. Por quanto tempo guardamos</h2>
    <p>
      Enquanto a sua conta existir. Quando você a apaga, em Minha conta, o perfil,
      o pedido de professor e o vínculo com a turma saem do banco na hora. Se um
      professor apaga a conta, os alunos dele continuam, com conta própria. Os
      erros do site saem 90 dias depois da última vez, ou junto com a conta. Os
      registros técnicos dos fornecedores são descartados no prazo de cada um.
    </p>
    <p>
      Toda semana guardamos uma cópia de segurança do cadastro e das turmas, cifrada
      com uma senha que só o responsável tem. Cada cópia é apagada depois de 30 dias.
      Por isso, os dados de uma conta apagada ainda ficam nas cópias por até 30 dias.
      Só abrimos uma cópia para recuperar o banco depois de uma falha.
    </p>

    <h2>7. Os seus direitos</h2>
    <p>Pela LGPD (art. 18), você pode pedir a qualquer momento:</p>
    <ul>
      <li>a confirmação de que tratamos os seus dados e o acesso a eles;</li>
      <li>a correção de dados incompletos, errados ou desatualizados;</li>
      <li>a anonimização, o bloqueio ou a eliminação de dados desnecessários;</li>
      <li>a portabilidade e a eliminação dos dados;</li>
      <li>a informação sobre com quem os compartilhamos;</li>
      <li>a oposição a um tratamento, quando cabível.</li>
    </ul>
    <p>
      Em Minha conta você vê e corrige o perfil e apaga a conta. Para o resto,
      escreva para o contato abaixo: respondemos em até 15 dias. Você também pode
      reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
    </p>

    <h2>8. Segurança</h2>
    <p>
      A senha precisa ser forte e é pedida de novo para trocá-la ou apagar a conta.
      Em Minha conta, você pode ativar a verificação em duas etapas. No banco, cada
      pessoa só acessa o próprio perfil. Nenhum sistema é 100% seguro: se acontecer
      um incidente que possa causar risco ou dano relevante, avisamos você e a ANPD.
    </p>

    <h2>9. O que fica no seu navegador</h2>
    <p>
      A sessão de login e, enquanto você troca uma senha esquecida, um aviso de que
      a troca não terminou. Os dois saem quando você sai da conta. Fica também a
      anotação de que você já viu o tutorial. Nada disso serve para rastrear você.
    </p>

    <h2>10. Idade</h2>
    <p>
      O SimPAA é para o ensino superior. Quem tem menos de 18 anos precisa da
      autorização de um responsável.
    </p>

    <h2>11. Mudanças e contato</h2>
    <p>
      A data da versão fica no topo. Se mudarmos algo importante, pedimos um novo
      aceite. Dúvidas e pedidos sobre os seus dados: <Contato />.
    </p>
  </DocumentoLegal>
);

export default Privacidade;
