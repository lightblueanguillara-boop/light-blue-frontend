// Mette online il sito (avvio su Railway: `node server.js`, vedi railway.json).
// Rispetto a `npx serve -s build`: manda le pagine pubbliche già scritte, con titolo, descrizione e scheda dati,
// così Google e gli assistenti AI le leggono anche senza JavaScript; risponde 404 agli indirizzi inesistenti.
// Se qualcosa va storto (API spenta, errore nel disegno) manda la pagina «vuota» di prima, che si completa nel browser.
const fs = require("fs");
const http = require("http");
const path = require("path");
const compression = require("compression");
const handler = require("serve-handler");
const app = require("./build-ssr/render.js");

const BUILD = path.join(__dirname, "build");
const PORT = process.env.PORT || 3000;
const API = `${(process.env.API_URL || process.env.REACT_APP_BACKEND_URL || "https://api.lightblueanguillara.com").replace(/\/$/, "")}/api`;
const HIDDEN = ["1", "true", "si", "sì", "yes"].includes(String(process.env.SITE_NOINDEX || "").trim().toLowerCase());
const TEMPLATE = fs.readFileSync(path.join(BUILD, "index.html"), "utf8");
const FRESH_MS = 60 * 1000;

// --- dati del sito (gli stessi pubblici che legge il browser), tenuti per un minuto -------------------------------
const SOURCES = { info: "/villa/info", gallery: "/gallery", reviews: "/reviews", lastMinute: "/villa/last-minute" };
const data = {};
let loadedAt = 0, loading = null;
const pages = new Map();

function load() {
    loading = loading || Promise.all(Object.entries(SOURCES).map(async ([key, url]) => {
        const r = await fetch(API + url, { signal: AbortSignal.timeout(4000) });
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        data[key] = await r.json();
    })).catch((e) => console.error("Dati non aggiornati:", e.message))
        .finally(() => { loadedAt = Date.now(); pages.clear(); loading = null; });
    return loading;
}
async function ready() {
    if (Date.now() - loadedAt > FRESH_MS) {
        const p = load();
        if (!data.info) await p;     // solo la prima volta si aspetta; poi si usa la copia e si aggiorna dietro le quinte
    }
}

// --- HTML ----------------------------------------------------------------------------------------------------------
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
const setMeta = (html, attr, name, value) =>
    html.replace(new RegExp(`(<meta ${attr}="${name}" content=")[^"]*(")`), (_, a, b) => a + esc(value) + b);

// La foto grande della home va chiesta per prima: è quello che si aspetta chi apre il sito. Il codice arriva subito dopo
// (la pagina è già scritta, si legge anche senza). Stesse condizioni di <picture> in Home.jsx: se non coincidono
// il telefono scarica due foto. Chi non legge AVIF ignora queste righe.
const HERO = "/img/hero-anguillara";
const TEL = "(max-width: 480px) and (orientation: portrait)";
const heroPreload = [
    ["tel", TEL],
    ["1280", `(max-width: 1024px) and (min-width: 480.02px), (max-width: 480px) and (orientation: landscape)`],
    ["1920", "(min-width: 1024.02px)"],
].map(([size, media]) => `<link rel="preload" as="image" type="image/avif" href="${HERO}-${size}.avif" media="${media}" fetchpriority="high" />`).join("\n");

function page(route) {
    const cached = pages.get(route);
    if (cached) return cached;
    const seo = app.seoFor(route, data);
    let html = TEMPLATE.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(seo.title)}</title>`);
    html = setMeta(html, "name", "description", seo.description);
    html = setMeta(html, "property", "og:title", seo.title);
    html = setMeta(html, "property", "og:description", seo.description);
    const head = [
        seo.canonical && `<link rel="canonical" href="${esc(seo.canonical)}" />`,
        seo.canonical && `<meta property="og:url" content="${esc(seo.canonical)}" />`,
        !seo.index && `<meta name="robots" content="noindex" />`,
        seo.googleCode && `<meta name="google-site-verification" content="${esc(seo.googleCode)}" />`,
        seo.jsonLd && `<script type="application/ld+json" id="seo-jsonld" data-path="${esc(route)}">${json(seo.jsonLd)}</script>`,
    ].filter(Boolean).join("\n");
    html = html.replace("</head>", () => `${head}\n</head>`);
    if (route === "/") {
        html = html.replace('<script defer="defer" src="/static/js/main', () => `${heroPreload}\n<script defer="defer" fetchpriority="low" src="/static/js/main`);
    }
    if (!app.isPrivatePath(route)) {
        try {
            const body = app.render(route, data);
            html = html.replace('<div id="root"></div>', () => `<div id="root">${body}</div>\n<script>window.__LB__=${json(data)}</script>`);
        } catch (e) { console.error(`Pagina ${route} non disegnata:`, e); }
    }
    // gli indirizzi inesistenti sono infiniti: non si tengono in memoria
    if (app.PUBLIC_PATHS.includes(route)) pages.set(route, html);
    return html;
}

