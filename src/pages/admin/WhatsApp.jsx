import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { MessageCircle, MessageSquare, Check, X, Search, PlayCircle, Undo2, CalendarDays, Phone } from "lucide-react";
import { api } from "../../lib/api";
import { fmtItDate } from "../../lib/date";
import { emailStatus, openMessage, TONE_CLASS } from "../../lib/whatsapp";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import MessagingBanner from "../../components/admin/MessagingBanner";

const plain = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const isToday = (iso) => iso && new Date(iso).toDateString() === new Date().toDateString();
export const notifyCountChanged = () => window.dispatchEvent(new Event("wa-count-changed"));

function QueueItem({ item, active, highlighted, onChanged, onSent, done }) {
    const [text, setText] = useState(item.text);
    const [saving, setSaving] = useState(false);
    const ref = useRef(null);
    useEffect(() => setText(item.text), [item.text]);
    useEffect(() => { if (active) ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }, [active]);

    const save = async () => {
        if (text.trim() === item.text.trim() || !text.trim()) return item;
        setSaving(true);
        try {
            const r = await api.patch(`/admin/whatsapp/${item.id}`, { text });
            onChanged(r.data);
            return r.data;
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Testo non salvato");
            return item;
        } finally { setSaving(false); }
    };
    const open = async (kind) => {
        const current = await save();
        if (kind === "sms") openMessage(current.sms_link, { text: current.text });
        else openMessage(current.link, { webUrl: current.web_link });
    };
    const act = async (action) => {
        try {
            const r = await api.post(`/admin/whatsapp/${item.id}/${action}`);
            onChanged(r.data);
            notifyCountChanged();
            if (action === "sent") onSent(item);
            if (action !== "restore") {
                toast.success(action === "sent" ? "Segnato come inviato" : "Messaggio tolto", {
                    action: { label: "Annulla", onClick: () => act("restore") },
                });
            }
        } catch { toast.error("Operazione non riuscita"); }
    };
    const st = item.email ? emailStatus(item.email) : null;

    return (
        <div ref={ref} data-testid="wa-item" data-id={item.id}
            className={`bg-white border rounded-sm p-4 sm:p-5 space-y-3 transition-shadow ${active ? "border-green-600 ring-2 ring-green-600/30 shadow-md" : highlighted ? "border-green-400 ring-1 ring-green-400/40" : "border-lake-border"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="font-semibold text-lake-ink">{item.name || "Ospite"}</p>
                    <p className="text-xs text-lake-ink/60">{item.title}</p>
                </div>
                <div className="text-right text-xs text-lake-ink/60 space-y-0.5">
                    {item.booking && <p className="flex items-center gap-1 justify-end"><CalendarDays className="w-3 h-3" /> {fmtItDate(item.booking.check_in)} → {fmtItDate(item.booking.check_out)}</p>}
                    <p className="flex items-center gap-1 justify-end"><Phone className="w-3 h-3" /> +{item.phone}</p>
                </div>
            </div>
            {st && <p className={`text-xs border rounded-sm px-2 py-1 inline-block ${TONE_CLASS[st.tone]}`}>{st.text}</p>}
            {done ? (
                <div className="space-y-2">
                    <pre className="whitespace-pre-wrap text-sm text-lake-ink/80 bg-slate-50 rounded-sm p-3 font-sans">{item.text}</pre>
                    <div className="flex items-center justify-between text-xs text-lake-ink/60">
                        <span>{item.status === "inviato" ? "Inviato" : item.removed_reason === "superato" ? "Tolto: non più valido" : "Tolto"}</span>
                        <button onClick={() => act("restore")} className="flex items-center gap-1 font-semibold underline"><Undo2 className="w-3 h-3" /> Rimetti da inviare</button>
                    </div>
                </div>
            ) : (
                <>
                    <Textarea rows={Math.min(12, Math.max(5, text.split("\n").length + 1))} value={text} onChange={(e) => setText(e.target.value)} onBlur={save} data-testid="wa-item-text" />
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                        <Button onClick={() => open("wa")} disabled={saving} className="bg-green-600 hover:bg-green-700 text-white col-span-2 sm:col-span-1" data-testid="wa-item-open"><MessageCircle className="w-4 h-4 mr-2" /> Apri WhatsApp</Button>
                        <Button variant="outline" onClick={() => act("sent")} data-testid="wa-item-sent"><Check className="w-4 h-4 mr-1.5" /> Segna inviato</Button>
                        <Button variant="outline" onClick={() => open("sms")}><MessageSquare className="w-4 h-4 mr-1.5" /> SMS</Button>
                        <Button variant="ghost" onClick={() => act("remove")} className="text-rose-600 col-span-2 sm:col-span-1 sm:ml-auto" data-testid="wa-item-remove"><X className="w-4 h-4 mr-1.5" /> Togli</Button>
                    </div>
                </>
            )}
        </div>
    );
}

export default function AdminWhatsApp() {
    const [tab, setTab] = useState("pending");
    const [items, setItems] = useState(null);
    const [q, setQ] = useState("");
    const [type, setType] = useState("");
    const [sequence, setSequence] = useState(false);
    const [current, setCurrent] = useState(null);
    const [params] = useSearchParams();
    const highlight = useMemo(() => new Set((params.get("highlight") || "").split(",").filter(Boolean)), [params]);

    const load = (t = tab) => api.get("/admin/whatsapp/queue", { params: { status: t === "pending" ? "pending" : "done" } })
        .then((r) => setItems(r.data)).catch(() => toast.error("Coda non caricata"));
    useEffect(() => { setItems(null); load(tab); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

    const filtered = useMemo(() => {
        const needle = plain(q).trim();
        const digits = q.replace(/\D/g, "");
        return (items || []).filter((i) =>
            (tab === "pending" ? i.status === "da_inviare" : i.status !== "da_inviare")
            && (!type || i.key === type)
            && (!needle || plain(i.name).includes(needle) || (digits.length >= 3 && i.phone.includes(digits))));
    }, [items, q, type, tab]);
    const types = useMemo(() => [...new Map((items || []).map((i) => [i.key, i.title])).entries()], [items]);

    // arrivo da «Accetta» o da una notifica: evidenzia e centra il primo messaggio indicato
    useEffect(() => {
        if (!items || !highlight.size || current) return;
        const first = items.find((i) => highlight.has(i.id));
        if (first) setCurrent(first.id);
    }, [items, highlight]); // eslint-disable-line react-hooks/exhaustive-deps

    const changed = (updated) => setItems((list) => list.map((i) => (i.id === updated.id ? updated : i)));
    const pendingList = filtered.filter((i) => i.status === "da_inviare");
    const onSent = (item) => {
        if (!sequence) return;
        const idx = pendingList.findIndex((i) => i.id === item.id);
        const next = pendingList.slice(idx + 1).find((i) => i.status === "da_inviare") || pendingList.find((i) => i.id !== item.id && i.status === "da_inviare");
        if (next) setCurrent(next.id);
        else { setSequence(false); setCurrent(null); toast.success("Tutti i messaggi sono stati gestiti"); }
    };
    const startSequence = () => {
        if (!pendingList.length) return;
        setSequence(true);
        setCurrent(pendingList[0].id);
    };

    const groups = tab === "pending"
        ? [["Oggi", filtered.filter((i) => isToday(i.created_at))], ["Precedenti", filtered.filter((i) => !isToday(i.created_at))]]
        : [["Inviati e tolti (ultimi 50)", filtered]];

    return (
        <div className="p-4 sm:p-10 space-y-6" data-testid="admin-whatsapp-page">
            <div>
                <p className="overline">Messaggi agli ospiti</p>
                <h1 className="font-display text-3xl sm:text-4xl text-lake-ink font-light mt-1">WhatsApp</h1>
                <p className="text-sm text-lake-ink/65 mt-2 max-w-2xl">
                    Il sito prepara i messaggi già scritti. Tocca <strong>Apri WhatsApp</strong>, invia dal tuo numero e poi segna
                    <strong> Inviato</strong>. Puoi modificare il testo prima di aprirlo.
                </p>
            </div>
            <MessagingBanner />
            <div className="flex flex-wrap gap-2 items-center">
                <div className="inline-flex rounded-sm border border-lake-border bg-white p-1">
                    {[["pending", "Da inviare"], ["done", "Inviati / tolti"]].map(([k, l]) => (
                        <button key={k} onClick={() => { setTab(k); setSequence(false); setCurrent(null); }} data-testid={`wa-tab-${k}`}
                            className={`px-4 py-1.5 text-sm rounded-sm ${tab === k ? "bg-lake-blue text-white" : "text-lake-ink"}`}>{l}</button>
                    ))}
                </div>
                {tab === "pending" && pendingList.length > 1 && (
                    <Button variant="outline" onClick={sequence ? () => { setSequence(false); setCurrent(null); } : startSequence} data-testid="wa-sequence">
                        <PlayCircle className="w-4 h-4 mr-2" /> {sequence ? "Ferma la sequenza" : "Invia in sequenza"}
                    </Button>
                )}
            </div>
            <div className="grid sm:grid-cols-[1fr_240px] gap-2">
                <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-3 text-lake-ink/40" />
                    <Input className="pl-9" placeholder="Cerca per nome o telefono" value={q} onChange={(e) => setQ(e.target.value)} data-testid="wa-search" />
                </div>
                <select value={type} onChange={(e) => setType(e.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm" data-testid="wa-filter">
                    <option value="">Tutti i messaggi</option>
                    {types.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                </select>
            </div>
            {!items ? <p className="text-lake-ink/50 italic">Caricamento…</p> : !filtered.length ? (
                <div className="bg-white border border-lake-border rounded-sm p-8 text-center text-lake-ink/60" data-testid="wa-empty">
                    {tab === "pending" ? "Nessun messaggio da inviare. 👍" : "Nessun messaggio."}
                </div>
            ) : groups.map(([label, list]) => list.length > 0 && (
                <section key={label} className="space-y-3">
                    <h2 className="text-xs uppercase tracking-wider font-semibold text-lake-ink/50">{label} · {list.length}</h2>
                    {list.map((i) => (
                        <QueueItem key={i.id} item={i} done={tab !== "pending"} active={current === i.id}
                            highlighted={highlight.has(i.id)} onChanged={changed} onSent={onSent} />
                    ))}
                </section>
            ))}
        </div>
    );
}
