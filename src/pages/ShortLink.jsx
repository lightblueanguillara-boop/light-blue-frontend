import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API } from "../lib/api";

/** /l/<codice>: link corto dei messaggi → porta alla pagina vera (pagamento, mappa, recensione…). */
export default function ShortLink() {
    const { code } = useParams();
    const [missing, setMissing] = useState(false);
    useEffect(() => {
        const meta = document.createElement("meta");
        meta.name = "robots";
        meta.content = "noindex";
        document.head.appendChild(meta);
        fetch(`${API}/l/${encodeURIComponent(code)}`, { cache: "no-store", referrerPolicy: "no-referrer" })
            .then((r) => (r.ok ? r.json() : Promise.reject()))
            .then((d) => {
                if (/^https?:\/\//.test(d.destination)) window.location.replace(d.destination);
                else setMissing(true);
            })
            .catch(() => setMissing(true));
        return () => meta.remove();
    }, [code]);
    return (
        <div className="min-h-screen flex items-center justify-center bg-lake-cream px-4">
            <div className="text-center max-w-sm">
                {missing ? (
                    <>
                        <h1 className="font-display text-2xl text-lake-ink">Link non valido o scaduto</h1>
                        <p className="text-sm text-lake-ink/65 mt-2">Il link che hai aperto non funziona più. Se ti serve, scrivici e te ne mandiamo uno nuovo.</p>
                        <Link to="/" className="inline-block mt-6 px-6 py-3 rounded-full bg-lake-ink text-white text-sm font-semibold">Vai al sito</Link>
                    </>
                ) : (
                    <p className="text-sm text-lake-ink/60">Un attimo…</p>
                )}
            </div>
        </div>
    );
}
