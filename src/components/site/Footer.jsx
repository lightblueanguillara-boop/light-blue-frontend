import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { preloaded } from "../../lib/preload";

export default function Footer() {
    const [info, setInfo] = useState(() => preloaded("info"));
    useEffect(() => {
        api.get("/villa/info").then((r) => setInfo(r.data)).catch(() => {});
    }, []);
    return (
        <footer className="bg-lake-ink text-lake-cream mt-20 sm:mt-28 rounded-t-[2rem] sm:rounded-t-[2.5rem] relative overflow-hidden">
            <span aria-hidden="true" className="absolute -top-32 -right-24 w-80 h-80 rounded-full bg-lake-blue/20 blur-3xl" />
            <div className="relative mx-auto max-w-7xl px-6 sm:px-10 py-16 sm:py-20">
                <div className="grid md:grid-cols-3 gap-12 mb-16">
                    <div>
                        <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-lake-blue">Contatti</p>
                        <div className="mt-4 space-y-1 text-sm text-white/80">
                            <p data-testid="footer-address">{info?.address}</p>
                            <p data-testid="footer-phone">{info?.phone}</p>
                            <p data-testid="footer-email">{info?.email}</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-lake-blue">Naviga</p>
                        <ul className="mt-4 space-y-2 text-sm text-white/80">
                            <li><a href="/#about" className="hover:text-white transition-colors">La Casa</a></li>
                            <li><a href="/#gallery" className="hover:text-white transition-colors">Galleria</a></li>
                            <li><a href="/#services" className="hover:text-white transition-colors">Servizi</a></li>
                            <li><Link to="/cosa-vedere" className="hover:text-white transition-colors">Cosa vedere nei dintorni</Link></li>
                            <li><Link to="/come-arrivare" className="hover:text-white transition-colors">Come arrivare</Link></li>
                            <li><a href="/#contact" className="hover:text-white transition-colors">Contatti</a></li>
                            <li><a href="/book" className="hover:text-white transition-colors">Prenota</a></li>
                        </ul>
                    </div>
                    <div>
                        <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-lake-blue">Area riservata</p>
                        <a href="/admin/login" rel="nofollow" className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm text-white/85 hover:bg-white/10 transition-colors" data-testid="footer-admin-link">
                            Accesso proprietario
                        </a>
                    </div>
                </div>
                <div className="font-display text-4xl md:text-6xl tracking-tighter text-white/95 border-t border-white/10 pt-10">
                    {info?.name || "Light Blue"}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/50">
                    {info?.cir && <p data-testid="footer-cir">CIN · {info.cir}</p>}
                    {info?.cir_regional && <p data-testid="footer-cir-regional">CIR · {info.cir_regional}</p>}
                    {/* il server manda solo la partita IVA, mai il codice fiscale di una persona */}
                    {info?.legal_owner_name && <p>{info.legal_owner_name}{info?.legal_owner_tax_id ? ` · P. IVA ${info.legal_owner_tax_id}` : ""}</p>}
                    {info?.lake && <p>{info.lake}</p>}
                    <p>© {new Date().getFullYear()} · Tutti i diritti riservati</p>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/50">
                    <Link to="/privacy" className="underline underline-offset-4 hover:text-white">Informativa privacy</Link>
                    <Link to="/cookie" className="underline underline-offset-4 hover:text-white">Cookie policy</Link>
                    <Link to="/condizioni" className="underline underline-offset-4 hover:text-white">Condizioni di prenotazione</Link>
                </div>
                <p className="mt-6 text-[11px] text-white/35">
                    Foto di copertina: "Anguillara Sabazia dal lago" di Albarubescens,{" "}
                    <a href="https://commons.wikimedia.org/wiki/File:Anguillara_Sabazia_dal_lago_(1).jpg" target="_blank" rel="noopener noreferrer" className="underline">Wikimedia Commons</a>,{" "}
                    <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.it" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA 4.0</a>.
                </p>
            </div>
        </footer>
    );
}
