import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Mail, MessageCircle, Eye, Send, RotateCcw, Save, Clock, Plus, Trash2 } from "lucide-react";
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
import InfoTip from "../../components/admin/InfoTip";

const VAR_LABELS = {
    nome: "nome", nome_completo: "nome e cognome", data_arrivo: "data di arrivo", data_partenza: "data di partenza",
    notti: "notti", ospiti: "ospiti", totale: "totale", pagato: "pagato", da_saldare: "da saldare", modalita_saldo: "modalità del saldo",
    politica_cancellazione: "regola di cancellazione", tassa_soggiorno: "tassa di soggiorno", indirizzo: "indirizzo",
    link_mappa: "link mappa", telefono: "telefono", ora_checkin: "ora check-in", ora_checkout: "ora check-out",
    come_arrivare: "come arrivare", parcheggio: "parcheggio", istruzioni_ingresso: "come entrare", wifi: "Wi-Fi",
    istruzioni_checkout: "istruzioni check-out", link_recensione: "link alla pagina recensione del sito", ore_risposta: "ore per rispondere",
    link_sito: "link del sito", link_pannello: "link al pannello", firma: "firma", scadenza_pagamento: "scadenza pagamento",
    link_pagamento: "link di pagamento", motivo: "motivo del rifiuto", nota_rimborso: "frase sul rimborso", messaggio: "messaggio dell'ospite",
    link_prenota: "link per prenotare",
    acconto: "acconto", scadenza_saldo: "scadenza del saldo", nota_saldo: "frase sul link del saldo", link_saldo: "link per pagare il saldo",
    scelta_pagamento: "come ha scelto di pagare", dopo_accettazione: "cosa succede se accetti", importo_pagato: "importo appena pagato",
};
const BUTTON_LINKS = [["", "Nessun pulsante"], ["link_prenota", "Pagina di prenotazione"], ["link_sito", "Home del sito"]];

/** Campi in più dei modelli da usare a mano: nome, gruppo (Offerte = anche nel Marketing) e pulsante. */
function ManualFields({ form, setForm }) {
    return (
        <div className="grid sm:grid-cols-2 gap-3 rounded-2xl border border-lake-border p-3 bg-slate-50/60">
            <div className="sm:col-span-2"><Label htmlFor="tpl-title">Nome del modello (lo vedi nel menu a tendina)</Label>
                <Input id="tpl-title" value={form.title} maxLength={80} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} data-testid="editor-title" /></div>
            <div><Label htmlFor="tpl-group">Gruppo</Label>
                <select id="tpl-group" value={form.group} onChange={(e) => setForm((f) => ({ ...f, group: e.target.value }))} data-testid="editor-group"
                        className="mt-1 w-full h-10 rounded-xl border border-input bg-white px-3 text-sm">
                    <option value="Risposte">Risposte (Inbox e prenotazioni)</option>
                    <option value="Offerte">Offerte (anche nel Marketing)</option>
                </select></div>
            <div><Label htmlFor="tpl-btn-var">Pulsante</Label>
                <select id="tpl-btn-var" value={form.button_var} onChange={(e) => setForm((f) => ({ ...f, button_var: e.target.value, button_label: e.target.value ? (f.button_label || "Prenota ora") : "" }))}
                        className="mt-1 w-full h-10 rounded-xl border border-input bg-white px-3 text-sm">
                    {BUTTON_LINKS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select></div>
            {form.button_var && (
                <div className="sm:col-span-2"><Label htmlFor="tpl-btn-label">Testo del pulsante</Label>
                    <Input id="tpl-btn-label" value={form.button_label} maxLength={60} onChange={(e) => setForm((f) => ({ ...f, button_label: e.target.value }))} /></div>
            )}
        </div>
    );
}

