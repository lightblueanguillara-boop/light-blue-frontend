import { ChevronDown } from "lucide-react";

/** Domande frequenti (si scrivono nel pannello, pagina «Google e SEO»). Senza domande la sezione non compare. */
export default function Faq({ items }) {
    if (!items?.length) return null;
    return (
        <section id="faq" className="scroll-mt-24 mx-auto max-w-4xl px-6 sm:px-10 py-16 sm:py-20" data-testid="faq-section">
            <p className="overline text-lake-blue">Domande frequenti</p>
            <h2 className="font-display text-4xl lg:text-5xl text-lake-ink mt-3 font-light text-balance">Prima di prenotare</h2>
            <div className="site-card bg-white border border-lake-border mt-10 divide-y divide-lake-border">
                {items.map((f) => (
                    <details key={f.q} className="group px-5 sm:px-8">
                        <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                            <h3 className="font-display text-lg text-lake-ink font-normal">{f.q}</h3>
                            <ChevronDown size={18} className="shrink-0 text-lake-blue transition-transform group-open:rotate-180" />
                        </summary>
                        <p className="pb-6 text-[15px] text-lake-ink/75 leading-relaxed whitespace-pre-line">{f.a}</p>
                    </details>
                ))}
            </div>
        </section>
    );
}
