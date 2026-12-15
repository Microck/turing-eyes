import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/app.css";
import { WebGpuGuidePage } from "./components/WebGpuGuidePage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WebGpuGuidePage />
  </StrictMode>
);
