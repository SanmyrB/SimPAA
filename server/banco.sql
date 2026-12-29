-- Tabela usada pelo cadastro e pelo login (server/index.js).
-- Montada a partir das consultas do código: conferir com o banco original.
CREATE TABLE IF NOT EXISTS dblogin (
  idUser   INT AUTO_INCREMENT PRIMARY KEY,
  address  VARCHAR(255) NOT NULL UNIQUE,  -- e-mail
  password VARCHAR(60)  NOT NULL,         -- hash do bcrypt
  section  VARCHAR(60)  NOT NULL          -- área do usuário
);
