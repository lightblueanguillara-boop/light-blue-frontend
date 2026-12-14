import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
    Wifi, Car, Waves, UtensilsCrossed, Ship,
    Trees, Snowflake, Footprints, ImageIcon,
    ArrowRight, MapPin, Phone, Mail, Send, Users, BedDouble, Bath,
} from "lucide-react";
import Header from "../components/site/Header";
import Footer from "../components/site/Footer";
import LastMinuteBanner from "../components/site/LastMinuteBanner";
import Reviews from "../components/site/Reviews";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Checkbox } from "../components/ui/checkbox";
import Faq from "../components/site/Faq";
import api from "../lib/api";
import { preloaded } from "../lib/preload";
import { photoAlt, photoSrcSet, photoUrl } from "../lib/photos";

// Import della libreria Lightbox e relativi stili
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";

// Foto: "Anguillara Sabazia dal lago" di Albarubescens, CC BY-SA 4.0 (credito nel footer)
const HERO = "/img/hero-anguillara";
const MAP_EMBED = "https://www.openstreetmap.org/export/embed.html?bbox=12.26714998483658%2C42.0921838870187%2C12.2703418135643%2C42.093511456304455&layer=mapnik&marker=42.092846679955606%2C12.26874589920044";
const MAP_LINK = "https://www.openstreetmap.org/?mlat=42.092847&mlon=12.268746#map=18/42.092847/12.268746";

const services = [
    { icon: Wifi, title: "Wi-Fi", desc: "Connessione veloce in tutto l'appartamento." },
    { icon: Snowflake, title: "Aria condizionata", desc: "Ambienti climatizzati per il massimo comfort." },
    { icon: Footprints, title: "Tutto a piedi", desc: "Centro storico, lungolago e spiagge a pochi passi. Senza auto." },
    { icon: UtensilsCrossed, title: "Enogastronomia", desc: "Ristorante in convenzione con possibilità di servizio in casa" },
    { icon: Ship, title: "Escursioni in Barca", desc: "Convenzione con barche elettriche per visite turistiche" },
    { icon: Trees, title: "Passeggiate a Cavallo", desc: "Maneggi nelle vicinanze che organizzano passeggiate a cavallo." },
    { icon: Waves, title: "Vista lago", desc: "Camera matrimoniale con vista diretta sul Lago di Bracciano." },
    { icon: Car, title: "Accesso discreto", desc: "Check-in riservato nel cuore del centro storico." },
];

// numeri della casa (sezione «La Casa»)
const FACTS = [
    { n: 4, label: "Ospiti", icon: Users },
    { n: 1, label: "Camera", icon: BedDouble },
    { n: 1, label: "Bagno", icon: Bath },
];

