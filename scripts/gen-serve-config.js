// Genera public/serve.json prima di build/avvio: impostazioni del programma `serve` che mette online il sito
// (comando di avvio su Railway: `npx serve -s build`, che legge build/serve.json).
//
// SITE_NOINDEX=1 → il sito resta raggiungibile da chi ha il link, ma chiede a Google e agli altri motori di
// ricerca di NON mostrarlo nei risultati (intestazione "X-Robots-Tag: noindex" su ogni pagina).
// Per farlo tornare visibile: togliere SITE_NOINDEX dalle variabili del frontend su Railway (si rifà la build).
const fs = require("fs");
const path = require("path");

const noindex = ["1", "true", "si", "sì", "yes"].includes(String(process.env.SITE_NOINDEX || "").trim().toLowerCase());

const config = { headers: [] };
if (noindex) {
    config.headers.push({ source: "**", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] });
}

fs.writeFileSync(path.join(__dirname, "..", "public", "serve.json"), JSON.stringify(config, null, 2) + "\n");
console.log(`serve.json generato (${noindex ? "sito NASCOSTO ai motori di ricerca" : "sito visibile ai motori di ricerca"})`);
