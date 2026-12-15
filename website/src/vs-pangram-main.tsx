import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/app.css";
import { VsPangramPage } from "./components/VsPangramPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <VsPangramPage />
  </StrictMode>
);
