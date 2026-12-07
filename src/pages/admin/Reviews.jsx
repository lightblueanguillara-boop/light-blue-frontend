import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, EyeOff, Trash2, Undo2, Search, CalendarDays } from "lucide-react";
import { api } from "../../lib/api";
import { fmtItDate, fmtItDateTime } from "../../lib/date";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Stars } from "../../components/site/Reviews";
import AskReview from "../../components/admin/AskReview";

const TABS = [
    ["da_approvare", "Da approvare"],
    ["pubblicata", "Pubblicate"],
    ["nascosta", "Nascoste"],
    ["chiedi", "Chiedi recensione"],
];
const plain = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function ReviewCard({ r, onChanged, onDeleted }) {
    const [reply, setReply] = useState(r.reply || "");
    const [busy, setBusy] = useState(false);
    useEffect(() => setReply(r.reply || ""), [r.reply]);

    const patch = async (body, okText) => {
        setBusy(true);
        try {
            const res = await api.patch(`/admin/reviews/${r.id}`, body);
            onChanged(res.data);
            if (okText) toast.success(okText);
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Operazione non riuscita");
        } finally { setBusy(false); }
    };
    const remove = async () => {
        if (!window.confirm("Eliminare definitivamente questa recensione?")) return;
        try {
            await api.delete(`/admin/reviews/${r.id}`);
            onDeleted(r.id);
            toast.success("Recensione eliminata");
        } catch { toast.error("Eliminazione non riuscita"); }
    };

    return (
        <div className="bg-white border border-lake-border rounded-sm p-4 sm:p-5 space-y-3" data-testid="admin-review" data-id={r.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <Stars value={r.rating} />
                    <p className="font-semibold text-lake-ink mt-1">
                        {r.display_name}
                        {r.guest_name && r.guest_name !== r.display_name && <span className="font-normal text-lake-ink/55 text-sm"> ({r.guest_name})</span>}
                    </p>
                </div>
                <div className="text-right text-xs text-lake-ink/60 space-y-0.5">
                    <p className="flex items-center gap-1 justify-end"><CalendarDays className="w-3 h-3" /> {fmtItDate(r.check_in)} → {fmtItDate(r.check_out)}</p>
                    <p>Arrivata il {fmtItDateTime(r.created_at)}</p>
                </div>
            </div>
            <p className="whitespace-pre-line text-sm text-lake-ink/85 bg-slate-50 rounded-sm p-3">{r.text}</p>
            <div>
                <label className="text-xs font-semibold text-lake-ink/70" htmlFor={`reply-${r.id}`}>Risposta (facoltativa, compare sotto la recensione)</label>
                <Textarea id={`reply-${r.id}`} rows={2} maxLength={2000} value={reply} onChange={(e) => setReply(e.target.value)}
                          placeholder="Es. Grazie mille, ti aspettiamo di nuovo sul lago!" className="mt-1" data-testid="admin-review-reply" />
                {reply.trim() !== (r.reply || "").trim() && (
                    <Button size="sm" variant="outline" className="mt-2" disabled={busy}
                            onClick={() => patch({ reply }, reply.trim() ? "Risposta salvata" : "Risposta tolta")} data-testid="admin-review-save-reply">
                        Salva la risposta
                    </Button>
                )}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
                {r.status !== "pubblicata" && (
                    <Button size="sm" disabled={busy} onClick={() => patch({ status: "pubblicata", ...(reply.trim() !== (r.reply || "").trim() ? { reply } : {}) }, "Recensione pubblicata sul sito")}
                            className="bg-lake-blue text-white" data-testid="admin-review-publish">
                        <Check className="w-4 h-4 mr-1.5" /> Pubblica
                    </Button>
                )}
                {r.status !== "nascosta" && (
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => patch({ status: "nascosta" }, "Recensione nascosta")} data-testid="admin-review-hide">
                        <EyeOff className="w-4 h-4 mr-1.5" /> {r.status === "pubblicata" ? "Togli dal sito" : "Non pubblicare"}
                    </Button>
                )}
                {r.status === "nascosta" && (
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => patch({ status: "da_approvare" })}>
                        <Undo2 className="w-4 h-4 mr-1.5" /> Rimetti da approvare
                    </Button>
                )}
                <Button size="sm" variant="ghost" onClick={remove} className="text-rose-600 sm:ml-auto" data-testid="admin-review-delete">
                    <Trash2 className="w-4 h-4 mr-1.5" /> Elimina
                </Button>
            </div>
        </div>
    );
}

