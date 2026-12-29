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

api.get("/coletores", async (req, res) => {
  try {
    const horaAtual = new Date().toTimeString().split(" ")[0];

    const [results] = await pool.execute(
      "SELECT * FROM dbinputpross WHERE hora <= ?",
      [horaAtual],
    );

    res.json({
      success: true,
      data: results,
      count: results.length,
    });
  } catch (err) {
    console.error("Erro ao buscar coletores:", err);
    res.status(500).json({
      success: false,
      message: "Erro ao buscar coletores",
      error: err.message,
    });
  }
});

api.get("/usuarios", async (req, res) => {
  try {
    const [results] = await pool.execute(
      "SELECT idUser, address, section FROM dblogin",
    );

    res.json({
      success: true,
      data: results,
      count: results.length,
    });
  } catch (err) {
    console.error("Erro ao buscar usuários:", err);
    res.status(500).json({
      success: false,
      message: "Erro ao buscar usuários",
      error: err.message,
    });
  }
});

api.post("/cadastrar", async (req, res) => {
  const { email, senha, area } = req.body;

  req.setTimeout(30000, () => {
    console.log("Timeout na requisição de cadastro");
  });

  if (!email || !senha || !area) {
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
    connection = await pool.getConnection();

    console.log("Criptografando senha...");
    const saltRounds = 10;
    const senhaCriptografada = await bcrypt.hash(senha, saltRounds);

    console.log("Senha criptografada com sucesso");

    const [existingUsers] = await connection.execute(
      "SELECT idUser FROM dblogin WHERE address = ?",
      [email],
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Este e-mail já está cadastrado",
      });
    }

    const [result] = await connection.execute(
      "INSERT INTO dblogin (address, password, section) VALUES (?, ?, ?)",
      [email, senhaCriptografada, area],
    );

    res.status(201).json({
      success: true,
      message: "Usuário cadastrado com sucesso!",
      data: {
        id: result.insertId,
        email: email,
        area: area,
      },
    });
  } catch (error) {
    console.error("ERRO no cadastro:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Este e-mail já está cadastrado",
      });
    }

    if (error.code === "ER_NO_SUCH_TABLE") {
      return res.status(500).json({
        success: false,
        message: "Tabela 'dblogin' não encontrada",
        error: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Erro no banco de dados",
      error: error.message,
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

api.post("/login", async (req, res) => {
  const { email, senha } = req.body;

  // Timeout
  req.setTimeout(30000, () => {});

  // Validação
  if (!email || !senha) {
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

    if (results.length === 0) {
      return res.status(401).json({
        success: false,
        message: "E-mail ou senha incorretos",
      });
    }

    const usuario = results[0];

    const senhaValida = await bcrypt.compare(senha, usuario.password);

    if (!senhaValida) {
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
      error: error.message,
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

app.listen(PORT, () => {
  console.log(`Servidor rodando: http://localhost:${PORT}`);
  console.log(`Banco: ${DB}`);
  console.log(`Bcrypt: Ativado`);
  console.log(`Timeouts configurados`);
  console.log(`Pool único de conexões`);
});