// ------------------------------------------------------------------ nuovo modello da usare a mano
function NewTemplateDialog({ onClose, onCreated }) {
    const [form, setForm] = useState({ title: "", group: "Offerte", subject: "", body: "Ciao {nome},\n\n\n\n{firma}", button_label: "", button_var: "" });
    const [busy, setBusy] = useState(false);
    const create = async () => {
        setBusy(true);
        try { const r = await api.post("/admin/messages/templates", form); onCreated(r.data); toast.success("Modello creato"); onClose(); }
        catch (e) { toast.error(e?.response?.data?.detail || "Modello non creato"); } finally { setBusy(false); }
    };
    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[640px] max-h-[92vh] overflow-y-auto" data-testid="new-template">
                <DialogHeader>
                    <DialogTitle className="font-display text-2xl text-lake-ink">Nuovo modello</DialogTitle>
                    <DialogDescription>Lo trovi nel menu a tendina della scheda «Scrivi email». Puoi usare i dati tra graffe, per esempio {"{nome}"}.</DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                    <ManualFields form={form} setForm={setForm} />
                    <div><Label htmlFor="new-subject">Oggetto</Label><Input id="new-subject" value={form.subject} maxLength={200} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} /></div>
                    <div><Label htmlFor="new-body">Testo</Label><Textarea id="new-body" rows={10} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} /></div>
                    <p className="text-xs text-lake-ink/55">Dati utilizzabili: {"{nome}"}, {"{nome_completo}"}, {"{data_arrivo}"}, {"{data_partenza}"}, {"{notti}"}, {"{telefono}"}, {"{indirizzo}"}, {"{link_sito}"}, {"{link_prenota}"}, {"{firma}"}.</p>
                    <Button onClick={create} disabled={busy || form.title.trim().length < 2 || !form.subject.trim() || !form.body.trim()} className="bg-lake-blue hover:bg-lake-blue-dark text-white" data-testid="new-template-save">
                        <Plus className="w-4 h-4 mr-2" />{busy ? "Creazione…" : "Crea modello"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

// ------------------------------------------------------------------ editor di un messaggio
function TemplateEditor({ group, onClose, onSaved, onDeleted }) {
    const [channel, setChannel] = useState(group.items[0].channel);
    const tpl = group.items.find((t) => t.channel === channel);
    const manual = tpl.recipient === "manuale";
    const formOf = (t) => ({ subject: t.subject || "", body: t.body, active: t.active,
        ...(t.recipient === "manuale" ? { title: t.title, group: t.group || "Offerte", button_label: t.button_label || "", button_var: t.button_var || "" } : {}) });
    const [form, setForm] = useState(formOf(tpl));
    const [preview, setPreview] = useState(null);
    const [busy, setBusy] = useState("");
    const area = useRef(null);
    useEffect(() => { const t = group.items.find((x) => x.channel === channel); setForm(formOf(t)); setPreview(null); }, [channel, group]); // eslint-disable-line react-hooks/exhaustive-deps

    const dirty = form.body !== tpl.body || (channel === "email" && form.subject !== (tpl.subject || "")) || form.active !== tpl.active
        || (manual && (form.title !== tpl.title || form.group !== (tpl.group || "Offerte") || form.button_label !== (tpl.button_label || "") || form.button_var !== (tpl.button_var || "")));
    const remove = async () => {
        if (!window.confirm(`Eliminare il modello «${tpl.title}»? Non comparirà più nel menu a tendina.`)) return;
        try { await api.delete(`/admin/messages/templates/${tpl.key}/email`); toast.success("Modello eliminato"); onDeleted(tpl.key); onClose(); }
        catch (e) { err(e, "Eliminazione non riuscita"); }
    };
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
                                <p className="text-xs text-lake-ink/60">{manual ? (form.active ? "Compare nel menu a tendina della scheda «Scrivi email»." : "Nascosto dal menu a tendina.") : form.active ? (channel === "email" ? "L'email parte da sola." : "Il messaggio va nella coda WhatsApp.") : "Non parte nulla su questo canale."}</p>
                            </div>
                            <Switch checked={form.active} onCheckedChange={(v) => setForm((f) => ({ ...f, active: v }))} data-testid="editor-active" />
                        </div>
                        {manual && <ManualFields form={form} setForm={setForm} />}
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
                            {tpl.modified && !tpl.custom && <Button variant="ghost" onClick={reset} disabled={!!busy} className="text-lake-ink/70" data-testid="editor-reset"><RotateCcw className="w-4 h-4 mr-2" />Testo originale</Button>}
                            {manual && <Button variant="ghost" onClick={remove} disabled={!!busy} className="text-rose-600 sm:ml-auto" data-testid="editor-delete"><Trash2 className="w-4 h-4 mr-2" />Elimina modello</Button>}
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
    const [creating, setCreating] = useState(false);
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
            {[["ospite", "All'ospite (automatici)"], ["gestore", "A te (automatici)"], ["manuale", "Da usare a mano: Inbox, scheda prenotazione, Marketing"]].map(([who, label]) => (
                <section key={who} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-xs uppercase tracking-wider font-semibold text-lake-ink/50">{label}</h2>
                        {who === "manuale" && (
                            <Button size="sm" onClick={() => setCreating(true)} className="bg-lake-blue hover:bg-lake-blue-dark text-white" data-testid="tpl-new">
                                <Plus className="w-4 h-4 mr-1.5" /> Nuovo modello
                            </Button>
                        )}
                    </div>
                    <div className="grid md:grid-cols-2 gap-3">
                        {groups.filter((g) => g.recipient === who).map((g) => (
                            <button key={g.key} onClick={() => setOpen(g)} data-testid={`tpl-${g.key}`}
                                className="text-left bg-white border border-lake-border rounded-sm p-4 hover:border-lake-blue transition-colors">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="font-semibold text-lake-ink">{g.title}</p>
                                    {g.items.some((t) => t.modified) && <span className="text-[10px] uppercase font-bold text-lake-blue">modificato</span>}
                                </div>
                                <p className="text-xs text-lake-ink/60 mt-1">{g.when}</p>
                                {g.recipient === "manuale" && g.items[0].group && (
                                    <span className={`inline-block mt-2 text-[11px] font-semibold rounded-full px-2 py-0.5 ${g.items[0].group === "Offerte" ? "bg-amber-50 text-amber-700" : "bg-sky-50 text-sky-700"}`}>
                                        {g.items[0].group === "Offerte" ? "Offerte · anche nel Marketing" : "Risposte"}
                                    </span>
                                )}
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
            {open && <TemplateEditor group={open} onClose={() => setOpen(null)} onSaved={saved}
                                     onDeleted={(key) => setItems((list) => list.filter((x) => x.key !== key))} />}
            {creating && <NewTemplateDialog onClose={() => setCreating(false)} onCreated={(t) => setItems((list) => [...list, t])} />}
        </div>
    );
}

// ------------------------------------------------------------------ scheda «Invii automatici»
const AUTO = [
    { k: "istruzioni_arrivo", t: "Istruzioni per l'arrivo", d: "Email + WhatsApp all'ospite", days: [0, 14], daysLabel: "giorni prima dell'arrivo" },
    { k: "saldo_richiesto", t: "Link per il saldo", d: "Email + WhatsApp a chi ha pagato l'acconto online, 3 giorni prima della scadenza del saldo (la scadenza si imposta in Prezzi e offerte)" },
    { k: "promemoria_saldo", t: "Promemoria del saldo", d: "Il giorno dopo la scadenza, se il saldo non è arrivato (avvisa anche te). Per un acconto segnato a mano: 3 giorni prima della scadenza" },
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
    // un invio nuovo (mai salvato) parte con i valori di base: acceso, alle 10:00
    const setRem = (k, patch) => setS({ ...s, reminders: { ...rem, [k]: { enabled: true, time: "10:00", ...rem[k], ...patch } } });
    const save = async () => {
        setSaving(true);
        try {
            await api.put("/admin/settings", {
                reminders: rem, message_signature: s.message_signature,
                whatsapp_open_with: s.whatsapp_open_with, owner_whatsapp: s.owner_whatsapp || "",
            });
            toast.success("Impostazioni dei messaggi salvate");
        } catch (e) { const d = e?.response?.data?.detail; toast.error(typeof d === "string" ? d : "Non salvato"); }
        finally { setSaving(false); }
    };
    return (
        <div className="space-y-6">
            <section className="bg-white border border-lake-border rounded-sm p-5 sm:p-6 space-y-4" data-testid="auto-reminders">
                <p className="font-display text-xl text-lake-ink flex items-center gap-2"><Clock className="w-5 h-5 text-lake-blue" strokeWidth={1.5} /> Invii automatici<InfoTip label="Come funzionano giorni e orari">Esempio: «Istruzioni per l'arrivo, 2 giorni prima dell'arrivo, alle ore 10:00» vuol dire che l'ospite che arriva sabato riceve le istruzioni giovedì alle 10. Ogni messaggio parte una volta sola; se sposti le date ripartono per le date nuove. L'interruttore spegne quel messaggio.</InfoTip></p>
                <p className="text-sm text-lake-ink/65">Ogni messaggio parte una volta sola. Se sposti una prenotazione, ripartono per le date nuove. I testi si cambiano nella scheda «Testi».</p>
                {AUTO.map((a) => {
                    const c = rem[a.k] || { enabled: true, time: "10:00" };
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
                <div><p className="text-sm font-medium text-lake-ink">Le risposte degli ospiti</p>
                    <p className="text-xs text-lake-ink/60 mt-1">Arrivano all'email generale della casa, oppure all'indirizzo «Rispondi a». Si impostano in <a href="/admin/settings" className="underline">Impostazioni → Dati appartamento</a>.</p></div>
                <div><Label htmlFor="ow" className="inline-flex items-center">Apri WhatsApp con<InfoTip label="Quale scegliere">«Automatico» va bene quasi sempre: sul telefono apre l'app WhatsApp, sul computer prova l'app e se non c'è apre WhatsApp Web. «App WhatsApp sul computer» se l'hai installata sul computer. «WhatsApp Web» se dal computer usi WhatsApp nel browser.</InfoTip></Label>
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
