import { lazy, useState } from "react";

/** Dopo un aggiornamento del sito i vecchi file non esistono più: se il caricamento di una pagina fallisce
 *  si ricarica tutto (al massimo una volta al minuto), così arriva la versione nuova. */
function reloadOnce(err) {
    try {
        const last = Number(sessionStorage.getItem("lb-reload") || 0);
        if (Date.now() - last < 60000) throw err;
        sessionStorage.setItem("lb-reload", String(Date.now()));
    } catch { throw err; }
    window.location.reload();
    return new Promise(() => {});
}

/** Pagina scaricata solo quando serve. `preload()` la scarica prima di mostrarla. */
export function lazyPage(load) {
    let loaded = null;
    const get = () => load().then((m) => { loaded = m.default; return m; }, reloadOnce);
    const Lazy = lazy(get);
    function Page(props) {
        // scelta una volta sola: cambiare componente a pagina aperta farebbe perdere quello che si sta scrivendo
        const [C] = useState(() => loaded || Lazy);
        return <C {...props} />;
    }
    Page.preload = get;
    return Page;
}
