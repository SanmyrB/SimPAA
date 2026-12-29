# Simulador sucroenergético

Plataforma web que simula a produção de açúcar, etanol e vapor de uma usina. Trabalho de Conclusão de Curso de Sanmyr B. M. Albuquerque (UFMS, 2026).

- [Texto do TCC](docs/tcc/TCC.pdf) e [apresentação](docs/tcc/apresentacao.pdf)

## Branches

| Branch | Conteúdo |
|---|---|
| `v1.0` | versão apresentada no TCC, com `sistBack` e `sistFront` separados, sem os atalhos de login das contas de teste |
| `production` | versão estável, a que as pessoas usam |
| `develop` | mudanças em andamento; vão para a `production` depois de testadas |

## Como as partes conversam

```mermaid
flowchart LR
  P["Pessoa no navegador"] --> S["src: site em React"]
  S -->|dados de entrada| C["src/calculos: modelos da usina"]
  C -->|resultados| S
  S -->|"/api: cadastro, login e coletores"| B["server: Express"]
  B --> M[("MySQL")]
```

- **Os cálculos rodam no navegador.** O servidor não participa da simulação.
- **Um endereço só.** Em produção, o Express entrega o site e responde em `/api`.

## Onde fica cada coisa

| Pasta | Conteúdo |
|---|---|
| `src/calculos` | modelos de açúcar, destilaria e vapor, sem nada de tela |
| `src/hooks` | ligam as telas de açúcar, etanol e vapor aos modelos |
| `src/pages`, `src/components`, `src/Routes`, `src/context` | telas, peças de tela, rotas e contexto |
| `server` | API em Express (`index.js`) e tabela de usuários (`banco.sql`) |
| `public/img` | imagens |
| `docs/tcc` | texto e apresentação do TCC |

## Rodar no computador

Precisa do Node 20.19 ou mais novo e do MySQL.

1. `npm install`
2. Copie `.env.example` para `.env` e preencha os dados do MySQL.
3. Crie o banco e rode `server/banco.sql` nele.
4. `npm run dev` e abra <http://localhost:5173>.

Para rodar como em produção: `npm run build` e depois `npm start` (<http://localhost:3001>).

## O que mudou desde o TCC

Toda mudança no sistema é registrada aqui, da mais nova para a mais antiga. O ponto de partida é a branch `v1.0`.

### 28/12/2026: um projeto só

**Cálculos:** nenhuma mudança. Os três arquivos de modelos só trocaram de pasta, então os resultados são os mesmos da `v1.0`.

**Organização**

| Antes | Agora |
|---|---|
| `sistFront/src` | `src` |
| `sistFront/src/assets/Library` | `src/calculos` |
| `sistFront/public` | `public` |
| `sistBack/index.js` | `server/index.js` |
| dois `package.json`, um para cada pasta | um só, na raiz |

- `npm run dev` abre o site e a API juntos (`concurrently`), e a API reinicia sozinha quando o código muda.
- Novos arquivos: este README, `.env.example`, `server/banco.sql` e os PDFs em `docs/tcc`.
- O `server/banco.sql` foi montado a partir das consultas do código e ainda precisa ser conferido com o banco original.

**Servidor**

- As rotas passaram a começar com `/api` (por exemplo, `/login` virou `/api/login`).
- O Express também entrega o site montado pelo `npm run build`. Com o site e a API no mesmo endereço, o `cors` deixou de ser necessário.
- O código passou de `require` para `import`, como no site.

**Telas**

- Login: retirados os atalhos de teclado que preenchiam o e-mail e a senha das contas de teste.
- Corrigidos os caminhos do logo e da imagem de fundo, que não apareciam no site montado.
- O endereço da API deixou de ser fixo em `http://localhost:3001`.
- O idioma da página passou de inglês para português.

**Arquivos retirados, por não serem usados**

- `components/pastaOrganizadora.jsx`
- `hooks/useAuth.js`, `hooks/useChartConfigAcucar.js` e `hooks/calculationUtils.js`
- `assets/Functions/dataFormatter.js`

**Dependências**

- Saíram `cors`, `lucide` (o site usa `lucide-react`) e `nodemon` (o Node já reinicia a API). Entrou `concurrently`.
- As demais foram atualizadas dentro da mesma versão principal, o que zerou os avisos do `npm audit` nessa data. As versões exatas estão no `package-lock.json`.

**Git**

- `.env`, `node_modules` e `dist` ficam fora do repositório, assim como a pasta `LIVROS`: os livros de referência têm direito autoral.

**Ainda não testado:** login e telas internas nesta estrutura, com o MySQL ligado.
