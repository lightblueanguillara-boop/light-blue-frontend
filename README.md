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
npx serve -s build
```

`REACT_APP_BACKEND_URL` viene inserita nel codice al momento della build: se cambia, serve una nuova build.

## Privacy

Il sito non carica risorse da servizi esterni all'avvio: font e immagine di copertina sono ospitati dal sito,
non ci sono strumenti di analisi o tracciamento. Unica eccezione: la mappa OpenStreetMap nella home (dichiarata nell'Informativa privacy e con avviso sotto la mappa).
Prima di aggiungere script o servizi di terze parti, aggiornare Informativa privacy e Cookie policy
(`src/pages/legal/`) e valutare la necessità di un banner di consenso.

## Logo, anteprima dei link e app sul telefono

- Logo e immagine di anteprima si cambiano da **Impostazioni → Logo e anteprima**: il backend genera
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
- Il backup parte anche in automatico verso l'email del proprietario (`ADMIN_NOTIFY_EMAIL` del backend), alle 3 di notte,
  ogni settimana (predefinito) o ogni giorno.
- Ripristino (repository del backend): `python scripts/restore_backup.py <file> --mongo-url ... --db ...`.
  Non sovrascrive mai dati esistenti senza `--replace` e conferma esplicita; non richiede le variabili del server.

## Cancellazioni e rimborsi

Le prenotazioni pagate online si cancellano solo con **Cancella e rimborsa** (scheda della prenotazione): mostra quanto
ha pagato l'ospite e il rimborso previsto dalle condizioni, il rimborso parte con Stripe e l'ospite riceve un'email con
l'importo esatto. "Elimina" resta per le prenotazioni non pagate o pagate fuori dal sito.
