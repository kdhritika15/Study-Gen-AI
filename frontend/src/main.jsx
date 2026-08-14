/**
 * main.jsx
 * ---------
 * Entry point Vite loads first (referenced from index.html).
 * Mounts the React app into the #root div and imports the global
 * Tailwind stylesheet.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
