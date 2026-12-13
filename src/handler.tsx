import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import HandlerMap from "./HandlerMap";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HandlerMap />
  </StrictMode>,
);
