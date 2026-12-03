import { aplicar } from "./estiloAtual";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

aplicar();
createRoot(document.getElementById("raiz")!).render(<StrictMode><App /></StrictMode>);
