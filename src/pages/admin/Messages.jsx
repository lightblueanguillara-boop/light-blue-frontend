import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Mail, MessageCircle, Eye, Send, RotateCcw, Save, Clock } from "lucide-react";
import { api } from "../../lib/api";
import { fmtItDateTime } from "../../lib/date";
import { emailStatus, openMessage, TONE_CLASS } from "../../lib/whatsapp";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import { Textarea } from "../../components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import MessagingBanner from "../../components/admin/MessagingBanner";

const VAR_LABELS = {
    nome: "nome", nome_completo: "nome e cognome", data_arrivo: "data di arrivo", data_partenza: "data di partenza",
    notti: "notti", ospiti: "ospiti", totale: "totale", pagato: "pagato", da_saldare: "da saldare", modalita_saldo: "modalità del saldo",
    politica_cancellazione: "regola di cancellazione", tassa_soggiorno: "tassa di soggiorno", indirizzo: "indirizzo",
    link_mappa: "link mappa", telefono: "telefono", ora_checkin: "ora check-in", ora_checkout: "ora check-out",
    come_arrivare: "come arrivare", parcheggio: "parcheggio", istruzioni_ingresso: "come entrare", wifi: "Wi-Fi",
    istruzioni_checkout: "istruzioni check-out", link_recensione: "link alla pagina recensione del sito", ore_risposta: "ore per rispondere",
    link_sito: "link del sito", link_pannello: "link al pannello", firma: "firma", scadenza_pagamento: "scadenza pagamento",
    link_pagamento: "link di pagamento", motivo: "motivo del rifiuto", nota_rimborso: "frase sul rimborso", messaggio: "messaggio dell'ospite",
};

