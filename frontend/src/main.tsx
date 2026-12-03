/**
 * Ponto de entrada do React: carrega os estilos globais e monta o App na
 * div #root do index.html.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
