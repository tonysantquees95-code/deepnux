import { aplicar } from "./estiloAtual";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { esquecerTokenAntigo } from "./conta";
import "./index.css";

aplicar();
esquecerTokenAntigo();
createRoot(document.getElementById("raiz")!).render(<StrictMode><App /></StrictMode>);
