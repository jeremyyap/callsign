import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Board from "./Board";
import inkRed from "./assets/ink-red.webp";
import inkBlue from "./assets/ink-blue.webp";
import inkBystander from "./assets/ink-bystander.webp";
import "./styles.css";

// Fetch the revealed cards' ink now, so the first card turned over doesn't wait for it.
for (const src of [inkRed, inkBlue, inkBystander]) new Image().src = src;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Board />
  </StrictMode>,
);
