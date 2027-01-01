import { StrictMode, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/app.css";

/** Takes over a page's prerendered HTML. The dev server does not prerender, so there it draws from nothing. */
export function mount(page: ReactNode) {
  const root = document.getElementById("root")!;
  const tree = <StrictMode>{page}</StrictMode>;
  if (root.hasChildNodes()) hydrateRoot(root, tree);
  else createRoot(root).render(tree);
}
