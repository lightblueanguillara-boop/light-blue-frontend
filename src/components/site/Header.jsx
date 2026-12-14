import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Menu, X, ArrowRight } from "lucide-react";
import { api } from "../../lib/api";
import { preloaded } from "../../lib/preload";
import { logoUrl } from "../../lib/brand";

export default function Header() {
    const [info, setInfo] = useState(() => preloaded("info"));
    const [hasReviews, setHasReviews] = useState(() => (preloaded("reviews")?.count || 0) > 0);
    const [open, setOpen] = useState(false);
    const location = useLocation();
    useEffect(() => { api.get("/villa/info").then((r) => setInfo(r.data)).catch(() => {}); }, []);
    // la voce «Recensioni» compare solo quando c'è almeno una recensione pubblicata
    useEffect(() => { api.get("/reviews").then((r) => setHasReviews(r.data.count > 0)).catch(() => {}); }, []);
    useEffect(() => { setOpen(false); }, [location.pathname, location.hash]);
    const locality = info?.name?.includes('-') ? info.name.split('-')[1]?.trim() : 'Anguillara Sabazia';
    const links = [
        ["/#about", "La Casa", "nav-about"],
        ["/#gallery", "Galleria", "nav-gallery"],
        ["/#services", "Servizi", "nav-services"],
        ...(hasReviews ? [["/#reviews", "Recensioni", "nav-reviews"]] : []),
        ["/#map", "Dove siamo", "nav-map"],
        ["/#contact", "Contatti", "nav-contact"],
    ];
    return (
        <header className="glass-header sticky top-0 z-50" data-testid="public-header">
            <div className="mx-auto max-w-7xl px-4 sm:px-10 py-3.5 flex items-center justify-between gap-4">
                <Link to="/" className="flex items-center gap-3 min-w-0" data-testid="logo-link">
                    <div className="w-11 h-11 shrink-0 rounded-full overflow-hidden flex items-center justify-center ring-2 ring-white shadow-sm bg-white">
                        {info && <img src={logoUrl(info.logo_version, 192)} alt="Logo Light Blue" width="44" height="44" className="w-full h-full object-contain rounded-full" />}
                    </div>
                    <div className="leading-tight min-w-0">
                        <p className="font-display text-lg tracking-tight text-lake-ink">Light Blue</p>
                        <p className="text-[11px] text-lake-ink/55 truncate">{locality} · Lago di Bracciano</p>
                    </div>
                </Link>
                <nav className="hidden lg:flex items-center gap-1 text-sm text-lake-ink/75" aria-label="Sezioni del sito">
                    {links.map(([href, label, testid]) => (
                        <a key={href} href={href} data-testid={testid}
                           className="px-3.5 py-2 rounded-full hover:bg-lake-blue/10 hover:text-lake-blue-dark transition-colors">{label}</a>
                    ))}
                </nav>
                <div className="flex items-center gap-2">
                    <Link to="/book" data-testid="header-book-btn"
                          className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-lake-blue text-white text-sm font-semibold shadow-[0_8px_18px_-10px_rgb(var(--lake-blue))] hover:bg-lake-blue-dark transition-colors">
                        Prenota<span className="hidden sm:inline"> ora</span>
                    </Link>
                    <button onClick={() => setOpen(true)} aria-label="Apri il menu" data-testid="public-menu-btn"
                            className="lg:hidden w-10 h-10 rounded-full bg-white border border-lake-border flex items-center justify-center text-lake-ink">
                        <Menu size={19} />
                    </button>
                </div>
            </div>

            {/* menu del telefono */}
            {open && (
                <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
                    <div className="absolute inset-0 bg-lake-ink/40 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
                    <div className="absolute top-3 inset-x-3 bg-white rounded-3xl shadow-2xl p-3 animate-in fade-in slide-in-from-top-4 duration-200" data-testid="public-menu">
                        <div className="flex items-center justify-between px-3 pt-1 pb-2">
                            <span className="font-display text-xl text-lake-ink">Menu</span>
                            <button onClick={() => setOpen(false)} aria-label="Chiudi il menu" className="w-9 h-9 rounded-full bg-lake-cream flex items-center justify-center text-lake-ink/70"><X size={18} /></button>
                        </div>
                        {links.map(([href, label]) => (
                            <a key={href} href={href} onClick={() => setOpen(false)}
                               className="flex items-center justify-between px-4 py-3.5 rounded-2xl text-[15px] text-lake-ink hover:bg-lake-cream">
                                {label}<ArrowRight size={16} className="text-lake-ink/30" />
                            </a>
                        ))}
                        <Link to="/book" className="mt-2 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-lake-blue text-white font-semibold">
                            Verifica disponibilità <ArrowRight size={16} />
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
}
