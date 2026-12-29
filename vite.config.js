import { env } from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { SERVER_PORT = "3001" } = loadEnv(mode, ".", "SERVER_");

  return {
    plugins: [react(), tailwindcss()],
    // Commit publicado, que a Vercel informa: vai no registro de erros e no relato
    define: {
      "import.meta.env.VITE_VERSAO": JSON.stringify(
        env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
      ),
    },
    test: {
      include: ["{src,supabase}/**/testes/*.test.{js,jsx}"],
      silent: "passed-only",
      // Com o computador ocupado, as 13 safras e o banco em memória demoram mais
      testTimeout: 30_000,
      hookTimeout: 60_000,
    },
    // No desenvolvimento, o Vite repassa /api para o servidor Express
    server: { proxy: { "/api": `http://localhost:${SERVER_PORT}` } },
  };
});
