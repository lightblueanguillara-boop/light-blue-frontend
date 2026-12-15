# Light Blue Anguillara — frontend

Sito pubblico e pannello di gestione della casa vacanze **Light Blue – Anguillara Sabazia**.
React (Create React App + craco), Tailwind CSS, componenti Radix/shadcn.

Il backend (FastAPI) è nel repository `light_blue_anguillara`.

## Sviluppo locale

```bash
npm ci
REACT_APP_BACKEND_URL=http://localhost:8001 npm start
```

## Build di produzione

```bash
npm ci
REACT_APP_BACKEND_URL=https://api.lightblueanguillara.com npm run build
npm run serve      # oppure, senza le pagine già scritte: npx serve -s build
```

`REACT_APP_BACKEND_URL` viene inserita nel codice al momento della build: se cambia, serve una nuova build.

## Nascondere il sito ai motori di ricerca

Con la variabile `SITE_NOINDEX=1` (frontend su Railway) ogni pagina risponde con `X-Robots-Tag: noindex, nofollow`:
il sito resta raggiungibile da chi ha il link, ma Google e gli altri motori non lo mostrano nei risultati.
Lo fa `server.js` (e `build/serve.json`, se si avvia con `npx serve`).
Per tornare visibili: togliere la variabile e rifare il deploy.

## Google e motori di ricerca

- `server.js` manda le pagine pubbliche già scritte (compilate da `scripts/build-ssr.js` → `build-ssr/`), con i dati
  pubblici del backend tenuti per un minuto. Se il backend non risponde, la pagina si completa nel browser come prima.
- Titoli, descrizioni, scheda dati (JSON-LD) e pagine pubbliche: `src/lib/seo.js`. Una pagina pubblica nuova va aggiunta
  lì, in `src/App.js` e in `src/entry-server.jsx`; sitemap e robots.txt si aggiornano da soli.
- Le pagine personali (pannello, saldo, recensione, pagamento) rispondono sempre `noindex`; gli indirizzi inesistenti 404.
- Dal pannello, **Google e SEO**: titolo, descrizione, domande frequenti, descrizioni delle foto, codice di Search Console.

## Deploy su Railway

Deploy automatico da `main`. Build `npm run build`, avvio `node server.js` (in `railway.json`), controllo di salute su `/` (il backend su `/api/health`): se la nuova versione non risponde,
Railway lascia online quella precedente.

## Privacy

Il sito non carica risorse da servizi esterni all'avvio: font e immagine di copertina sono ospitati dal sito,
non ci sono strumenti di analisi o tracciamento. La mappa OpenStreetMap nella home si carica subito (OpenStreetMap riceve l'indirizzo IP del visitatore, come scritto in Privacy e Cookie).
Prima di aggiungere script o servizi di terze parti, aggiornare Informativa privacy e Cookie policy
(`src/pages/legal/`) e valutare la necessità di un banner di consenso.

## Logo, anteprima dei link e app sul telefono

- Logo e immagine di anteprima si cambiano da **Media & Galleria → Logo e anteprima**: il backend genera
  favicon, icone dell'app, logo per sito ed email (`/api/brand/...`).
- `public/manifest.webmanifest` (app "Light Blue", solo pannello `/admin`) è generato da
  `scripts/gen-manifest.js` prima di `npm start` / `npm run build`, usando `REACT_APP_BACKEND_URL`.
- I tag Open Graph in `public/index.html` danno titolo, descrizione e immagine alle anteprime di WhatsApp,
  Facebook e Telegram.

## Notifiche sul telefono

- `public/sw.js` (service worker, ambito `/admin`): riceve le notifiche push, aggiorna il numero sull'icona e,
  al tocco, apre la pagina indicata dalla notifica (o naviga l'app se è già aperta). Non salva dati in cache.
- L'attivazione avviene da **Impostazioni → Notifiche sul telefono** (su iPhone solo dall'app installata).

## Backup dei dati

- **Impostazioni → Backup dei dati**: scarica subito un backup completo (`.json.gz`) o invialo per email.
- Il backup parte anche in automatico verso l'«Email generale» delle Impostazioni (`ADMIN_NOTIFY_EMAIL` del backend è solo la riserva), alle 3 di notte,
  ogni settimana (predefinito) o ogni giorno.
- Ripristino (repository del backend): `python scripts/restore_backup.py <file> --mongo-url ... --db ...`.
  Non sovrascrive mai dati esistenti senza `--replace` e conferma esplicita; non richiede le variabili del server.

## Cancellazioni e rimborsi

Le prenotazioni pagate online si cancellano solo con **Cancella e rimborsa** (scheda della prenotazione): mostra quanto
ha pagato l'ospite e il rimborso previsto dalle condizioni, il rimborso parte con Stripe e l'ospite riceve un'email con
l'importo esatto. "Elimina" resta per le prenotazioni non pagate o pagate fuori dal sito.

## Email e WhatsApp

Logica completa in `docs/GUIDA_EMAIL_WHATSAPP.md` del backend; testi di partenza in `docs/TESTI_MESSAGGI.md`.

- **Messaggi automatici** (menu): testi di ogni messaggio su email e WhatsApp, modificabili, con anteprima,
  «Invia una prova a me» e «Testo originale»; orari degli invii automatici; firma, indirizzo per le risposte,
  apertura di WhatsApp; **Registro email** con tutte le email (anche quelle non partite, con il motivo).
- **WhatsApp** (menu, con il numero dei messaggi da inviare): coda dei messaggi già scritti. «Apri WhatsApp»
  apre l'app con il testo pronto, si invia dal proprio numero e poi si tocca «Segna inviato» (annullabile).
  «Invia in sequenza» passa da un messaggio al successivo. Dopo «Accetta», una prenotazione manuale o una
  cancellazione, il pannello porta da solo alla coda con il messaggio evidenziato.
- **Impostazioni → Informazioni per gli ospiti**: orari, come arrivare, come entrare, parcheggio, Wi-Fi,
  check-out, saldo, link per le recensioni. I campi vuoti non compaiono nei messaggi.
- **Link corti** `/l/<codice>`: la pagina `src/pages/ShortLink.jsx` porta alla destinazione (pagamento, mappa…).
- Nella scheda di una prenotazione: stato di ogni email (inviata, consegnata, tornata indietro…) e «Rimanda».

## Tornare a una versione precedente

Le versioni importanti hanno un'«ancora» (tag git), per esempio `versione-prima-restyling-sito-2026-12-07`
(sito prima del restyling del sito pubblico; il backend ha lo stesso tag).

- **Subito, dal pannello di Railway** (servizio `light-blue-frontend` → *Deployments*): sul deploy precedente scegliere
  *Rollback*. Torna online in un minuto, ma il prossimo caricamento su `main` lo sostituisce.
- **Definitivo, dal codice**: riportare i file del sito com'erano all'ancora, con un nuovo commit (la storia resta):
  `git checkout versione-prima-restyling-sito-2026-12-07 -- src public package.json package-lock.json tailwind.config.js`,
  poi commit e push su `main` (Railway rifà il deploy da solo).
