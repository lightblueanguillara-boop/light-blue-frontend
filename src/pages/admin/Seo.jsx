import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, CheckCircle2, Circle, Globe, HelpCircle, Image as ImageIcon, ListChecks, Plus, Trash2 } from "lucide-react";
import { api } from "../../lib/api";
import { AUTO_DESCRIPTION, AUTO_TITLE, SITE_URL } from "../../lib/seo";
import { photoUrl } from "../../lib/photos";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";

// domande che gli ospiti fanno spesso e a cui solo il proprietario può rispondere
const IDEAS = ["Dove si parcheggia?", "Sono ammessi gli animali?", "A che ora sono il check-in e il check-out?", "C'è la lavatrice?",
    "A che piano è la casa? Ci sono scale?", "La casa è adatta ai bambini?", "La colazione è compresa?"];

function Card({ icon: Icon, title, text, children, testid }) {
    return (
        <section className="admin-card bg-white border border-lake-border p-5 sm:p-7 space-y-5" data-testid={testid}>
            <div className="flex items-center gap-3">
                <span className="w-10 h-10 shrink-0 rounded-xl bg-lake-blue/10 text-lake-blue flex items-center justify-center"><Icon size={19} strokeWidth={1.8} /></span>
                <h2 className="font-display text-xl text-lake-ink font-normal">{title}</h2>
            </div>
            {text && <p className="text-sm text-lake-ink/65 leading-relaxed max-w-3xl">{text}</p>}
            {children}
        </section>
    );
}

const Count = ({ value, good, max }) => (
    <span className={`text-xs ${value > good ? "text-amber-700" : "text-lake-ink/50"}`}>
        {value} caratteri{value > good ? `: Google potrebbe tagliarlo (meglio entro ${good})` : ` su ${max}`}
    </span>
);