const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${app.SITE_URL}/sitemap.xml\n`;
const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
    app.PUBLIC_PATHS.map((p) => `  <url><loc>${app.SITE_URL}${p}</loc></url>`).join("\n")}\n</urlset>\n`;

// --- risposte ------------------------------------------------------------------------------------------------------
function send(res, status, type, body) {
    res.statusCode = status;
    res.setHeader("Content-Type", `${type}; charset=utf-8`);
    res.setHeader("Cache-Control", "no-cache");
    res.end(body);
}
function redirect(res, to) { res.statusCode = 301; res.setHeader("Location", to); res.end(); }

function isFile(route) {
    const file = path.join(BUILD, route);
    if (!file.startsWith(BUILD + path.sep)) return false;
    try { return fs.statSync(file).isFile(); } catch { return false; }
}

async function answer(req, res) {
    if (req.method !== "GET" && req.method !== "HEAD") { res.setHeader("Allow", "GET, HEAD"); return send(res, 405, "text/plain", "Metodo non ammesso"); }
    const q = req.url.indexOf("?");
    const raw = q < 0 ? req.url : req.url.slice(0, q);
    const query = q < 0 ? "" : req.url.slice(q);
    let route;
    try { route = decodeURIComponent(raw); } catch { return send(res, 400, "text/plain", "Indirizzo non valido"); }
    if (/[\0\\]/.test(route)) return send(res, 400, "text/plain", "Indirizzo non valido");

    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (HIDDEN) res.setHeader("X-Robots-Tag", "noindex, nofollow");

    if (route === "/robots.txt") return send(res, 200, "text/plain", robots());
    if (route === "/sitemap.xml") return send(res, 200, "application/xml", sitemap());
    if (route === "/index.html") return redirect(res, `/${query}`);
    if (route.length > 1 && route.endsWith("/")) return redirect(res, `/${raw.replace(/^\/+|\/+$/g, "")}${query}`);

    if (route !== "/serve.json" && isFile(route)) {
        if (/\.html?$/.test(route) && !HIDDEN) res.setHeader("X-Robots-Tag", "noindex, nofollow");
        const cache = route.startsWith("/static/") ? "public, max-age=31536000, immutable" : route.startsWith("/img/") ? "public, max-age=604800" : "no-cache";
        // serve-handler non conosce il tipo delle foto AVIF: senza, con «nosniff», un browser può rifiutarle
        if (route.endsWith(".avif")) res.setHeader("Content-Type", "image/avif");
        return handler(req, res, { public: BUILD, cleanUrls: false, directoryListing: false, etag: true,
            headers: [{ source: "**", headers: [{ key: "Cache-Control", value: cache }] }] });
    }
    if (/\.[a-z0-9]{2,5}$/i.test(route)) return send(res, 404, "text/plain", "File non trovato");

    const isPrivate = app.isPrivatePath(route);
    if (isPrivate && !HIDDEN) res.setHeader("X-Robots-Tag", "noindex, nofollow");
    if (!isPrivate) await ready();
    const known = isPrivate || app.PUBLIC_PATHS.includes(route);
    return send(res, known ? 200 : 404, "text/html", page(route));
}

const compress = compression();
http.createServer((req, res) => {
    compress(req, res, () => {
        answer(req, res).catch((e) => {
            console.error("Errore:", e);
            if (!res.headersSent) send(res, 200, "text/html", TEMPLATE); else res.end();
        });
    });
}).listen(PORT, () => { console.log(`Sito online sulla porta ${PORT}${HIDDEN ? " (NASCOSTO ai motori di ricerca)" : ""}`); load(); });

process.on("SIGTERM", () => process.exit(0));
