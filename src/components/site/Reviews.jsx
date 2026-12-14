import { useEffect, useState } from "react";
import { Star, Quote, ShieldCheck } from "lucide-react";
import api from "../../lib/api";
import { preloaded } from "../../lib/preload";

/** Stelle da 0 a 5, anche a metà o in parte (per la media, es. 4,5). */
export function Stars({ value, size = 16, className = "" }) {
    const label = String(value).replace(".", ",");
    return (
        <span className={`inline-flex gap-0.5 ${className}`} role="img" aria-label={`${label} stelle su 5`}>
            {[1, 2, 3, 4, 5].map((i) => {
                const fill = Math.max(0, Math.min(1, value - (i - 1)));
                return (
                    <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
                        <Star size={size} strokeWidth={1.5} className="absolute inset-0 text-lake-ink/20" />
                        {fill > 0 && (
                            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                                <Star size={size} strokeWidth={1.5} className="fill-amber-400 text-amber-400" />
                            </span>
                        )}
                    </span>
                );
            })}
        </span>
    );
}

// iniziali del primo e dell'ultimo nome ("Francesca e Luca" → "FL", "Giulia R." → "GR")
const initials = (name) => {
    const words = (name || "?").split(/\s+/).filter((w) => w.length > 1 || /[A-Z]/.test(w));
    const list = words.length ? words : ["?"];
    return (list[0][0] + (list.length > 1 ? list[list.length - 1][0] : "")).toUpperCase();
};
const LONG = 260;

function ReviewCard({ r }) {
    const [open, setOpen] = useState(false);
    const long = r.text.length > LONG;
    const text = long && !open ? `${r.text.slice(0, LONG).trimEnd()}…` : r.text;
    return (
        <figure data-testid="review-card"
                className="relative snap-start shrink-0 w-[85%] sm:w-[60%] md:w-auto flex flex-col rounded-3xl bg-white p-7
                           border border-lake-border/60 shadow-[0_18px_40px_-24px_rgba(42,51,60,0.35)]
                           transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-22px_rgba(42,51,60,0.45)]">
            <Quote aria-hidden="true" className="absolute top-6 right-6 w-8 h-8 sm:w-10 sm:h-10 text-lake-blue/15 fill-lake-blue/10" strokeWidth={1} />
            <div className="flex items-center gap-3 pr-10 sm:pr-12">
                <span aria-hidden="true"
                      className="w-11 h-11 shrink-0 rounded-full bg-gradient-to-br from-lake-blue to-lake-sand text-white font-semibold
                                 flex items-center justify-center text-sm shadow-inner">
                    {initials(r.display_name)}
                </span>
                <figcaption className="min-w-0">
                    <p className="font-semibold text-lake-ink leading-snug break-words">{r.display_name}</p>
                    {r.stay && <p className="text-xs text-lake-ink/55">Soggiorno di {r.stay}</p>}
                </figcaption>
            </div>
            <Stars value={r.rating} className="mt-5" />
            <blockquote className="mt-3 text-[15px] text-lake-ink/80 leading-relaxed whitespace-pre-line flex-1">
                {text}
                {long && (
                    <button onClick={() => setOpen(!open)} className="ml-1 text-lake-blue font-medium hover:underline">
                        {open ? "Mostra meno" : "Leggi tutto"}
                    </button>
                )}
            </blockquote>
            {r.reply && (
                <div className="mt-5 rounded-2xl bg-lake-cream px-4 py-3 text-sm text-lake-ink/75">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-lake-blue">Risposta della casa</p>
                    <p className="whitespace-pre-line mt-1 leading-relaxed">{r.reply}</p>
                </div>
            )}
        </figure>
    );
}

/** Sezione della home con le recensioni pubblicate. Non compare finché non ce n'è almeno una. */
export default function Reviews() {
    const [data, setData] = useState(() => preloaded("reviews"));
    const [all, setAll] = useState(false);
    useEffect(() => { api.get("/reviews").then((r) => setData(r.data)).catch(() => {}); }, []);
    // arrivo da /#reviews: la sezione compare dopo il caricamento, quindi ci si porta lì appena è pronta
    useEffect(() => {
        if (data?.count && window.location.hash === "#reviews") {
            document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth" });
        }
    }, [data]);
    if (!data || !data.count) return null;
    const shown = all ? data.reviews : data.reviews.slice(0, 6);
    const avg = Number(data.average).toFixed(1).replace(".", ",");
    return (
        <section id="reviews" className="scroll-mt-24 py-24 bg-gradient-to-b from-transparent via-lake-sand/15 to-transparent" data-testid="reviews-section">
            <div className="mx-auto max-w-7xl px-6 sm:px-10">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8">
                    <div>
                        <p className="overline text-lake-blue">Recensioni</p>
                        <h2 className="font-display text-4xl lg:text-5xl text-lake-ink font-light mt-3">Dicono di noi</h2>
                    </div>
                    <div className="inline-flex items-center gap-5 self-start md:self-auto rounded-3xl bg-white px-6 py-4
                                    border border-lake-border/60 shadow-[0_18px_40px_-24px_rgba(42,51,60,0.35)]"
                         data-testid="reviews-average">
                        <span className="font-display text-5xl text-lake-ink leading-none">{avg}</span>
                        <span className="flex flex-col gap-1">
                            <Stars value={data.average} size={18} />
                            <span className="text-sm text-lake-ink/60">{data.count === 1 ? "1 recensione" : `${data.count} recensioni`}</span>
                        </span>
                    </div>
                </div>

                <div className="mt-12 -mx-6 px-6 sm:mx-0 sm:px-0 flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6
                                overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-6 sm:scroll-px-0 pb-6 md:pb-0
                                [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {shown.map((r) => <ReviewCard key={r.id} r={r} />)}
                </div>
                {data.count > 1 && <p className="md:hidden text-xs text-lake-ink/50 text-center">Scorri per leggerne altre →</p>}

                {data.reviews.length > 6 && !all && (
                    <div className="text-center mt-10">
                        <button onClick={() => setAll(true)} data-testid="reviews-more"
                                className="px-6 py-3 rounded-full border border-lake-ink/20 text-sm text-lake-ink hover:bg-white transition-colors">
                            Mostra tutte le recensioni
                        </button>
                    </div>
                )}
                <p className="mt-10 flex items-start gap-2 text-xs text-lake-ink/60 max-w-3xl leading-relaxed" data-testid="reviews-verified-note">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-lake-blue" strokeWidth={1.5} />
                    <span>
                        Recensioni verificate: possono scriverle solo gli ospiti che hanno soggiornato da noi, con il link personale
                        che ricevono dopo la partenza. Le leggiamo prima di pubblicarle e le pubblichiamo positive o negative,
                        salvo contenuti offensivi o non pertinenti.
                    </span>
                </p>
            </div>
        </section>
    );
}
