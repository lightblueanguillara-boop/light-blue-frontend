import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Star } from "lucide-react";
import Header from "../components/site/Header";
import Footer from "../components/site/Footer";
import { Textarea } from "../components/ui/textarea";
import { Input } from "../components/ui/input";
import { Checkbox } from "../components/ui/checkbox";
import { api } from "../lib/api";

const LABELS = ["", "Pessimo", "Scarso", "Nella media", "Molto buono", "Eccellente"];

/** Pagina «Lascia una recensione», aperta dal link personale che l'ospite riceve dopo il soggiorno. */
export default function ReviewForm() {
    const { token } = useParams();
    const [info, setInfo] = useState(null);
    const [state, setState] = useState("loading");
    const [rating, setRating] = useState(0);
    const [hover, setHover] = useState(0);
    const [text, setText] = useState("");
    const [name, setName] = useState("");
    const [consent, setConsent] = useState(false);
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);
    const [google, setGoogle] = useState("");

    useEffect(() => {
        api.get(`/reviews/form/${encodeURIComponent(token)}`)
            .then((r) => { setInfo(r.data); setName(r.data.suggested_name || ""); setGoogle(r.data.google_url || ""); setState(r.data.state); })
            .catch(() => setState("invalid"));
    }, [token]);

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (!rating) return setError("Scegli da 1 a 5 stelle.");
        if (text.trim().length < 10) return setError("Scrivi almeno qualche parola (minimo 10 caratteri).");
        if (name.trim().length < 2) return setError("Scrivi il nome da mostrare.");
        if (!consent) return setError("Per inviare serve il consenso alla pubblicazione.");
        setSending(true);
        try {
            const r = await api.post(`/reviews/${encodeURIComponent(token)}`, { rating, text, display_name: name, consent });
            setGoogle(r.data.google_url || google);
            setState("done");
        } catch (err) {
            if (err?.response?.status === 409) setState("gia_lasciata");
            else setError(err?.response?.data?.detail || "Invio non riuscito, riprova tra poco.");
        } finally {
            setSending(false);
        }
    };

    const shown = hover || rating;
    return (
        <div className="site-page bg-lake-cream min-h-screen flex flex-col">
            <Header />
            <section className="flex-1 px-4 sm:px-6 py-16 sm:py-24">
                <div className="max-w-xl mx-auto site-card bg-white border border-lake-border p-6 sm:p-10 ">
                    {state === "loading" && <p className="text-lake-ink/70 text-center">Attendere...</p>}

                    {state === "invalid" && (
                        <Message title="Link non valido">
                            Il link non è corretto. Controlla di averlo copiato per intero, oppure scrivici e te ne mandiamo uno nuovo.
                        </Message>
                    )}
                    {state === "non_disponibile" && (
                        <Message title="Recensione non disponibile">Per questo soggiorno non è possibile lasciare una recensione sul sito.</Message>
                    )}
                    {state === "troppo_presto" && (
                        <Message title="Ci vediamo presto!">Potrai lasciare la recensione dal giorno della partenza: ti manderemo noi il link.</Message>
                    )}
                    {state === "gia_lasciata" && (
                        <Message title="Grazie!" testid="review-already">Hai già lasciato la recensione per questo soggiorno.</Message>
                    )}
                    {state === "done" && (
                        <div className="text-center space-y-5" data-testid="review-done">
                            <h1 className="font-display text-3xl text-lake-ink">Grazie{info?.first_name ? `, ${info.first_name}` : ""}!</h1>
                            <p className="text-lake-ink/70">La tua recensione è arrivata. La pubblicheremo sul sito dopo averla letta.</p>
                            {google && (
                                <div className="border-t border-lake-border pt-5 space-y-3">
                                    <p className="text-lake-ink/70 text-sm">Ti va di lasciarla anche su Google? Ci aiuta a farci trovare.</p>
                                    <a href={google} target="_blank" rel="noopener noreferrer" data-testid="review-google"
                                       className="inline-block px-6 py-3 rounded-full border border-lake-ink text-lake-ink text-sm font-semibold">
                                        Lasciala anche su Google
                                    </a>
                                </div>
                            )}
                            <Link to="/" className="block text-sm text-lake-blue underline">Torna al sito</Link>
                        </div>
                    )}

                    {state === "aperto" && (
                        <form onSubmit={submit} className="space-y-6" data-testid="review-form">
                            <div>
                                <h1 className="font-display text-3xl text-lake-ink">Com'è andato il soggiorno{info?.first_name ? `, ${info.first_name}` : ""}?</h1>
                                {info?.stay && <p className="text-sm text-lake-ink/60 mt-2">Soggiorno di {info.stay}</p>}
                            </div>

                            <fieldset>
                                <legend className="text-sm font-semibold text-lake-ink">Il tuo voto</legend>
                                <div className="flex items-center gap-1 mt-2" onMouseLeave={() => setHover(0)}>
                                    {[1, 2, 3, 4, 5].map((i) => (
                                        <button key={i} type="button" onClick={() => setRating(i)} onMouseEnter={() => setHover(i)}
                                                aria-label={`${i} ${i === 1 ? "stella" : "stelle"}`} aria-pressed={rating === i}
                                                data-testid={`review-star-${i}`} className="p-1">
                                            <Star size={32} strokeWidth={1.5}
                                                  className={i <= shown ? "fill-amber-400 text-amber-400" : "text-lake-ink/30"} />
                                        </button>
                                    ))}
                                    <span className="ml-2 text-sm text-lake-ink/70 min-w-[90px]">{LABELS[shown]}</span>
                                </div>
                            </fieldset>

                            <div>
                                <label htmlFor="rv-text" className="text-sm font-semibold text-lake-ink">La tua recensione</label>
                                <Textarea id="rv-text" rows={6} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)}
                                          placeholder="Cosa ti è piaciuto della casa e della zona? C'è qualcosa che possiamo migliorare?"
                                          className="mt-2" data-testid="review-text" />
                                <p className="text-xs text-lake-ink/50 mt-1 text-right">{text.length}/2000</p>
                            </div>

                            <div>
                                <label htmlFor="rv-name" className="text-sm font-semibold text-lake-ink">Nome da mostrare</label>
                                <Input id="rv-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)}
                                       className="mt-2" data-testid="review-name" />
                                <p className="text-xs text-lake-ink/55 mt-1">Ti consigliamo nome e iniziale del cognome, per esempio "Giulia R.".</p>
                            </div>

                            <label className="flex items-start gap-3 text-sm text-lake-ink/75">
                                <Checkbox checked={consent} onCheckedChange={(v) => setConsent(!!v)} className="mt-0.5" data-testid="review-consent" />
                                <span>
                                    Acconsento alla pubblicazione della recensione sul sito con il nome che ho scritto.
                                    Puoi chiederci di cancellarla quando vuoi (vedi <Link to="/privacy" className="underline">Informativa privacy</Link>).
                                </span>
                            </label>

                            {error && <p className="text-sm text-red-700" role="alert" data-testid="review-error">{error}</p>}

                            <button type="submit" disabled={sending} data-testid="review-submit"
                                    className="w-full px-6 py-3 rounded-full bg-lake-blue text-white text-sm font-semibold disabled:opacity-60">
                                {sending ? "Invio..." : "Invia la recensione"}
                            </button>
                            <p className="text-xs text-lake-ink/55 leading-relaxed">
                                Le recensioni vengono lette prima della pubblicazione. Pubblichiamo sia quelle positive sia quelle negative,
                                salvo contenuti offensivi o non pertinenti.
                            </p>
                        </form>
                    )}
                </div>
            </section>
            <Footer />
        </div>
    );
}

function Message({ title, children, testid }) {
    return (
        <div className="text-center space-y-5" data-testid={testid}>
            <h1 className="font-display text-3xl text-lake-ink">{title}</h1>
            <p className="text-lake-ink/70">{children}</p>
            <Link to="/" className="inline-block text-sm text-lake-blue underline">Torna al sito</Link>
        </div>
    );
}