// ------------------------------------------------------------------ editor di un messaggio
function TemplateEditor({ group, onClose, onSaved }) {
    const [channel, setChannel] = useState(group.items[0].channel);
    const tpl = group.items.find((t) => t.channel === channel);
    const [form, setForm] = useState({ subject: tpl.subject || "", body: tpl.body, active: tpl.active });
    const [preview, setPreview] = useState(null);
    const [busy, setBusy] = useState("");
    const area = useRef(null);
    useEffect(() => { const t = group.items.find((x) => x.channel === channel); setForm({ subject: t.subject || "", body: t.body, active: t.active }); setPreview(null); }, [channel, group]);

    const dirty = form.body !== tpl.body || (channel === "email" && form.subject !== (tpl.subject || "")) || form.active !== tpl.active;
    const insert = (v) => {
        const el = area.current;
        const token = `{${v}}`;
        if (!el) return setForm((f) => ({ ...f, body: f.body + token }));
        const { selectionStart: a, selectionEnd: b } = el;
        const body = form.body.slice(0, a) + token + form.body.slice(b);
        setForm((f) => ({ ...f, body }));
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + token.length, a + token.length); });
    };
    const err = (e, fallback) => toast.error(e?.response?.data?.detail || fallback);
    const save = async () => {
        setBusy("save");
        try {
            const r = await api.put(`/admin/messages/templates/${tpl.key}/${channel}`, channel === "email" ? form : { body: form.body, active: form.active });
            onSaved(r.data); toast.success("Messaggio salvato");
        } catch (e) { err(e, "Non salvato"); } finally { setBusy(""); }
    };
    const reset = async () => {
        if (!window.confirm("Rimettere il testo originale? Le tue modifiche a questo messaggio andranno perse.")) return;
        try { const r = await api.post(`/admin/messages/templates/${tpl.key}/${channel}/reset`); onSaved(r.data); toast.success("Testo originale ripristinato"); }
        catch (e) { err(e, "Ripristino non riuscito"); }
    };
    const doPreview = async () => {
        setBusy("preview");
        try { const r = await api.post("/admin/messages/preview", { key: tpl.key, channel, subject: form.subject, body: form.body }); setPreview(r.data); }
        catch (e) { err(e, "Anteprima non riuscita"); } finally { setBusy(""); }
    };
    const test = async () => {
        setBusy("test");
        try {
            const r = await api.post("/admin/messages/test", { key: tpl.key, channel, subject: form.subject, body: form.body });
            if (channel === "whatsapp") openMessage(r.data.link);
            else r.data.ok ? toast.success(`Prova inviata a ${r.data.to}`) : toast.error("Prova non inviata: il servizio email non è attivo (la trovi nel Registro email)");
        } catch (e) { err(e, "Prova non riuscita"); } finally { setBusy(""); }
    };

    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[900px] max-h-[92vh] overflow-y-auto" data-testid="template-editor">
                <DialogHeader>
                    <DialogTitle className="font-display text-2xl text-lake-ink">{group.title}</DialogTitle>
                    <DialogDescription>{group.when}</DialogDescription>
                </DialogHeader>
                {group.items.length > 1 && (
                    <div className="inline-flex rounded-sm border border-lake-border p-1 w-fit">
                        {group.items.map((t) => (
                            <button key={t.channel} onClick={() => setChannel(t.channel)} data-testid={`editor-channel-${t.channel}`}
                                className={`px-4 py-1.5 text-sm rounded-sm flex items-center gap-2 ${channel === t.channel ? "bg-lake-blue text-white" : "text-lake-ink"}`}>
                                {t.channel === "email" ? <Mail className="w-4 h-4" /> : <MessageCircle className="w-4 h-4" />}{t.channel === "email" ? "Email" : "WhatsApp"}
                            </button>
                        ))}
                    </div>
                )}
                <div className="grid lg:grid-cols-[1fr_260px] gap-5">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-3 rounded-sm border border-lake-border p-3 bg-slate-50/60">
                            <div>
                                <p className="text-sm font-semibold text-lake-ink">{channel === "email" ? "Email" : "WhatsApp"} {form.active ? "attivo" : "spento"}</p>
                                <p className="text-xs text-lake-ink/60">{form.active ? (channel === "email" ? "L'email parte da sola." : "Il messaggio va nella coda WhatsApp.") : "Non parte nulla su questo canale."}</p>
                            </div>
                            <Switch checked={form.active} onCheckedChange={(v) => setForm((f) => ({ ...f, active: v }))} data-testid="editor-active" />
                        </div>
                        {channel === "email" && (
                            <div><Label htmlFor="tpl-subject">Oggetto</Label><Input id="tpl-subject" value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} data-testid="editor-subject" /></div>
                        )}
                        <div>
                            <Label htmlFor="tpl-body">Testo</Label>
                            <Textarea id="tpl-body" ref={area} rows={16} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} className="font-mono text-[13px]" data-testid="editor-body" />
                            <p className="text-xs text-lake-ink/55 mt-1">
                                Le righe con un dato mancante spariscono da sole.{channel === "whatsapp" && " *testo* = grassetto, _testo_ = corsivo."}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={save} disabled={!dirty || !!busy} className="bg-lake-blue hover:bg-lake-blue/90" data-testid="editor-save"><Save className="w-4 h-4 mr-2" />{busy === "save" ? "Salvataggio…" : "Salva"}</Button>
                            <Button variant="outline" onClick={doPreview} disabled={!!busy} data-testid="editor-preview"><Eye className="w-4 h-4 mr-2" />Anteprima</Button>
                            <Button variant="outline" onClick={test} disabled={!!busy} data-testid="editor-test"><Send className="w-4 h-4 mr-2" />Invia una prova a me</Button>
                            {tpl.modified && <Button variant="ghost" onClick={reset} disabled={!!busy} className="text-lake-ink/70" data-testid="editor-reset"><RotateCcw className="w-4 h-4 mr-2" />Testo originale</Button>}
                        </div>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-lake-ink/70 mb-2">Dati che puoi usare (tocca per inserire)</p>
                        <div className="flex flex-wrap gap-1.5">
                            {tpl.variables.map((v) => (
                                <button key={v} onClick={() => insert(v)} title={`{${v}}`} className="text-[11px] px-2 py-1 rounded-sm border border-lake-border bg-white hover:bg-lake-cream text-lake-ink">
                                    {VAR_LABELS[v] || v}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                {preview && (
                    <div className="border-t border-lake-border pt-4 space-y-2" data-testid="editor-preview-box">
                        <p className="text-xs font-semibold text-lake-ink/70">Anteprima con dati d'esempio</p>
                        {channel === "email" ? (
                            <>
                                <p className="text-sm"><span className="text-lake-ink/60">Oggetto:</span> <strong>{preview.subject}</strong>{preview.attachments?.length ? <span className="text-xs text-lake-ink/60"> · allegato: {preview.attachments.join(", ")}</span> : null}</p>
                                <iframe title="Anteprima email" sandbox="" srcDoc={preview.html} className="w-full h-[520px] border border-lake-border rounded-sm bg-white" />
                            </>
                        ) : (
                            <div className="bg-[#E5DDD5] rounded-sm p-4">
                                <pre className="whitespace-pre-wrap font-sans text-sm bg-[#DCF8C6] rounded-lg p-3 max-w-md shadow-sm">{preview.text}</pre>
                            </div>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

// ------------------------------------------------------------------ scheda «Testi»
function TemplatesTab() {
    const [items, setItems] = useState(null);
    const [open, setOpen] = useState(null);
    useEffect(() => { api.get("/admin/messages/templates").then((r) => setItems(r.data)).catch(() => toast.error("Messaggi non caricati")); }, []);
    const groups = useMemo(() => {
        const map = new Map();
        (items || []).forEach((t) => {
            if (!map.has(t.key)) map.set(t.key, { key: t.key, title: t.title, when: t.when, recipient: t.recipient, items: [] });
            map.get(t.key).items.push(t);
        });
        return [...map.values()];
    }, [items]);
    const saved = (t) => {
        setItems((list) => list.map((x) => (x.key === t.key && x.channel === t.channel ? t : x)));
        setOpen((g) => g && { ...g, items: g.items.map((x) => (x.channel === t.channel ? t : x)) });
    };
    if (!items) return <p className="text-lake-ink/50 italic">Caricamento…</p>;
    return (
        <div className="space-y-8">
            {[["ospite", "All'ospite"], ["gestore", "A te"]].map(([who, label]) => (
                <section key={who} className="space-y-3">
                    <h2 className="text-xs uppercase tracking-wider font-semibold text-lake-ink/50">{label}</h2>
                    <div className="grid md:grid-cols-2 gap-3">
                        {groups.filter((g) => g.recipient === who).map((g) => (
                            <button key={g.key} onClick={() => setOpen(g)} data-testid={`tpl-${g.key}`}
                                className="text-left bg-white border border-lake-border rounded-sm p-4 hover:border-lake-blue transition-colors">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="font-semibold text-lake-ink">{g.title}</p>
                                    {g.items.some((t) => t.modified) && <span className="text-[10px] uppercase font-bold text-lake-blue">modificato</span>}
                                </div>
                                <p className="text-xs text-lake-ink/60 mt-1">{g.when}</p>
                                <div className="flex gap-2 mt-3">
                                    {g.items.map((t) => (
                                        <span key={t.channel} className={`text-[11px] px-2 py-0.5 rounded-sm border flex items-center gap-1 ${t.active ? "border-emerald-200 text-emerald-700 bg-emerald-50" : "border-slate-200 text-slate-500 bg-slate-50 line-through"}`}>
                                            {t.channel === "email" ? <Mail className="w-3 h-3" /> : <MessageCircle className="w-3 h-3" />}{t.channel === "email" ? "Email" : "WhatsApp"}
                                        </span>
                                    ))}
                                </div>
                            </button>
                        ))}
                    </div>
                </section>
            ))}
            {open && <TemplateEditor group={open} onClose={() => setOpen(null)} onSaved={saved} />}
        </div>
    );
}

// ------------------------------------------------------------------ scheda «Invii automatici»
const AUTO = [
    { k: "istruzioni_arrivo", t: "Istruzioni per l'arrivo", d: "Email + WhatsApp all'ospite", days: [0, 14], daysLabel: "giorni prima dell'arrivo" },
    { k: "promemoria_saldo", t: "Promemoria del saldo", d: "Solo per chi ha pagato un acconto", days: [1, 30], daysLabel: "giorni prima dell'arrivo" },
    { k: "promemoria_checkout", t: "Promemoria check-out", d: "WhatsApp la sera prima della partenza" },
    { k: "grazie_recensione", t: "Grazie e recensione", d: "Email + WhatsApp il giorno dopo la partenza" },
    { k: "whatsapp_da_inviare", t: "Avviso a te: WhatsApp da inviare", d: "Notifica sul telefono se restano messaggi in coda" },
];

function AutoTab() {
    const [s, setS] = useState(null);
    const [saving, setSaving] = useState(false);
    useEffect(() => { api.get("/admin/settings").then((r) => setS(r.data)); }, []);
    if (!s) return <p className="text-lake-ink/50 italic">Caricamento…</p>;
    const rem = s.reminders || {};
    const setRem = (k, patch) => setS({ ...s, reminders: { ...rem, [k]: { ...rem[k], ...patch } } });
    const save = async () => {
        setSaving(true);
        try {
            await api.put("/admin/settings", {
                reminders: rem, message_signature: s.message_signature, email_reply_to: s.email_reply_to || "",
                whatsapp_open_with: s.whatsapp_open_with, owner_whatsapp: s.owner_whatsapp || "",
            });
            toast.success("Impostazioni dei messaggi salvate");
        } catch (e) { const d = e?.response?.data?.detail; toast.error(typeof d === "string" ? d : "Non salvato"); }
        finally { setSaving(false); }
    };
    return (
        <div className="space-y-6">
            <section className="bg-white border border-lake-border rounded-sm p-5 sm:p-6 space-y-4" data-testid="auto-reminders">
                <p className="font-display text-xl text-lake-ink flex items-center gap-2"><Clock className="w-5 h-5 text-lake-blue" strokeWidth={1.5} /> Invii automatici</p>
                <p className="text-sm text-lake-ink/65">Ogni messaggio parte una volta sola. Se sposti una prenotazione, ripartono per le date nuove. I testi si cambiano nella scheda «Testi».</p>
                {AUTO.map((a) => {
                    const c = rem[a.k] || {};
                    return (
                        <div key={a.k} className="border border-lake-border rounded-sm p-4 space-y-3" data-testid={`auto-${a.k}`}>
                            <div className="flex items-start justify-between gap-3">
                                <div><p className="text-sm font-semibold text-lake-ink">{a.t}</p><p className="text-xs text-lake-ink/60">{a.d}</p></div>
                                <Switch checked={c.enabled !== false} onCheckedChange={(v) => setRem(a.k, { enabled: v })} />
                            </div>
                            {c.enabled !== false && (
                                <div className="flex flex-wrap items-end gap-3">
                                    {a.days && (
                                        <div><Label className="text-xs">{a.daysLabel}</Label>
                                            <Input type="number" min={a.days[0]} max={a.days[1]} className="w-24" value={c.days ?? ""} onChange={(e) => setRem(a.k, { days: parseInt(e.target.value || 0) })} /></div>
                                    )}
                                    <div><Label className="text-xs">alle ore</Label>
                                        <Input type="time" className="w-32" value={c.time || ""} onChange={(e) => setRem(a.k, { time: e.target.value })} /></div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </section>
            <section className="bg-white border border-lake-border rounded-sm p-5 sm:p-6 grid md:grid-cols-2 gap-4" data-testid="auto-settings">
                <p className="font-display text-xl text-lake-ink md:col-span-2">Mittente e WhatsApp</p>
                <div><Label htmlFor="sig">Firma dei messaggi</Label><Input id="sig" value={s.message_signature || ""} onChange={(e) => setS({ ...s, message_signature: e.target.value })} /></div>
                <div><Label htmlFor="rt">Le risposte degli ospiti arrivano a</Label><Input id="rt" type="email" placeholder={s.villa_email || "tua email"} value={s.email_reply_to || ""} onChange={(e) => setS({ ...s, email_reply_to: e.target.value })} />
                    <p className="text-xs text-lake-ink/55 mt-1">Vuoto = l'email di contatto della casa.</p></div>
                <div><Label htmlFor="ow">Apri WhatsApp con</Label>
                    <select id="ow" value={s.whatsapp_open_with || "auto"} onChange={(e) => setS({ ...s, whatsapp_open_with: e.target.value })} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                        <option value="auto">Automatico (consigliato: app su telefono)</option>
                        <option value="app">App WhatsApp sul computer</option>
                        <option value="web">WhatsApp Web</option>
                    </select></div>
                <div><Label htmlFor="own">Il tuo numero WhatsApp (per le prove)</Label><Input id="own" placeholder="+39 333 1234567" value={s.owner_whatsapp || ""} onChange={(e) => setS({ ...s, owner_whatsapp: e.target.value })} /></div>
            </section>
            <Button onClick={save} disabled={saving} className="bg-lake-blue hover:bg-lake-blue/90" data-testid="auto-save">{saving ? "Salvataggio…" : "Salva"}</Button>
        </div>
    );
}

// ------------------------------------------------------------------ scheda «Registro email»
function OutboxTab() {
    const [rows, setRows] = useState(null);
    const [view, setView] = useState(null);
    useEffect(() => { api.get("/admin/email/outbox", { params: { limit: 200 } }).then((r) => setRows(r.data)).catch(() => setRows([])); }, []);
    const show = async (id) => { try { setView((await api.get(`/admin/email/view/${id}`)).data); } catch { toast.error("Email non trovata"); } };
    if (!rows) return <p className="text-lake-ink/50 italic">Caricamento…</p>;
    if (!rows.length) return <div className="bg-white border border-lake-border rounded-sm p-8 text-center text-lake-ink/60">Nessuna email inviata finora.</div>;
    return (
        <div className="space-y-2" data-testid="outbox">
            <p className="text-sm text-lake-ink/65">Tutte le email del sito, anche quelle che non sono partite (con il motivo). Tocca una riga per vederla.</p>
            {rows.map((r) => {
                const st = emailStatus(r);
                return (
                    <button key={r.id} onClick={() => show(r.id)} className="w-full text-left bg-white border border-lake-border rounded-sm p-3 hover:border-lake-blue flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4" data-testid="outbox-row">
                        <span className="text-xs text-lake-ink/50 sm:w-36 shrink-0">{fmtItDateTime(r.created_at)}</span>
                        <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-lake-ink truncate">{r.subject}</span><span className="block text-xs text-lake-ink/60 truncate">a {r.to}{r.attachments?.length ? ` · ${r.attachments.join(", ")}` : ""}</span></span>
                        <span className={`text-[11px] border rounded-sm px-2 py-0.5 sm:max-w-[260px] ${TONE_CLASS[st.tone]}`}>{st.text}</span>
                    </button>
                );
            })}
            <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
                <DialogContent className="sm:max-w-[760px] max-h-[92vh] overflow-y-auto">
                    <DialogHeader><DialogTitle className="text-lg text-lake-ink">{view?.subject}</DialogTitle>
                        <DialogDescription>a {view?.to} · {view && fmtItDateTime(view.created_at)}</DialogDescription></DialogHeader>
                    {view && <iframe title="Email" sandbox="" srcDoc={view.html} className="w-full h-[560px] border border-lake-border rounded-sm bg-white" />}
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default function AdminMessages() {
    const [tab, setTab] = useState("templates");
    return (
        <div className="p-4 sm:p-10 space-y-6" data-testid="admin-messages-page">
            <div>
                <p className="overline">Email e WhatsApp</p>
                <h1 className="font-display text-3xl sm:text-4xl text-lake-ink font-light mt-1">Messaggi automatici</h1>
            </div>
            <MessagingBanner />
            <div className="inline-flex rounded-sm border border-lake-border bg-white p-1 flex-wrap">
                {[["templates", "Testi"], ["auto", "Invii automatici"], ["outbox", "Registro email"]].map(([k, l]) => (
                    <button key={k} onClick={() => setTab(k)} data-testid={`msg-tab-${k}`} className={`px-4 py-1.5 text-sm rounded-sm ${tab === k ? "bg-lake-blue text-white" : "text-lake-ink"}`}>{l}</button>
                ))}
            </div>
            {tab === "templates" && <TemplatesTab />}
            {tab === "auto" && <AutoTab />}
            {tab === "outbox" && <OutboxTab />}
        </div>
    );
}