function StaysList() {
    const [stays, setStays] = useState(null);
    const [q, setQ] = useState("");
    const load = () => api.get("/admin/reviews/stays").then((r) => setStays(r.data.stays)).catch(() => toast.error("Soggiorni non caricati"));
    useEffect(() => { load(); }, []);
    const filtered = useMemo(() => (stays || []).filter((s) => !q.trim() || plain(s.guest_name).includes(plain(q).trim())), [stays, q]);

    return (
        <div className="space-y-4">
            <p className="text-sm text-lake-ink/65 max-w-2xl">
                Soggiorni conclusi nell'ultimo anno, fatti dal sito o inseriti a mano. <strong>Email</strong> manda subito il messaggio
                «Grazie e recensione»; <strong>WhatsApp</strong> lo aggiunge alla lista WhatsApp, così lo invii tu quando vuoi.
                Gli ospiti di Airbnb e Booking non compaiono: il sito non ha i loro contatti.
            </p>
            <div className="relative max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-3 text-lake-ink/40" />
                <Input className="pl-9" placeholder="Cerca per nome" value={q} onChange={(e) => setQ(e.target.value)} data-testid="stays-search" />
            </div>
            {!stays ? <p className="text-lake-ink/50 italic">Caricamento…</p> : !filtered.length ? (
                <div className="bg-white border border-lake-border rounded-sm p-8 text-center text-lake-ink/60">Nessun soggiorno concluso.</div>
            ) : (
                <div className="space-y-2">
                    {filtered.map((s) => (
                        <div key={s.booking_id} className="bg-white border border-lake-border rounded-sm p-4 flex flex-col sm:flex-row sm:items-center gap-3" data-testid="stay-row">
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-lake-ink">{s.guest_name || "Ospite"}</p>
                                <p className="text-xs text-lake-ink/60">{fmtItDate(s.check_in)} → {fmtItDate(s.check_out)}{s.source === "manual" ? " · inserita a mano" : ""}</p>
                                <p className="text-xs mt-1">
                                    {s.reviewed ? <span className="text-emerald-700 font-semibold">Recensione lasciata</span>
                                        : s.requested_at ? <span className="text-lake-ink/60">Richiesta inviata il {fmtItDateTime(s.requested_at)}</span>
                                        : <span className="text-lake-ink/50">Recensione non ancora chiesta</span>}
                                </p>
                            </div>
                            {!s.reviewed && (
                                <AskReview compact bookingId={s.booking_id} hasEmail={s.has_email} hasPhone={s.has_phone} onDone={load} />
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function AdminReviews() {
    const [tab, setTab] = useState("da_approvare");
    const [data, setData] = useState(null);
    const load = () => api.get("/admin/reviews").then((r) => setData(r.data)).catch(() => toast.error("Recensioni non caricate"));
    useEffect(() => { load(); }, []);

    const changed = (u) => setData((d) => {
        const reviews = d.reviews.map((x) => (x.id === u.id ? u : x));
        const counts = { da_approvare: 0, pubblicata: 0, nascosta: 0 };
        reviews.forEach((x) => { counts[x.status] += 1; });
        return { reviews, counts };
    });
    const deleted = (id) => setData((d) => {
        const reviews = d.reviews.filter((x) => x.id !== id);
        const counts = { da_approvare: 0, pubblicata: 0, nascosta: 0 };
        reviews.forEach((x) => { counts[x.status] += 1; });
        return { reviews, counts };
    });
    const list = (data?.reviews || []).filter((r) => r.status === tab);

    return (
        <div className="p-4 sm:p-10 space-y-6" data-testid="admin-reviews-page">
            <div>
                <p className="overline">Ospiti</p>
                <h1 className="font-display text-3xl sm:text-4xl text-lake-ink font-light mt-1">Recensioni</h1>
                <p className="text-sm text-lake-ink/65 mt-2 max-w-2xl">
                    Le recensioni arrivano dagli ospiti con il link personale che ricevono il giorno dopo la partenza.
                    Compaiono sul sito solo dopo che le <strong>pubblichi</strong>. Per correttezza verso chi legge, pubblica anche
                    quelle negative: togli solo quelle offensive o che non parlano del soggiorno.
                </p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-sm border border-lake-border bg-white p-1 w-fit max-w-full">
                {TABS.map(([k, l]) => (
                    <button key={k} onClick={() => setTab(k)} data-testid={`reviews-tab-${k}`}
                            className={`px-3 sm:px-4 py-1.5 text-sm rounded-sm ${tab === k ? "bg-lake-blue text-white" : "text-lake-ink"}`}>
                        {l}{data && k !== "chiedi" ? ` (${data.counts[k] || 0})` : ""}
                    </button>
                ))}
            </div>
            {tab === "chiedi" ? <StaysList /> : !data ? <p className="text-lake-ink/50 italic">Caricamento…</p> : !list.length ? (
                <div className="bg-white border border-lake-border rounded-sm p-8 text-center text-lake-ink/60" data-testid="reviews-empty">
                    {tab === "da_approvare" ? "Nessuna recensione da approvare." : tab === "pubblicata" ? "Nessuna recensione pubblicata." : "Nessuna recensione nascosta."}
                </div>
            ) : (
                <div className="space-y-3">
                    {list.map((r) => <ReviewCard key={r.id} r={r} onChanged={changed} onDeleted={deleted} />)}
                </div>
            )}
        </div>
    );
}
