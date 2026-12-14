// Dati già pronti al primo disegno della pagina: li mette il server (server.js) nell'HTML, così testo e foto
// ci sono subito, anche per i motori di ricerca che non eseguono JavaScript. Se mancano, si caricano come sempre.
let store = typeof window !== "undefined" ? window.__LB__ || {} : {};
export const setPreload = (data) => { store = data || {}; };
export const preloaded = (key) => store[key] ?? null;
