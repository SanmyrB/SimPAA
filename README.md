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
