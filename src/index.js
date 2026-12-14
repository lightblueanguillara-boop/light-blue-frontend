import React from "react";
import ReactDOM from "react-dom/client";
// Font ospitati dal sito (nessuna richiesta a Google Fonts)
import "@fontsource/outfit/300.css";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@/index.css";
import "react-day-picker/dist/style.css";   // qui e non nella pagina: il calendario arriva già scritto dal server
import App, { preloadPage } from "@/App";

preloadPage(window.location.pathname).then(() => {
  ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
