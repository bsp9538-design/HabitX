import { native } from "./mobile";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (
  !native &&
  import.meta.env.PROD &&
  location.protocol !== "file:" &&
  "serviceWorker" in navigator
) {
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js").catch(console.warn),
  );
}
