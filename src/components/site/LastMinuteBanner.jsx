import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, ArrowRight, CalendarCheck } from "lucide-react";
import { api } from "../../lib/api";
import { preloaded } from "../../lib/preload";

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const giorno = (iso) => { const d = new Date(`${iso}T12:00:00`); return `${d.getDate()} ${MESI[d.getMonth()]}`; };
const breve = (iso) => { const d = new Date(`${iso}T12:00:00`); return `${d.getDate()} ${MESI[d.getMonth()].slice(0, 3)}`; };

/** Fascia «Last minute» della home. Con `data` mostra i dati passati (anteprima nel pannello) invece di caricarli. */
export default function LastMinuteBanner({ data: given, preview = false }) {
    const [loaded, setLoaded] = useState(() => preloaded("lastMinute"));
    useEffect(() => { if (!given) api.get("/villa/last-minute").then((r) => setLoaded(r.data)).catch(() => {}); }, [given]);
    const data = given || loaded;
    if (!data?.enabled) return null;
    const ranges = data.ranges || [];
    const Wrap = preview ? "div" : "section";
    return (
        <Wrap className={preview ? "" : "mx-auto max-w-7xl px-3 sm:px-10 mt-6 sm:mt-8"} data-testid="last-minute-banner">
            <div className="site-card relative overflow-hidden bg-gradient-to-br from-white to-lake-blue/10 border border-lake-blue/20 px-6 sm:px-8 py-7 sm:py-8 grid md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-lake-blue text-white px-3 py-1 text-xs font-bold"><Sparkles className="w-3.5 h-3.5" strokeWidth={2} /> Last minute −{data.discount_percent}%</span>
                    <h3 className="font-display text-2xl text-lake-ink mt-2">{data.title}</h3>
                    {data.subtitle && <p className="text-sm text-lake-ink/65 mt-1">{data.subtitle}</p>}
                    <p className="text-sm text-lake-ink/80 mt-3" data-testid="last-minute-validity">
                        Sconto del {data.discount_percent}% sulle notti fino al <strong>{giorno(data.nights_until)}</strong>
                        {data.valid_until && <>, prenotando entro il <strong>{giorno(data.valid_until)}</strong></>}.
                    </p>
                </div>
                <div className="md:col-span-5">
                    {ranges.length > 0 ? (
                        <>
                            <p className="text-xs font-semibold text-lake-ink/60 mb-2 flex items-center gap-1.5"><CalendarCheck size={14} /> Date libere (puoi prenotarne anche solo una parte)</p>
                            <div className="flex flex-wrap gap-2">
                                {ranges.map((r, i) => (
                                    <Link key={i} to={`/book?from=${r.check_in}&to=${r.check_out}`} data-testid={`last-minute-range-${i}`}
                                          onClick={preview ? (e) => e.preventDefault() : undefined}
                                          className="px-4 py-2.5 bg-white border border-lake-border rounded-full hover:border-lake-blue hover:-translate-y-0.5 transition-all text-sm shadow-sm">
                                        <span className="text-lake-ink font-medium">{breve(r.check_in)} → {breve(r.check_out)}</span>
                                        <span className="text-lake-ink/50 ml-2 text-xs">fino a {r.nights} notti</span>
                                    </Link>
                                ))}
                            </div>
                        </>
                    ) : <p className="text-sm text-lake-ink/60">Al momento non ci sono date libere nei prossimi giorni.</p>}
                </div>
                <div className="md:col-span-2 md:text-right">
                    <Link to="/book" data-testid="last-minute-cta" onClick={preview ? (e) => e.preventDefault() : undefined}
                          className="inline-flex items-center gap-2 px-5 py-3 bg-lake-blue text-white text-sm font-semibold rounded-full hover:bg-lake-blue-dark transition-colors">
                        Prenota <ArrowRight size={14} />
                    </Link>
                </div>
            </div>
        </Wrap>
    );
}