export default function AdminSeo() {
    const [s, setS] = useState(null);
    const [photos, setPhotos] = useState([]);
    const [savedAlt, setSavedAlt] = useState({});
    const [reviews, setReviews] = useState(null);
    const [visible, setVisible] = useState(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get("/admin/settings").then((r) => setS({ ...r.data, seo_faq: (r.data.seo_faq || []).map((f, i) => ({ ...f, id: `s${i}` })) })).catch(() => setFailed(true));
        api.get("/admin/gallery").then((r) => { setPhotos(r.data); setSavedAlt(Object.fromEntries(r.data.map((p) => [p.id, p.alt || ""]))); }).catch(() => {});
        api.get("/reviews").then((r) => setReviews(r.data.count)).catch(() => {});
        fetch("/", { method: "HEAD", cache: "no-store" }).then((r) => setVisible(!/noindex/.test(r.headers.get("x-robots-tag") || ""))).catch(() => {});
    }, []);

    if (failed) return <p className="p-10 text-sm text-lake-ink/60">Non riesco a caricare i dati. Ricarica la pagina.</p>;
    if (!s) return <p className="p-10 text-sm text-lake-ink/50">Un momento…</p>;

    const set = (patch) => setS((c) => ({ ...c, ...patch }));
    const faq = s.seo_faq;
    const setFaq = (i, patch) => set({ seo_faq: faq.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
    const move = (i, by) => { const l = [...faq]; [l[i], l[i + by]] = [l[i + by], l[i]]; set({ seo_faq: l }); };
    const addFaq = (q = "") => set({ seo_faq: [...faq, { q, a: "", id: `n${Date.now()}${faq.length}` }] });
    const ideas = IDEAS.filter((q) => !faq.some((f) => f.q.trim().toLowerCase() === q.toLowerCase()));
    const title = s.seo_title?.trim() || AUTO_TITLE;
    const description = s.seo_description?.trim() || AUTO_DESCRIPTION;
    const noAlt = photos.filter((p) => !(p.alt || "").trim()).length;

    const checks = [
        [visible, visible === false ? "Il sito è nascosto a Google: lo renderemo visibile alla consegna" : "Il sito è visibile a Google"],
        [!!s.seo_google_code, "Sito collegato a Google Search Console (codice qui sotto)"],
        [photos.length > 0 && !noAlt, noAlt ? `Foto senza descrizione: ${noAlt}` : "Tutte le foto hanno una descrizione"],
        [faq.length >= 6, "Almeno 6 domande frequenti"],
        [!!s.checkin_time && !!s.checkout_time, "Orari di check-in e check-out compilati in Impostazioni"],
        [reviews > 0, "Almeno una recensione pubblicata sul sito"],
    ];

    const save = async () => {
        const half = faq.find((f) => !!f.q.trim() !== !!f.a.trim());
        if (half) { toast.error(half.q.trim() ? `Manca la risposta a: ${half.q}` : "C'è una risposta senza domanda"); return; }
        setSaving(true);
        try {
            const r = await api.put("/admin/settings", {
                seo_title: s.seo_title || "", seo_description: s.seo_description || "", seo_google_code: s.seo_google_code || "",
                seo_faq: faq.filter((f) => f.q.trim()).map(({ q, a }) => ({ q, a })),
            });
            set({ seo_google_code: r.data.seo_google_code, seo_faq: faq.filter((f) => f.q.trim()) });
            for (const p of photos.filter((x) => (x.alt || "") !== savedAlt[x.id])) {
                await api.patch(`/admin/gallery/${p.id}`, { alt: (p.alt || "").trim() });
                setSavedAlt((c) => ({ ...c, [p.id]: p.alt || "" }));
            }
            toast.success("Salvato. Sul sito si vede entro un paio di minuti");
        } catch (e) {
            const d = e?.response?.data?.detail;
            toast.error(typeof d === "string" ? `Non salvato: ${d}` : "Errore nel salvataggio");
        } finally { setSaving(false); }
    };

    return (
        <div className="p-4 sm:p-10 space-y-6 max-w-5xl pb-28" data-testid="admin-seo-page">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <p className="overline">Farsi trovare</p>
                    <h1 className="font-display text-3xl sm:text-4xl text-lake-ink mt-2">Google e SEO</h1>
                    <p className="text-lake-ink/60 mt-2 max-w-2xl">I testi che aiutano Google e gli assistenti come ChatGPT a trovare e descrivere la casa. La parte tecnica è automatica.</p>
                </div>
                <Button onClick={save} disabled={saving} data-testid="seo-save">{saving ? "Salvo…" : "Salva"}</Button>
            </div>

            <Card icon={ListChecks} title="A che punto siamo" testid="seo-checks">
                <ul className="space-y-2.5">
                    {checks.map(([ok, label]) => (
                        <li key={label} className="flex items-start gap-2.5 text-sm text-lake-ink">
                            {ok ? <CheckCircle2 size={18} className="text-emerald-600 shrink-0" aria-label="Fatto" /> : <Circle size={18} className="text-lake-ink/30 shrink-0" aria-label="Da fare" />}
                            {label}
                        </li>
                    ))}
                </ul>
            </Card>

            <Card icon={Globe} title="Come appare su Google" testid="seo-texts"
                text="Se lasci vuoto, usiamo il testo automatico. Google a volte sceglie da solo un'altra frase della pagina.">
                <div className="rounded-2xl border border-lake-border p-4 sm:p-5 max-w-2xl" data-testid="seo-preview">
                    <p className="text-xs text-lake-ink/60">Light Blue Anguillara · {SITE_URL.replace("https://", "")}</p>
                    <p className="text-lg text-blue-800 mt-1 leading-snug">{title.length > 62 ? `${title.slice(0, 60).trimEnd()}…` : title}</p>
                    <p className="text-sm text-lake-ink/70 mt-1 leading-relaxed">{description.length > 160 ? `${description.slice(0, 157).trimEnd()}…` : description}</p>
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="seo-title">Titolo</Label>
                    <Input id="seo-title" maxLength={90} value={s.seo_title || ""} placeholder={AUTO_TITLE} onChange={(e) => set({ seo_title: e.target.value })} data-testid="seo-title" />
                    <Count value={title.length} good={60} max={90} />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="seo-description">Descrizione</Label>
                    <Textarea id="seo-description" rows={3} maxLength={300} value={s.seo_description || ""} placeholder={AUTO_DESCRIPTION} onChange={(e) => set({ seo_description: e.target.value })} data-testid="seo-description" />
                    <Count value={description.length} good={160} max={300} />
                </div>
            </Card>

            <Card icon={HelpCircle} title="Domande frequenti" testid="seo-faq"
                text="Compaiono nella home. Rispondi in modo breve e preciso: sono anche le frasi che gli assistenti AI possono riportare. Non scrivere codici della porta o password.">
                <div className="space-y-4">
                    {faq.map((f, i) => (
                        <div key={f.id} className="rounded-2xl border border-lake-border p-4 space-y-3" data-testid="seo-faq-item">
                            <div className="flex items-center gap-1">
                                <Input aria-label="Domanda" placeholder="Domanda" maxLength={160} value={f.q} onChange={(e) => setFaq(i, { q: e.target.value })} />
                                <Button variant="ghost" size="icon" aria-label="Sposta su" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></Button>
                                <Button variant="ghost" size="icon" aria-label="Sposta giù" disabled={i === faq.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></Button>
                                <Button variant="ghost" size="icon" aria-label="Elimina la domanda" onClick={() => set({ seo_faq: faq.filter((_, j) => j !== i) })}><Trash2 size={16} /></Button>
                            </div>
                            <Textarea aria-label="Risposta" placeholder="Risposta" rows={2} maxLength={900} value={f.a} onChange={(e) => setFaq(i, { a: e.target.value })} />
                        </div>
                    ))}
                </div>
                {faq.length < 20 && (
                    <div className="space-y-3">
                        <Button variant="outline" onClick={() => addFaq()} data-testid="seo-faq-add"><Plus size={16} className="mr-1.5" /> Aggiungi domanda</Button>
                        {ideas.length > 0 && (
                            <div>
                                <p className="text-sm text-lake-ink/65">Gli ospiti chiedono spesso anche:</p>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {ideas.map((q) => <button type="button" key={q} onClick={() => addFaq(q)} className="px-3.5 py-2 rounded-full border border-lake-border text-sm text-lake-ink hover:border-lake-blue">{q}</button>)}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </Card>

            <Card icon={ImageIcon} title="Descrizioni delle foto" testid="seo-photos"
                text="Di' in poche parole cosa si vede, per esempio «Cucina con tavolo e aria condizionata». Servono a Google Immagini e a chi usa un lettore per non vedenti.">
                <div className="grid sm:grid-cols-2 gap-4">
                    {photos.map((p, i) => (
                        <div key={p.id} className="flex items-center gap-3">
                            <img src={photoUrl(p.url, 200)} alt="" className="w-20 h-16 shrink-0 rounded-xl object-cover" loading="lazy" />
                            <Input aria-label={`Descrizione della foto ${i + 1}`} maxLength={200} value={p.alt || ""} placeholder="Cosa si vede?"
                                   onChange={(e) => setPhotos(photos.map((x) => (x.id === p.id ? { ...x, alt: e.target.value } : x)))} />
                        </div>
                    ))}
                </div>
            </Card>

            <Card icon={CheckCircle2} title="Google Search Console" testid="seo-console"
                text="È il servizio gratuito di Google che dice con quali ricerche ti trovano. Scegli la verifica con «Tag HTML», copia il codice che ti dà Google, incollalo qui e salva.">
                <Input aria-label="Codice di verifica" value={s.seo_google_code || ""} placeholder='<meta name="google-site-verification" … />' onChange={(e) => set({ seo_google_code: e.target.value })} data-testid="seo-google-code" />
                <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="inline-block text-sm text-lake-blue-dark underline underline-offset-4">Apri Google Search Console</a>
            </Card>
        </div>
    );
}