export default function Home() {
    const [info, setInfo] = useState(() => preloaded("info"));
    const [images, setImages] = useState(() => preloaded("gallery") || []);
    const EMPTY_FORM = { name: "", email: "", phone: "", message: "", consent_newsletter: false, website: "" };
    const [form, setForm] = useState(EMPTY_FORM);
    const [galleryLoaded, setGalleryLoaded] = useState(false);
    const [sending, setSending] = useState(false);
    const [showMap, setShowMap] = useState(false);   // OpenStreetMap riceve l'indirizzo IP: solo se il visitatore lo chiede
    
    // Stato per gestire l'apertura della galleria
    const [index, setIndex] = useState(-1);

    useEffect(() => {
        api.get("/villa/info").then((r) => setInfo(r.data)).catch(() => {});
        
        api.get("/gallery")
            .then((r) => {
                const data = Array.isArray(r) ? r : (r?.data || []);
                setImages(data);
            })
            .catch(() => {})
            .finally(() => setGalleryLoaded(true));
    }, []);

    const submit = async (e) => {
        e.preventDefault();
        setSending(true);
        try {
            await api.post("/contact", form);
            toast.success("Messaggio inviato. Ti risponderemo al più presto.");
            setForm(EMPTY_FORM);
        } catch {
            toast.error("Errore durante l'invio. Riprova.");
        } finally {
            setSending(false);
        }
    };

    return (
        <div className="site-page bg-lake-cream min-h-screen font-sans">
            <Header />

            {/* COPERTINA: foto a tutta larghezza */}
            <section>
                <div className="relative w-full overflow-hidden h-[88vh] min-h-[540px]">
                    <picture>
                        <source type="image/webp" media="(max-width: 480px) and (orientation: portrait)" srcSet={`${HERO}-tel.webp`} />
                        <source type="image/webp" media="(max-width: 1024px)" srcSet={`${HERO}-1280.webp`} />
                        <source type="image/webp" srcSet={`${HERO}-1920.webp`} />
                        <img src={`${HERO}.jpg`} alt="Anguillara Sabazia vista dal Lago di Bracciano" width="1920" height="1433" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover" />
                    </picture>
                    <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/5 to-black/65" />
                    <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-10 h-full flex flex-col justify-end text-white pb-12 sm:pb-20">
                        <h1 className="font-display font-light text-5xl sm:text-6xl lg:text-7xl tracking-tight max-w-3xl text-white drop-shadow-md text-balance">
                            <span className="block font-sans font-semibold text-base sm:text-lg tracking-normal mb-4">Casa vacanze ad Anguillara Sabazia</span>
                            Una perla sul Lago di Bracciano.
                        </h1>
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Link to="/book" data-testid="hero-book-btn"
                                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full font-semibold bg-lake-blue text-white hover:bg-lake-blue-dark transition-colors shadow-[0_12px_28px_-12px_rgb(var(--lake-blue))]">
                                Verifica disponibilità <ArrowRight size={17} />
                            </Link>
                            <a href="#about" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full font-medium bg-white/15 backdrop-blur-md border border-white/30 hover:bg-white/25 transition-colors">
                                Scopri la casa
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            <LastMinuteBanner />

            {/* LA CASA */}
            <section id="about" className="scroll-mt-24 mx-auto max-w-7xl px-6 sm:px-10 py-20 sm:py-28 grid md:grid-cols-12 gap-10 items-center">
                <div className="md:col-span-5">
                    <p className="overline text-lake-blue">La Casa</p>
                    <h2 className="font-display font-light text-4xl lg:text-5xl tracking-tight text-lake-ink mt-4 text-balance">Light Blue, semplicità e vista lago.</h2>
                </div>
                <div className="md:col-span-6 md:col-start-7 text-lake-ink/80 leading-relaxed space-y-6">
                    <p className="text-[17px]">{info?.description || "Benvenuti nel cuore di Anguillara Sabazia."}</p>
                    <div className="grid grid-cols-3 gap-3 sm:gap-4">
                        {FACTS.map((f) => (
                            <div key={f.label} className="site-card bg-white border border-lake-border p-4 sm:p-5">
                                <span className="w-10 h-10 rounded-xl bg-lake-blue/10 text-lake-blue flex items-center justify-center"><f.icon size={19} strokeWidth={1.8} /></span>
                                <p className="font-display text-3xl text-lake-ink mt-3 leading-none">{f.n}</p>
                                <p className="text-xs text-lake-ink/60 mt-1">{f.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* GALLERIA */}
            <section id="gallery" className="scroll-mt-24 mx-auto max-w-7xl px-6 sm:px-10 py-12 sm:py-16">
                <div className="mb-10">
                    <p className="overline text-lake-blue">Galleria</p>
                    <h2 className="font-display text-4xl lg:text-5xl text-lake-ink mt-3 font-light text-balance">La casa e il lago in foto</h2>
                </div>

                {images.length === 0 ? (
                    <div className="py-20 text-center border border-dashed border-lake-border rounded-3xl bg-white/60">
                        <ImageIcon className="mx-auto text-lake-ink/20 mb-4" size={48} strokeWidth={1} />
                        <p className="text-lake-ink/50 font-light">{galleryLoaded ? "Le foto saranno disponibili a breve." : "Caricamento della galleria..."}</p>
                    </div>
                ) : (
                    <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
                        {images.map((img, idx) => (
                            <button type="button"
                                key={img.id || idx}
                                className="relative block w-full text-left break-inside-avoid overflow-hidden rounded-3xl group bg-white shadow-[0_18px_40px_-28px_rgba(42,51,60,0.5)] cursor-zoom-in"
                                onClick={() => setIndex(idx)}
                                aria-label={`Apri la foto: ${photoAlt(img)}`}
                            >
                                <img
                                    src={photoUrl(img.url, 960)}
                                    srcSet={photoSrcSet(img.url)}
                                    sizes="(min-width: 1280px) 400px, (min-width: 640px) 45vw, 90vw"
                                    alt={photoAlt(img)}
                                    loading="lazy"
                                    style={{ aspectRatio: "auto 3 / 2" }}   // spazio riservato finché la foto non arriva: così si scaricano solo quelle vicine
                                    className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                                />
                                {img.caption && (
                                    <span className="absolute inset-x-3 bottom-3 rounded-2xl bg-white/85 backdrop-blur px-4 py-2.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                                        {img.category && <span className="block text-[10px] uppercase tracking-widest text-lake-blue font-bold">{img.category}</span>}
                                        <span className="block text-xs text-lake-ink/80 mt-0.5">{img.caption}</span>
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                )}

                <Lightbox
                    index={index}
                    open={index >= 0}
                    close={() => setIndex(-1)}
                    slides={images.map((img) => ({ src: photoUrl(img.url, 1920), alt: photoAlt(img) }))}
                />
            </section>

            {/* SERVIZI */}
            <section id="services" className="scroll-mt-24 mx-auto max-w-7xl px-6 sm:px-10 py-20 sm:py-28">
                <p className="overline text-lake-blue">Servizi & Convenzioni</p>
                <h2 className="font-display text-4xl lg:text-5xl text-lake-ink mt-3 font-light max-w-4xl text-balance">Il territorio: posizione strategica per esplorare il lago e le sue bellezze</h2>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mt-10 sm:mt-14">
                    {services.map((s) => (
                        <div key={s.title} className="site-card bg-white border border-lake-border p-4 sm:p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-26px_rgba(42,51,60,0.45)]">
                            <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-lake-blue/15 to-lake-blue/5 text-lake-blue flex items-center justify-center">
                                <s.icon className="w-6 h-6" strokeWidth={1.6} />
                            </span>
                            <p className="font-display text-base sm:text-lg text-lake-ink mt-4 sm:mt-5 leading-snug">{s.title}</p>
                            <p className="text-xs sm:text-sm text-lake-ink/65 mt-1.5 sm:mt-2 leading-relaxed">{s.desc}</p>
                        </div>
                    ))}
                </div>
                <p className="mt-10 flex flex-wrap gap-x-8 gap-y-3 font-medium text-lake-blue-dark">
                    <Link to="/cosa-vedere" className="underline underline-offset-4">Cosa vedere ad Anguillara e sul lago</Link>
                    <Link to="/come-arrivare" className="underline underline-offset-4">Come arrivare da Roma</Link>
                </p>
            </section>

            {/* RECENSIONI (compare solo se ce n'è almeno una pubblicata) */}
            <Reviews />

            {/* DOVE SIAMO */}
            <section id="map" className="scroll-mt-24 mx-auto max-w-7xl px-6 sm:px-10 py-16 sm:py-20">
                <div className="site-card bg-white border border-lake-border p-5 sm:p-8 grid md:grid-cols-2 gap-8 md:gap-12 items-center">
                    <div className="md:pl-4">
                        <p className="overline text-lake-blue">Dove siamo</p>
                        <h2 className="font-display text-3xl sm:text-4xl text-lake-ink mt-3 font-light text-balance">Anguillara Sabazia, Lago di Bracciano.</h2>
                        <ul className="mt-7 space-y-3">
                            {[[MapPin, "Indirizzo", info?.address], [Phone, "Telefono", info?.phone], [Mail, "Email", info?.email]].filter(([, , v]) => v).map(([Icon, label, value]) => (
                                <li key={label} className="flex items-center gap-3">
                                    <span className="w-10 h-10 shrink-0 rounded-xl bg-lake-blue/10 text-lake-blue flex items-center justify-center"><Icon size={18} strokeWidth={1.8} /></span>
                                    <span className="min-w-0">
                                        <span className="block text-[11px] uppercase tracking-wider text-lake-ink/50 font-semibold">{label}</span>
                                        <span className="block text-sm text-lake-ink break-words">{value}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <div>
                        <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-lake-cream">
                            {showMap ? (
                                <iframe
                                    title="Mappa"
                                    src={MAP_EMBED}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full grayscale-[60%] hover:grayscale-0 transition-all duration-700"
                                />
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 text-center bg-lake-blue/10">
                                    <MapPin size={34} strokeWidth={1.5} className="text-lake-blue" />
                                    <p className="text-sm text-lake-ink/80">{info?.address}</p>
                                    <button type="button" onClick={() => setShowMap(true)} data-testid="show-map"
                                            className="px-6 py-3 rounded-full bg-lake-blue text-white font-semibold hover:bg-lake-blue-dark transition-colors">Mostra la mappa</button>
                                </div>
                            )}
                        </div>
                        <p className="mt-3 text-xs text-lake-ink/60 leading-relaxed" data-testid="map-privacy-note">
                            Mappa fornita da OpenStreetMap: se la apri, il tuo browser si collega ai server di
                            OpenStreetMap Foundation, che ricevono il tuo indirizzo IP.{" "}
                            <Link to="/privacy" className="underline">Informativa privacy</Link>
                            {" · "}
                            <a href={MAP_LINK} target="_blank" rel="noopener noreferrer" className="underline">Apri la mappa</a>
                        </p>
                    </div>
                </div>
            </section>

            <Faq items={info?.seo?.faq} />

            {/* CONTATTI */}
            <section id="contact" className="scroll-mt-24 mx-auto max-w-4xl px-6 sm:px-10 py-16 sm:py-24">
                <div className="text-center mb-10">
                    <p className="overline text-lake-blue">Contatti</p>
                    <h2 className="font-display text-4xl lg:text-5xl text-lake-ink mt-3 font-light">Scrivici.</h2>
                    <div className="mt-5 flex flex-wrap justify-center gap-2 text-sm">
                        {info?.phone && <span className="inline-flex items-center gap-2 rounded-full bg-white border border-lake-border px-4 py-2 text-lake-ink/80"><Phone size={14} className="text-lake-blue" />{info.phone}</span>}
                        {info?.email && <span className="inline-flex items-center gap-2 rounded-full bg-white border border-lake-border px-4 py-2 text-lake-ink/80"><Mail size={14} className="text-lake-blue" />{info.email}</span>}
                    </div>
                </div>
                <form onSubmit={submit} className="site-card grid md:grid-cols-2 gap-4 bg-white p-6 sm:p-9 border border-lake-border">
                    <Input placeholder="Nome e cognome" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-12" />
                    <Input placeholder="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-12" />
                    <Input placeholder="Telefono (opzionale)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="md:col-span-2 h-12" />
                    <Textarea placeholder="Il tuo messaggio" required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="md:col-span-2" />
                    {/* Campo trappola anti-spam: invisibile alle persone, i bot lo compilano */}
                    <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                    <label className="md:col-span-2 flex items-start gap-3 text-sm text-lake-ink/70">
                        <Checkbox checked={form.consent_newsletter} onCheckedChange={(v) => setForm({ ...form, consent_newsletter: !!v })} className="mt-0.5" />
                        <span>Desidero ricevere via email offerte e novità di Light Blue (facoltativo, revocabile in qualsiasi momento).</span>
                    </label>
                    <p className="md:col-span-2 text-xs text-lake-ink/60">
                        I dati inviati sono usati solo per rispondere alla tua richiesta, come descritto nell'<Link to="/privacy" className="underline">Informativa privacy</Link>.
                    </p>
                    <button type="submit" disabled={sending} className="md:col-span-2 w-full py-4 rounded-2xl bg-lake-blue text-white font-semibold hover:bg-lake-blue-dark transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60">
                        <Send size={16} /> {sending ? "Invio..." : "Invia messaggio"}
                    </button>
                </form>
            </section>

            <Footer />
        </div>
    );
}
