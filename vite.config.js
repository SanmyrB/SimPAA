import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { SERVER_PORT = "3001" } = loadEnv(mode, ".", "SERVER_");

  return {
    plugins: [react(), tailwindcss()],
    test: { include: ["{src,supabase}/**/testes/*.test.js"], silent: "passed-only" },
    // No desenvolvimento, o Vite repassa /api para o servidor Express
    server: { proxy: { "/api": `http://localhost:${SERVER_PORT}` } },
  };
});
