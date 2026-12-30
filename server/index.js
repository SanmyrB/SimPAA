import "dotenv/config";
import path from "node:path";
import express from "express";
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";

const app = express();
const api = express.Router();

// Site montado pelo "npm run build"
const SITE = path.resolve(import.meta.dirname, "../dist");

const HOST = process.env.MYSQL_HOST;
const USER = process.env.MYSQL_USER;
const PASSWORD = process.env.MYSQL_PASSWORD;
const DB = process.env.MYSQL_DB;
const PORT = process.env.SERVER_PORT;

// Middlewares
app.use(express.json());

const pool = mysql.createPool({
  host: HOST,
  user: USER,
  password: PASSWORD,
  database: DB,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  acquireTimeout: 60000,
  timeout: 60000,
});

pool
  .getConnection()
  .then((connection) => {
    console.log("Conectado ao MySQL!");
    connection.release();
  })
  .catch((err) => {
    console.error("ERRO DE CONEXÃO MYSQL:", err.message);
  });

api.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Servidor funcionando!",
    timestamp: new Date().toISOString(),
  });
});

// Até 10 tentativas por endereço a cada 10 minutos, para ninguém adivinhar senhas
const JANELA = 10 * 60 * 1000;
const tentativas = new Map();
function limitar(req, res, next) {
  const agora = Date.now();
  for (const [ip, t] of tentativas) if (agora - t.inicio > JANELA) tentativas.delete(ip);
  const t = tentativas.get(req.ip) ?? { inicio: agora, vezes: 0 };
  tentativas.set(req.ip, t);
  t.vezes += 1;
  if (t.vezes <= 10) return next();
  res.status(429).json({
    success: false,
    message: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
  });
}

// A mesma resposta com ou sem conta: não conta a ninguém quem é cadastrado
const CADASTRO_RECEBIDO = {
  success: true,
  message: "Cadastro recebido. Se este e-mail ainda não tinha conta, ela foi criada.",
};

const textos = (...valores) =>
  valores.every((v) => typeof v === "string" && v !== "" && v.length <= 200);

// Conferido quando o e-mail não existe, para a resposta demorar o mesmo tempo
const SENHA_DE_NINGUEM = bcrypt.hashSync("ninguém usa esta senha", 10);

api.post("/cadastrar", limitar, async (req, res) => {
  const { email, senha, area } = req.body ?? {};

  req.setTimeout(30000, () => {
    console.log("Timeout na requisição de cadastro");
  });

  if (!textos(email, senha, area)) {
    return res.status(400).json({
      success: false,
      message: "Todos os campos são obrigatórios",
    });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({
      success: false,
      message: "Formato de e-mail inválido",
    });
  }

  if (senha.length < 6) {
    return res.status(400).json({
      success: false,
      message: "A senha deve ter pelo menos 6 caracteres",
    });
  }

  let connection;
  try {
    const senhaCriptografada = await bcrypt.hash(senha, 10);
    connection = await pool.getConnection();

    const [existingUsers] = await connection.execute(
      "SELECT idUser FROM dblogin WHERE address = ?",
      [email],
    );

    if (existingUsers.length > 0) return res.json(CADASTRO_RECEBIDO);

    await connection.execute(
      "INSERT INTO dblogin (address, password, section) VALUES (?, ?, ?)",
      [email, senhaCriptografada, area],
    );

    res.json(CADASTRO_RECEBIDO);
  } catch (error) {
    console.error("ERRO no cadastro:", error);

    if (error.code === "ER_DUP_ENTRY") return res.json(CADASTRO_RECEBIDO);

    if (error.code === "ER_NO_SUCH_TABLE") {
      return res.status(500).json({
        success: false,
        message: "Tabela 'dblogin' não encontrada",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Erro no banco de dados",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

api.post("/login", limitar, async (req, res) => {
  const { email, senha } = req.body ?? {};

  // Timeout
  req.setTimeout(30000, () => {});

  // Validação
  if (!textos(email, senha)) {
    return res.status(400).json({
      success: false,
      message: "E-mail e senha são obrigatórios",
    });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({
      success: false,
      message: "Formato de e-mail inválido",
    });
  }

  try {
    const [results] = await pool.execute(
      "SELECT idUser, address, password, section FROM dblogin WHERE address = ?",
      [email],
    );

    const usuario = results[0];
    const senhaValida = await bcrypt.compare(senha, usuario?.password ?? SENHA_DE_NINGUEM);

    if (!usuario || !senhaValida) {
      return res.status(401).json({
        success: false,
        message: "E-mail ou senha incorretos",
      });
    }

    res.json({
      success: true,
      message: "Login realizado com sucesso!",
      data: {
        id: usuario.idUser,
        email: usuario.address,
        area: usuario.section,
      },
    });
  } catch (error) {
    console.error("ERRO no processo de login/DB:", error);
    return res.status(500).json({
      success: false,
      message: "Erro interno do servidor",
    });
  }
});

function validarParametro(valor, nomeCampo) {
  if (valor === undefined || valor === null || valor === "") {
    throw new Error(`Campo ${nomeCampo} é obrigatório`);
  }

  const valorConvertido = parseFloat(valor);
  if (isNaN(valorConvertido)) {
    throw new Error(`Campo ${nomeCampo} deve ser um número válido`);
  }

  return valorConvertido;
}

function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Rota da API que não existe
api.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Rota não encontrada: " + req.originalUrl,
  });
});

app.use("/api", api);

// O mesmo servidor entrega o site; as páginas são resolvidas pelo React Router
app.use(express.static(SITE));
app.get("/{*pagina}", (req, res) => {
  res.sendFile(path.join(SITE, "index.html"));
});

app.use((err, req, res, next) => {
  console.error("Erro não tratado:", err);
  res.status(500).json({
    success: false,
    message: "Erro interno do servidor",
  });
});

// Só este computador alcança o servidor: ele é do tempo do TCC, e nenhuma tela o usa
app.listen(PORT, "127.0.0.1", () => {
  console.log(`Servidor rodando: http://localhost:${PORT}`);
  console.log(`Banco: ${DB}`);
  console.log(`Bcrypt: Ativado`);
  console.log(`Timeouts configurados`);
  console.log(`Pool único de conexões`);
});
