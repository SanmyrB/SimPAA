import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import LimiteDeErro from "./components/LimiteDeErro";
import { ligarRegistroDeErros } from "./services/registroDeErros";

ligarRegistroDeErros();

// Uma publicação nova apaga os arquivos antigos das telas. Quem estava com o
// site aberto recebe a versão nova, no máximo uma recarga por minuto.
addEventListener("vite:preloadError", (evento) => {
  if (Date.now() - Number(sessionStorage.getItem("simpaa-recarga") ?? 0) < 60_000) return;
  evento.preventDefault();
  sessionStorage.setItem("simpaa-recarga", Date.now());
  location.reload();
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LimiteDeErro>
      <App />
    </LimiteDeErro>
  </StrictMode>
);
