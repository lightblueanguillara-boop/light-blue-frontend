import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Header from "./Header";
import Footer from "./Footer";

export function Block({ title, children }) {
    return (
        <section className="mt-12">
            <h2 className="font-display text-2xl sm:text-3xl text-lake-ink font-light text-balance">{title}</h2>
            <div className="mt-4 space-y-4 text-[17px] text-lake-ink/80 leading-relaxed">{children}</div>
        </section>
    );
}

/** Pagine «Cosa vedere» e «Come arrivare». */
export default function GuideLayout({ overline, title, intro, other, children }) {
    useEffect(() => { window.scrollTo(0, 0); }, []);
    return (
        <div className="site-page bg-lake-cream min-h-screen flex flex-col font-sans">
            <Header />
            <main className="flex-1 mx-auto max-w-3xl w-full px-6 sm:px-10 py-14 sm:py-20">
                <p className="overline text-lake-blue">{overline}</p>
                <h1 className="font-display font-light text-4xl sm:text-5xl tracking-tight text-lake-ink mt-4 text-balance">{title}</h1>
                <p className="mt-6 text-lg text-lake-ink/80 leading-relaxed">{intro}</p>
                {children}
                <div className="site-card bg-white border border-lake-border p-6 sm:p-8 mt-14">
                    <h2 className="font-display text-2xl text-lake-ink font-light">Dormire ad Anguillara, vista lago</h2>
                    <p className="mt-3 text-lake-ink/75 leading-relaxed">
                        <Link to="/" className="underline underline-offset-4">Light Blue</Link> è una casa vacanze per 4 persone nel centro storico di Anguillara Sabazia,
                        con camera matrimoniale vista lago, a pochi passi dal lungolago e dalle spiagge.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
                        <Link to="/book" className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold bg-lake-blue text-white hover:bg-lake-blue-dark transition-colors">
                            Verifica disponibilità <ArrowRight size={16} />
                        </Link>
                        <Link to={other[0]} className="text-lake-blue-dark font-medium underline underline-offset-4">{other[1]}</Link>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
