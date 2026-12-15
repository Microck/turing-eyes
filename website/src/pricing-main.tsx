import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/app.css";
import { PricingPage } from "./components/PricingPage";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PricingPage />
  </StrictMode>
);
