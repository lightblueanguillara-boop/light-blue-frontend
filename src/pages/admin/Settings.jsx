import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import { Label } from "../../components/ui/label";
import { Trash2, Plus, Webhook, Sparkles, DatabaseBackup, KeyRound } from "lucide-react";
import { Switch } from "../../components/ui/switch";
import { fmtItDateTime } from "../../lib/date";
import { api } from "../../lib/api";
import { logoUrl, shareImageUrl } from "../../lib/brand";
import { currentSubscription, disablePush, enablePush, isIOS, isStandalone, pushSupported } from "../../lib/push";
import { Button } from "../../components/ui/button";

const GROUPS = [
    { k: "A", t: "Prenotazioni", d: "Nuove richieste, richieste in scadenza o scadute, pagamenti ricevuti o non completati." },
    { k: "B", t: "Airbnb e Booking.com", d: "Prenotazioni nuove o rimosse, calendario non aggiornato." },
    { k: "C", t: "Messaggi", d: "Nuovi messaggi dal modulo contatti del sito." },
    { k: "D", t: "Promemoria", d: "Arrivo il giorno prima alle 18:00, partenza il giorno stesso alle 8:00." },
];

/** Backup dei dati: download immediato, invio per email e frequenza dell'invio automatico. */
function BackupSettings({ s, update, onSent }) {
    const [busy, setBusy] = useState("");
    const freq = s.backup_email_frequency || "weekly";
    const autoOn = freq !== "off";

    const download = async () => {
        setBusy("download");
        try {
            const r = await api.get("/admin/backup", { responseType: "blob" });
            const url = URL.createObjectURL(r.data);
            const a = document.createElement("a");
            const d = new Date();
            const pad = (n) => String(n).padStart(2, "0");
            a.href = url;
            a.download = `light-blue-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json.gz`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
            toast.success("Backup scaricato");
        } catch {
            toast.error("Backup non riuscito");
        } finally { setBusy(""); }
    };

    const sendNow = async () => {
        setBusy("email");
        try {
            const r = await api.post("/admin/backup/email");
            if (r.data.ok) toast.success("Backup inviato alla tua email");
            else toast.error(r.data.error || "Invio non riuscito");
            onSent();
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Invio non riuscito");
        } finally { setBusy(""); }
    };

    return (
        <div id="backup" className="scroll-mt-20 bg-white border border-lake-border rounded-sm p-5 sm:p-8 space-y-5" data-testid="s-backup">
            <div className="flex items-center gap-2">
                <DatabaseBackup className="w-5 h-5 text-lake-blue" strokeWidth={1.5} />
                <p className="font-display text-xl text-lake-ink">Backup dei dati</p>
            </div>
            <p className="text-sm text-lake-ink/65 leading-relaxed">
                Una copia completa di prenotazioni, messaggi, contatti e impostazioni.
                {autoOn ? " Arriva in automatico alla tua email (quella delle notifiche), così una copia resta sempre al sicuro anche fuori dal server." : " Puoi scaricarla quando vuoi, oppure attivare l'invio automatico per email."}
                {" "}Contiene dati personali degli ospiti: conservala con cura.
            </p>
            {s.last_backup_error ? (
                <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-sm p-3" data-testid="backup-error">
                    Ultimo invio del backup per email non riuscito: {s.last_backup_error}.{autoOn ? " Il backup automatico verrà ritentato tra qualche ora; intanto puoi scaricarlo qui sotto." : ""}
                </p>
            ) : (
                <p className="text-xs text-lake-ink/60" data-testid="backup-last">
                    {s.last_backup_email_at
                        ? `Ultimo backup inviato per email: ${fmtItDateTime(s.last_backup_email_at)}${s.last_backup_size ? ` (${Math.max(1, Math.round(s.last_backup_size / 1024))} KB)` : ""}.`
                        : "Nessun backup ancora inviato per email."}
                </p>
            )}
            <div className="rounded-sm border border-lake-border p-4 space-y-4 bg-slate-50/60">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-sm font-semibold text-lake-ink">Backup automatico per email</p>
                        <p className="text-xs text-lake-ink/60">
                            {autoOn ? "Attivo: riceverai il backup alle 3 di notte." : "Disattivato: nessun backup arriverà per email (puoi sempre scaricarlo qui sotto)."}
                        </p>
                    </div>
                    <Switch checked={autoOn} data-testid="s-backup-auto"
                        onCheckedChange={(v) => update({ backup_email_frequency: v ? "weekly" : "off" })} />
                </div>
                {autoOn && (
                    <div>
                        <Label htmlFor="backup-frequency">Ogni quanto</Label>
                        <select id="backup-frequency" data-testid="s-backup-frequency" value={freq}
                            onChange={(e) => update({ backup_email_frequency: e.target.value })}
                            className="mt-1 w-full sm:w-72 h-10 rounded-md border border-input bg-background px-3 text-sm">
                            <option value="weekly">Ogni settimana</option>
                            <option value="daily">Ogni giorno</option>
                        </select>
                    </div>
                )}
                <p className="text-xs text-lake-ink/50">Ricorda di premere "Salva impostazioni" dopo averla cambiata.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
                <Button onClick={download} disabled={!!busy} className="bg-lake-blue hover:bg-lake-blue/90" data-testid="backup-download-btn">
                    {busy === "download" ? "Preparazione…" : "Scarica backup adesso"}
                </Button>
                <Button variant="outline" onClick={sendNow} disabled={!!busy} data-testid="backup-email-btn">
                    {busy === "email" ? "Invio…" : "Invia backup per email adesso"}
                </Button>
            </div>
        </div>
    );
}

/** Notifiche sul telefono: attivazione per dispositivo e preferenze (salvate con "Salva impostazioni"). */
function NotificationSettings({ s, update }) {
    const [cfg, setCfg] = useState(null);
    const [devices, setDevices] = useState([]);
    const [thisEndpoint, setThisEndpoint] = useState(null);
    const [busy, setBusy] = useState(false);
    const supported = pushSupported();
    const iosNotInstalled = isIOS() && !isStandalone();
    const permission = supported ? Notification.permission : "unsupported";

    const load = async () => {
        try {
            const [c, d] = await Promise.all([api.get("/admin/push/config"), api.get("/admin/push/subscriptions")]);
            setCfg(c.data); setDevices(d.data);
            if (supported) { const sub = await currentSubscription(); setThisEndpoint(sub?.endpoint || null); }
        } catch { /* gestito dagli stati sotto */ }
    };
    useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const thisDevice = devices.find((d) => d.endpoint === thisEndpoint);
    const run = async (fn, ok) => {
        setBusy(true);
        try { await fn(); if (ok) toast.success(ok); await load(); }
        catch (e) { const d = e?.response?.data?.detail; toast.error(typeof d === "string" ? d : e.message || "Operazione non riuscita"); }
        finally { setBusy(false); }
    };
    const groups = { A: true, B: true, C: true, D: true, ...(s.notify_groups || {}) };

    return (
        <div id="notifiche" className="scroll-mt-20 bg-white border border-lake-border rounded-sm p-5 sm:p-8 space-y-6" data-testid="s-notifications">
            <div>
                <p className="font-display text-xl text-lake-ink">Notifiche sul telefono</p>
                <p className="text-sm text-lake-ink/60 mt-1">Avvisi in tempo reale su richieste, pagamenti, messaggi e promemoria. Le email restano attive come riserva.</p>
            </div>

            {/* ---- questo dispositivo */}
            <div className="rounded-sm border border-lake-border p-4 space-y-3 bg-slate-50/60" data-testid="push-this-device">
                <p className="text-xs uppercase font-bold tracking-wider text-lake-ink/60">Questo dispositivo</p>
                {cfg && !cfg.enabled ? (
                    <p className="text-sm text-amber-800">Le notifiche non sono ancora configurate sul server.</p>
                ) : iosNotInstalled ? (
                    <p className="text-sm text-lake-ink/80">Su iPhone le notifiche funzionano solo dall'app: in Safari tocca <strong>Condividi</strong>, poi <strong>Aggiungi alla schermata Home</strong>. Apri Light Blue dall'icona e torna in questa pagina per attivarle.</p>
                ) : !supported ? (
                    <p className="text-sm text-lake-ink/80">Questo browser non supporta le notifiche.</p>
                ) : permission === "denied" ? (
                    <p className="text-sm text-lake-ink/80">Le notifiche sono bloccate per Light Blue. Riattivale dalle impostazioni del telefono o del browser, poi ricarica la pagina.</p>
                ) : thisDevice ? (
                    <>
                        <p className="text-sm text-emerald-700 font-semibold">Notifiche attive su questo dispositivo ({thisDevice.label}).</p>
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={() => run(() => api.post("/admin/push/test", { id: thisDevice.id }), "Notifica di prova inviata")} disabled={busy} className="bg-lake-blue hover:bg-lake-blue/90" data-testid="push-test-btn">Invia notifica di prova</Button>
                            <Button variant="outline" onClick={() => run(() => disablePush(thisDevice.id), "Notifiche disattivate su questo dispositivo")} disabled={busy}>Disattiva qui</Button>
                        </div>
                    </>
                ) : (
                    <>
                        <p className="text-sm text-lake-ink/80">Le notifiche non sono attive su questo dispositivo.</p>
                        <Button onClick={() => run(() => enablePush(), "Notifiche attivate")} disabled={busy || !cfg} className="bg-lake-blue hover:bg-lake-blue/90" data-testid="push-enable-btn">Attiva notifiche su questo dispositivo</Button>
                    </>
                )}
            </div>

            {/* ---- dispositivi attivi */}
            {devices.length > 0 && (
                <div className="space-y-2">
                    <p className="text-xs uppercase font-bold tracking-wider text-lake-ink/60">Dispositivi che ricevono le notifiche</p>
                    <ul className="divide-y divide-lake-border border border-lake-border rounded-sm">
                        {devices.map((d) => (
                            <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                                <span className="min-w-0">
                                    <span className="block font-semibold text-lake-ink truncate">{d.label}{d.endpoint === thisEndpoint ? " (questo)" : ""}</span>
                                    <span className="block text-xs text-lake-ink/50">Attivato il {fmtItDateTime(d.created_at)}</span>
                                </span>
                                <button onClick={() => run(() => api.delete(`/admin/push/subscriptions/${d.id}`), "Dispositivo rimosso")} className="text-xs font-semibold text-red-600 shrink-0">Rimuovi</button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* ---- cosa ricevere */}
            <div className="space-y-3">
                <p className="text-xs uppercase font-bold tracking-wider text-lake-ink/60">Cosa ricevere</p>
                {GROUPS.map((g) => (
                    <label key={g.k} className="flex items-start justify-between gap-4 cursor-pointer">
                        <span><span className="block text-sm font-semibold text-lake-ink">{g.t}</span><span className="block text-xs text-lake-ink/60">{g.d}</span></span>
                        <Switch checked={groups[g.k] !== false} onCheckedChange={(v) => update({ notify_groups: { ...groups, [g.k]: v } })} data-testid={`notify-group-${g.k}`} />
                    </label>
                ))}
                <p className="text-xs text-lake-ink/60">Sicurezza e problemi (pagamento da verificare, email non consegnata, nuovo accesso al pannello) sono sempre attive.</p>
            </div>

            {/* ---- dettaglio e silenzio */}
            <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <p className="text-xs uppercase font-bold tracking-wider text-lake-ink/60">Testo sulla schermata di blocco</p>
                    {[["detailed", "Dettagliato", "Nome, date e importo (es. Sara Conti, dal 24 al 27 novembre)."], ["discreet", "Discreto", "Solo un avviso generico, i dettagli dopo aver aperto l'app."]].map(([v, t, d]) => (
                        <label key={v} className="flex items-start gap-3 cursor-pointer">
                            <input type="radio" name="notify_detail" className="mt-1 accent-lake-blue" checked={(s.notify_detail || "detailed") === v} onChange={() => update({ notify_detail: v })} />
                            <span><span className="block text-sm font-semibold text-lake-ink">{t}</span><span className="block text-xs text-lake-ink/60">{d}</span></span>
                        </label>
                    ))}
                </div>
                <div className="space-y-2">
                    <label className="flex items-center justify-between gap-4 cursor-pointer">
                        <span className="text-xs uppercase font-bold tracking-wider text-lake-ink/60">Silenzio notturno</span>
                        <Switch checked={s.notify_quiet_enabled !== false} onCheckedChange={(v) => update({ notify_quiet_enabled: v })} />
                    </label>
                    {s.notify_quiet_enabled !== false && (
                        <div className="flex items-center gap-2 text-sm">
                            dalle <Input type="time" className="w-28" value={s.notify_quiet_start || "23:00"} onChange={(e) => update({ notify_quiet_start: e.target.value })} />
                            alle <Input type="time" className="w-28" value={s.notify_quiet_end || "08:00"} onChange={(e) => update({ notify_quiet_end: e.target.value })} />
                        </div>
                    )}
                    <p className="text-xs text-lake-ink/60">In queste ore gli avvisi vengono trattenuti e arrivano alla fine del silenzio. Pagamento da verificare e nuovo accesso arrivano sempre.</p>
                </div>
            </div>
        </div>
    );
}

/** Caricamento di logo o immagine di anteprima: effetto immediato, senza "Salva impostazioni". */
function BrandUploader({ kind, version, onChanged }) {
    const [busy, setBusy] = useState(false);
    const isLogo = kind === "logo";
    const upload = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (file.size > 8 * 1024 * 1024) { toast.error("Immagine troppo grande (massimo 8 MB)"); return; }
        const fd = new FormData();
        fd.append("file", file);
        setBusy(true);
        try {
            const r = await api.post(`/admin/brand/${kind}`, fd);
            onChanged(r.data.version);
            toast.success(isLogo ? "Logo aggiornato ovunque" : "Immagine di anteprima aggiornata");
        } catch (err) {
            const d = err?.response?.data?.detail;
            toast.error(typeof d === "string" ? d : "Caricamento non riuscito");
        } finally { setBusy(false); }
    };
    const reset = async () => {
        if (!window.confirm(isLogo ? "Ripristinare il logo originale?" : "Ripristinare la foto del lago come anteprima?")) return;
        setBusy(true);
        try { await api.delete(`/admin/brand/${kind}`); onChanged("default"); toast.success("Ripristinato"); }
        catch { toast.error("Operazione non riuscita"); }
        finally { setBusy(false); }
    };
    return (
        <div className="space-y-3" data-testid={`brand-${kind}`}>
            <div>
                <p className="font-semibold text-lake-ink">{isLogo ? "Logo" : "Immagine di anteprima dei link"}</p>
                <p className="text-xs text-lake-ink/60 mt-0.5">
                    {isLogo
                        ? "Usato per icona del browser, app sul telefono, sito, pannello ed email. Quadrato, almeno 512×512 px."
                        : "Compare quando il link del sito viene condiviso su WhatsApp, Facebook o Telegram. Orizzontale, ideale 1200×630 px."}
                </p>
            </div>
            <div className={`border border-lake-border rounded-sm bg-slate-50 flex items-center justify-center overflow-hidden ${isLogo ? "w-28 h-28" : "w-full max-w-sm aspect-[1200/630]"}`}>
                <img src={isLogo ? logoUrl(version, 192) : shareImageUrl(version)} alt="" className={isLogo ? "w-24 h-24 rounded-full" : "w-full h-full object-cover"} />
            </div>
            <div className="flex flex-wrap gap-2">
                <label className={`inline-flex items-center px-4 h-10 rounded-sm bg-lake-blue text-white text-sm cursor-pointer ${busy ? "opacity-50 pointer-events-none" : ""}`}>
                    {busy ? "Caricamento..." : isLogo ? "Carica nuovo logo" : "Carica nuova immagine"}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={upload} data-testid={`brand-${kind}-input`} />
                </label>
                {version && version !== "default" && (
                    <button type="button" onClick={reset} disabled={busy} className="px-4 h-10 rounded-sm border border-lake-border text-sm">Ripristina originale</button>
                )}
            </div>
        </div>
    );
}

export default function AdminSettings() {
    const [s, setS] = useState(null);
    const [saving, setSaving] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
    const [pwdSaving, setPwdSaving] = useState(false);

    const changePassword = async () => {
        if (pwd.next.length < 10) { toast.error("La nuova password deve avere almeno 10 caratteri"); return; }
        if (pwd.next !== pwd.confirm) { toast.error("Le due password non coincidono"); return; }
        setPwdSaving(true);
        try {
            const r = await api.post("/admin/password", { current_password: pwd.current, new_password: pwd.next });
            if (r.data?.token) localStorage.setItem("lv_admin_token", r.data.token);
            toast.success("Password aggiornata");
            setPwd({ current: "", next: "", confirm: "" });
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Errore nel cambio password");
        } finally { setPwdSaving(false); }
    };

    useEffect(() => { api.get("/admin/settings").then((r) => setS(r.data)); }, []);
    const location = useLocation();
    useEffect(() => {
        if (!s || !location.hash) return;
        const el = document.getElementById(location.hash.slice(1));
        if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }, [s, location.hash]);

    if (!s) return <div className="p-4 sm:p-10 text-lake-ink/50 italic">Caricamento...</div>;
    const update = (patch) => setS({ ...s, ...patch });

    const save = async () => {
        setSaving(true);
        try { await api.put("/admin/settings", s); toast.success("Impostazioni salvate"); }
        catch (e) { const d = e?.response?.data?.detail; toast.error(typeof d === "string" ? `Non salvato: ${d}` : "Errore nel salvataggio"); }
        finally { setSaving(false); }
    };

    const syncIcal = async () => {
        setSyncing(true);
        try { const r = await api.post("/admin/ical/sync"); toast.success(`${r.data.imported} eventi importati`); }
        catch (e) { toast.error(e?.response?.data?.detail || "Errore sincronizzazione"); }
        finally { setSyncing(false); }
    };

    const addRate = () => {
        const rates = [...(s.seasonal_rates || []), { id: crypto.randomUUID(), name: "Nuovo periodo", start_date: "07-01", end_date: "08-31", price_per_night: 350, priority: 2 }];
        update({ seasonal_rates: rates });
    };
    const updateRate = (i, patch) => {
        const rates = [...s.seasonal_rates];
        rates[i] = { ...rates[i], ...patch };
        update({ seasonal_rates: rates });
    };
    const removeRate = (i) => {
        const rates = [...s.seasonal_rates]; rates.splice(i, 1); update({ seasonal_rates: rates });
    };

    const backendUrl = process.env.REACT_APP_BACKEND_URL;
    const exportUrl = `${backendUrl}/api/ical/export.ics`;

    return (
        <div className="p-4 sm:p-10 space-y-6 sm:space-y-10" data-testid="admin-settings-page">
            <div>
                <p className="overline">Impostazioni</p>
                <h1 className="font-display text-3xl sm:text-4xl text-lake-ink mt-2">Configurazione</h1>
            </div>

            <div className="bg-white border border-lake-border rounded-sm p-5 sm:p-8 grid md:grid-cols-2 gap-5">
                <div className="md:col-span-2"><p className="font-display text-xl text-lake-ink">Dati villa</p></div>
                <div><Label>Nome</Label><Input data-testid="s-villa-name" value={s.villa_name || ""} onChange={(e) => update({ villa_name: e.target.value })} /></div>
                <div><Label>Email contatto</Label><Input data-testid="s-villa-email" value={s.villa_email || ""} onChange={(e) => update({ villa_email: e.target.value })} /></div>
                <div><Label>Telefono</Label><Input data-testid="s-villa-phone" value={s.villa_phone || ""} onChange={(e) => update({ villa_phone: e.target.value })} /></div>
                <div><Label>Indirizzo</Label><Input data-testid="s-villa-address" value={s.villa_address || ""} onChange={(e) => update({ villa_address: e.target.value })} /></div>
                <div><Label>Lago / Località</Label><Input data-testid="s-villa-lake" value={s.villa_lake || ""} onChange={(e) => update({ villa_lake: e.target.value })} /></div>
                <div><Label>Codice CIN (Codice Identificativo Nazionale)</Label><Input data-testid="s-villa-cir" value={s.villa_cir || ""} onChange={(e) => update({ villa_cir: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>Descrizione</Label><Textarea rows={4} data-testid="s-villa-desc" value={s.villa_description || ""} onChange={(e) => update({ villa_description: e.target.value })} /></div>
            </div>

            <NotificationSettings s={s} update={update} />

            <div className="bg-white border border-lake-border rounded-sm p-5 sm:p-8 space-y-6" data-testid="s-brand">
                <div>
                    <p className="font-display text-xl text-lake-ink">Logo e anteprima</p>
                    <p className="text-sm text-lake-ink/60 mt-1">Le modifiche sono immediate. WhatsApp può impiegare qualche giorno ad aggiornare l'anteprima di un link già condiviso in passato.</p>
                </div>
                <div className="grid md:grid-cols-2 gap-8">
                    <BrandUploader kind="logo" version={s.logo_version} onChanged={(v) => update({ logo_version: v })} />
                    <BrandUploader kind="share" version={s.share_version} onChanged={(v) => update({ share_version: v })} />
                </div>
            </div>

            <div className="bg-white border border-lake-border rounded-sm p-5 sm:p-8 space-y-5" data-testid="s-booking-mode">
                <div>
                    <p className="font-display text-xl text-lake-ink">Modalità di prenotazione</p>
                    <p className="text-sm text-lake-ink/60 mt-1">Scegli come gli ospiti prenotano dal sito.</p>
                </div>
                <div className="grid md:grid-cols-2 gap-3">
                    {[
                        { v: "request", t: "Su richiesta", d: "L'ospite invia una richiesta, tu la accetti o rifiuti dal pannello. Se accetti riceve il link per pagare." },
                        { v: "instant", t: "Immediata", d: "L'ospite paga subito con Stripe e la prenotazione è confermata automaticamente." },
                    ].map((o) => (
                        <button type="button" key={o.v} onClick={() => update({ booking_mode: o.v })} data-testid={`mode-${o.v}`}
                            className={`text-left p-4 rounded-sm border-2 transition-all ${(s.booking_mode || "request") === o.v ? "border-lake-blue bg-lake-blue/5" : "border-lake-border hover:border-lake-border/70"}`}>
                            <p className="font-bold text-lake-ink">{o.t}</p>
                            <p className="text-sm text-lake-ink/65 mt-1">{o.d}</p>
                        </button>
                    ))}
                </div>
                {(s.booking_mode || "request") === "request" && (
                    <div className="grid md:grid-cols-2 gap-5">
                        <div>
                            <Label>Ore per rispondere a una richiesta (date bloccate)</Label>
                            <Input type="number" min={1} max={168} data-testid="s-hold-hours" value={s.request_hold_hours ?? 24} onChange={(e) => update({ request_hold_hours: parseInt(e.target.value || 0) })} />
                            <p className="text-xs text-lake-ink/50 mt-1">Scaduto il tempo senza risposta, la richiesta si chiude e le date si liberano (1-168 ore).</p>
                        </div>
                        <div>
                            <Label>Ore per pagare dopo l'accettazione</Label>
                            <Input type="number" min={1} max={24} data-testid="s-payment-hours" value={s.payment_link_hours ?? 24} onChange={(e) => update({ payment_link_hours: parseInt(e.target.value || 0) })} />
                            <p className="text-xs text-lake-ink/50 mt-1">Durata del link di pagamento Stripe (massimo 24 ore, limite di Stripe).</p>
                        </div>
                    </div>
                )}
            </div>

            <div className="bg-white border border-lake-border rounded-sm p-5 sm:p-8 grid md:grid-cols-2 gap-5" data-testid="s-legal">
                <div className="md:col-span-2">
                    <p className="font-display text-xl text-lake-ink">Dati legali (privacy e condizioni)</p>
                    <p className="text-sm text-lake-ink/60 mt-1">Compaiono nell'Informativa privacy, nelle Condizioni di prenotazione e nel footer. Il titolare è la persona o la società che gestisce l'affitto.</p>
                </div>
                <div><Label>Titolare (nome e cognome o ragione sociale)</Label><Input data-testid="s-legal-owner" value={s.legal_owner_name || ""} onChange={(e) => update({ legal_owner_name: e.target.value })} /></div>
                <div><Label>Codice fiscale o Partita IVA</Label><Input data-testid="s-legal-taxid" value={s.legal_owner_tax_id || ""} onChange={(e) => update({ legal_owner_tax_id: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>Indirizzo del titolare (residenza o sede)</Label><Input data-testid="s-legal-address" value={s.legal_owner_address || ""} onChange={(e) => update({ legal_owner_address: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>Imposta di soggiorno (testo mostrato agli ospiti, vuoto se non prevista)</Label><Textarea rows={2} data-testid="s-legal-tourist-tax" placeholder="Es.: Imposta di soggiorno di € X a persona per notte, da pagare in loco. Esenti i minori di 10 anni." value={s.tourist_tax_note || ""} onChange={(e) => update({ tourist_tax_note: e.target.value })} /></div>
            </div>

            <div id="ospiti" className="scroll-mt-20 bg-white border border-lake-border rounded-sm p-5 sm:p-8 grid md:grid-cols-2 gap-5" data-testid="s-guest-info">
                <div className="md:col-span-2">
                    <p className="font-display text-xl text-lake-ink">Informazioni per gli ospiti</p>
                    <p className="text-sm text-lake-ink/60 mt-1">Compaiono nei messaggi (conferma, istruzioni per l'arrivo, check-out, recensione). Se lasci un campo vuoto, la sua riga non compare.</p>
                </div>
                <div><Label>Check-in dalle</Label><Input type="time" data-testid="s-checkin" value={s.checkin_time || ""} onChange={(e) => update({ checkin_time: e.target.value })} /></div>
                <div><Label>Check-out entro le</Label><Input type="time" data-testid="s-checkout" value={s.checkout_time || ""} onChange={(e) => update({ checkout_time: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>Come arrivare</Label><Textarea rows={2} data-testid="s-directions" placeholder="Es.: dalla stazione di Anguillara sono 10 minuti a piedi…" value={s.arrival_directions || ""} onChange={(e) => update({ arrival_directions: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>Come entrare in casa</Label><Textarea rows={2} data-testid="s-entry" placeholder="Es.: le chiavi sono nella cassetta accanto al portone, codice…" value={s.entry_instructions || ""} onChange={(e) => update({ entry_instructions: e.target.value })} /></div>
                <div><Label>Parcheggio</Label><Input data-testid="s-parking" value={s.parking_info || ""} onChange={(e) => update({ parking_info: e.target.value })} /></div>
                <div><Label>Wi-Fi (rete e password)</Label><Input data-testid="s-wifi" value={s.wifi_info || ""} onChange={(e) => update({ wifi_info: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>Istruzioni per il check-out</Label><Textarea rows={2} data-testid="s-checkout-instructions" placeholder="Es.: lascia le chiavi sul tavolo e chiudi la porta…" value={s.checkout_instructions || ""} onChange={(e) => update({ checkout_instructions: e.target.value })} /></div>
                <div><Label>Modalità del saldo (se c'è un acconto)</Label><Input data-testid="s-balance" placeholder="Es.: in contanti all'arrivo" value={s.balance_payment_method || ""} onChange={(e) => update({ balance_payment_method: e.target.value })} /></div>
                <div><Label>Link della tua scheda Google (facoltativo)</Label><Input type="url" data-testid="s-review" placeholder="https://g.page/r/…/review" value={s.review_url || ""} onChange={(e) => update({ review_url: e.target.value })} /><p className="text-xs text-lake-ink/55 mt-1">Dopo aver lasciato la recensione sul sito, l'ospite vede il pulsante «Lasciala anche su Google».</p></div>
                <p className="md:col-span-2 text-xs text-lake-ink/55">Testi dei messaggi, orari degli invii automatici e firma si regolano in <a href="/admin/messages" className="underline">Messaggi automatici</a>.</p>
            </div>

            <div className="bg-white border border-lake-border rounded-sm p-5 sm:p-8 grid md:grid-cols-3 gap-5">
                <div className="md:col-span-3"><p className="font-display text-xl text-lake-ink">Tariffe e politiche</p></div>
                <div><Label>Prezzo notte base (€)</Label><Input data-testid="s-price" type="number" value={s.default_price_per_night} onChange={(e) => update({ default_price_per_night: parseFloat(e.target.value || 0) })} /></div>
                <div><Label>% Acconto</Label><Input data-testid="s-deposit" type="number" value={s.deposit_percent} onChange={(e) => update({ deposit_percent: parseFloat(e.target.value || 0) })} /></div>
                <div>
                    <Label>% Sconto Tariffa Non Rimborsabile</Label>
                    <Input 
                        data-testid="s-non-refundable-discount" 
                        type="number" 
                        step="0.1"
                        value={s.non_refundable_discount_percent ?? 5} 
                        onChange={(e) => update({ non_refundable_discount_percent: parseFloat(e.target.value || 0) })} 
                    />
                    <p className="text-xs text-lake-ink/60 mt-1">
                        Sconto applicato alla tariffa non rimborsabile. Esempio: con 5% di sconto, una notte a €100 diventa €95.
                    </p>
                </div>
            </div>

            <div className="bg-white border border-lake-border rounded-sm p-8">
                <div className="flex items-center justify-between">
                    <div><p className="font-display text-xl text-lake-ink">Tariffe stagionali</p><p className="text-xs text-lake-ink/60 mt-1">Formato date: MM-DD (ricorrente) oppure YYYY-MM-DD (unica). Priorità più alta vince sulle sovrapposizioni.</p></div>
                    <button onClick={addRate} data-testid="add-rate-btn" className="px-4 py-2 rounded-sm border border-lake-border text-sm flex items-center gap-2"><Plus size={14} /> Aggiungi periodo</button>
                </div>
                <div className="mt-6 space-y-3">
                    {(s.seasonal_rates || []).map((r, i) => (
                        <div key={r.id || i} className="grid grid-cols-2 md:grid-cols-6 gap-3 items-end p-3 md:p-0 border md:border-0 border-lake-border rounded-sm" data-testid={`rate-row-${i}`}>
                            <div className="col-span-2 md:col-span-1"><Label>Nome</Label><Input value={r.name} onChange={(e) => updateRate(i, { name: e.target.value })} /></div>
                            <div><Label>Inizio</Label><Input placeholder="MM-DD" value={r.start_date} onChange={(e) => updateRate(i, { start_date: e.target.value })} /></div>
                            <div><Label>Fine</Label><Input placeholder="MM-DD" value={r.end_date} onChange={(e) => updateRate(i, { end_date: e.target.value })} /></div>
                            <div><Label>Prezzo/notte €</Label><Input type="number" value={r.price_per_night} onChange={(e) => updateRate(i, { price_per_night: parseFloat(e.target.value || 0) })} /></div>
                            <div><Label>Priorità</Label><Input type="number" value={r.priority} onChange={(e) => updateRate(i, { priority: parseInt(e.target.value || 1) })} /></div>
                            <button onClick={() => removeRate(i)} data-testid={`delete-rate-${i}`} aria-label="Elimina periodo" className="h-10 flex items-center justify-center gap-2 text-sm text-red-500 border md:border-0 border-red-200 hover:bg-red-50 rounded-sm"><Trash2 size={16} /><span className="md:hidden">Elimina</span></button>
                        </div>
                    ))}
                    {(!s.seasonal_rates || s.seasonal_rates.length === 0) && <p className="text-sm text-lake-ink/60">Nessuna tariffa stagionale definita (verrà applicato il prezzo base).</p>}
                </div>
            </div>

            <div id="ical" className="scroll-mt-20 bg-white border border-lake-border rounded-sm p-5 sm:p-8 space-y-5">
                <p className="font-display text-xl text-lake-ink">Calendari Airbnb e Booking.com (iCal)</p>
                {(s.last_ical_sync_errors || []).length > 0 && (
                    <p className="text-sm text-amber-800 bg-amber-50 border border-amber-100 rounded-sm p-3" data-testid="ical-errors">
                        Ultima sincronizzazione con problemi: {s.last_ical_sync_errors.join(", ")}. Controlla che i link siano corretti.
                    </p>
                )}
                <div><Label>Link iCal di Airbnb</Label><Input data-testid="s-ical-airbnb" placeholder="https://www.airbnb.com/calendar/ical/..." value={s.ical_airbnb_url || ""} onChange={(e) => update({ ical_airbnb_url: e.target.value })} /></div>
                <div><Label>Link iCal di Booking.com</Label><Input data-testid="s-ical-booking" placeholder="https://ical.booking.com/v1/export?t=..." value={s.ical_booking_url || ""} onChange={(e) => update({ ical_booking_url: e.target.value })} /></div>
                <div>
                    <Label>URL iCal del sito (da condividere con Airbnb/Booking)</Label>
                    <div className="flex gap-2 mt-1">
                        <Input readOnly value={exportUrl} data-testid="s-ical-export" />
                        <button onClick={() => { navigator.clipboard.writeText(exportUrl); toast.success("Copiato"); }} className="px-4 py-2 rounded-sm border border-lake-border text-sm">Copia</button>
                    </div>
                </div>
                <button onClick={syncIcal} disabled={syncing} data-testid="sync-ical-btn" className="px-5 py-2.5 rounded-sm bg-lake-sand text-lake-ink text-sm disabled:opacity-50">
                    {syncing ? "Sincronizzazione..." : "Sincronizza ora (importa blocchi)"}
                </button>
                {s.last_ical_sync_at && (
                    <p className="text-xs text-lake-ink/60" data-testid="last-sync-info">
                        Ultima sincronizzazione automatica: {fmtItDateTime(s.last_ical_sync_at)} · {s.last_ical_sync_count || 0} eventi importati
                    </p>
                )}
                <p className="text-xs text-lake-ink/60">Sincronizzazione automatica ogni 6 ore quando almeno un URL è configurato.</p>
            </div>

            <div className="bg-white border border-lake-border rounded-sm p-5 sm:p-8 space-y-5" data-testid="settings-last-minute">
                <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-lake-blue" strokeWidth={1.5} />
                    <p className="font-display text-xl text-lake-ink">Banner Last Minute</p>
                </div>
                <p className="text-xs text-lake-ink/60">Mostra in homepage le date libere nei prossimi giorni con uno sconto. Aiuta a riempire la bassa stagione.</p>
                <div className="flex items-center gap-3">
                    <Switch
                        data-testid="s-lm-enabled"
                        checked={!!s.last_minute_enabled}
                        onCheckedChange={(v) => update({ last_minute_enabled: v })}
                    />
                    <Label className="cursor-pointer" onClick={() => update({ last_minute_enabled: !s.last_minute_enabled })}>
                        {s.last_minute_enabled ? "Attivo in homepage" : "Disattivato"}
                    </Label>
                </div>
                <div className="grid md:grid-cols-3 gap-5">
                    <div><Label>Sconto % visualizzato</Label><Input data-testid="s-lm-discount" type="number" value={s.last_minute_discount_percent ?? 15} onChange={(e) => update({ last_minute_discount_percent: parseFloat(e.target.value || 0) })} /></div>
                    <div><Label>Finestra (giorni)</Label><Input data-testid="s-lm-window" type="number" value={s.last_minute_window_days ?? 14} onChange={(e) => update({ last_minute_window_days: parseInt(e.target.value || 0) })} /></div>
                </div>
                <div><Label>Titolo banner</Label><Input data-testid="s-lm-title" value={s.last_minute_title || ""} onChange={(e) => update({ last_minute_title: e.target.value })} /></div>
                <div><Label>Sottotitolo</Label><Input data-testid="s-lm-subtitle" value={s.last_minute_subtitle || ""} onChange={(e) => update({ last_minute_subtitle: e.target.value })} /></div>
            </div>

            <BackupSettings s={s} update={update} onSent={() => api.get("/admin/settings").then((r) => setS((cur) => ({
                ...cur, last_backup_email_at: r.data.last_backup_email_at, last_backup_error: r.data.last_backup_error, last_backup_size: r.data.last_backup_size,
            })))} />

            <div className="bg-white border border-lake-border rounded-sm p-5 sm:p-8 space-y-3" data-testid="settings-stripe-webhook">
                <div className="flex items-center gap-2">
                    <Webhook className="w-5 h-5 text-lake-blue" strokeWidth={1.5} />
                    <p className="font-display text-xl text-lake-ink">Stripe Webhook</p>
                </div>
                <p className="text-sm text-lake-ink/65 leading-relaxed">
                    Per ricevere automaticamente le conferme di pagamento (anche per metodi asincroni come SEPA o bonifici), configura un webhook nella tua dashboard Stripe puntando a:
                </p>
                <div className="flex gap-2">
                    <Input readOnly value={`${backendUrl}/api/webhook/stripe`} data-testid="s-stripe-webhook-url" />
                    <button
                        onClick={() => { navigator.clipboard.writeText(`${backendUrl}/api/webhook/stripe`); toast.success("Copiato"); }}
                        className="px-4 py-2 rounded-sm border border-lake-border text-sm"
                    >Copia</button>
                </div>
                <p className="text-xs text-lake-ink/60 leading-relaxed">
                    Eventi da abilitare: <code className="bg-lake-cream px-1.5 py-0.5 rounded-sm">checkout.session.completed</code>, <code className="bg-lake-cream px-1.5 py-0.5 rounded-sm">checkout.session.async_payment_succeeded</code>, <code className="bg-lake-cream px-1.5 py-0.5 rounded-sm">checkout.session.expired</code>.
                    Una volta creato, copia il <strong>Signing secret</strong> (whsec_...) e impostalo nelle variabili del servizio backend su Railway come <code className="bg-lake-cream px-1.5 py-0.5 rounded-sm">STRIPE_WEBHOOK_SECRET</code>. Senza il secret il webhook rifiuta le richieste e le conferme arrivano solo tramite la verifica dalla pagina di ritorno.
                </p>
            </div>

            <div className="sticky admin-sticky-bottom z-20 -mx-4 sm:mx-0 px-4 sm:px-0 py-3 bg-lake-cream/95 backdrop-blur border-t sm:border-0 border-lake-border">
                <button onClick={save} disabled={saving} data-testid="save-settings-btn" className="w-full sm:w-auto px-8 py-3.5 rounded-sm bg-lake-blue text-white text-sm shadow-sm disabled:opacity-50">
                    {saving ? "Salvataggio..." : "Salva impostazioni"}
                </button>
            </div>

            <div className="scroll-mt-20 bg-white border border-lake-border rounded-sm p-5 sm:p-8 grid md:grid-cols-3 gap-5" id="password" data-testid="settings-password">
                <div className="md:col-span-3">
                    <div className="flex items-center gap-2">
                        <KeyRound className="w-5 h-5 text-lake-blue" strokeWidth={1.5} />
                        <p className="font-display text-xl text-lake-ink">Password di accesso del proprietario</p>
                    </div>
                    <p className="text-sm text-lake-ink/70 mt-2 leading-relaxed">
                        È la password con cui entri in questo pannello di gestione
                        {localStorage.getItem("lv_admin_email") ? <> (email di accesso: <strong>{localStorage.getItem("lv_admin_email")}</strong>)</> : null}.
                        Non è la password della tua casella email. Al primo accesso cambiala con una che conosci solo tu.
                    </p>
                    <p className="text-xs text-lake-ink/55 mt-1">Minimo 10 caratteri. Dopo il cambio, gli accessi aperti su altri dispositivi vengono chiusi.</p>
                </div>
                <div><Label>Password attuale</Label><Input type="password" autoComplete="current-password" value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} /></div>
                <div><Label>Nuova password</Label><Input type="password" autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} /></div>
                <div><Label>Ripeti nuova password</Label><Input type="password" autoComplete="new-password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} /></div>
                <div className="md:col-span-3">
                    <button onClick={changePassword} disabled={pwdSaving || !pwd.current || !pwd.next} data-testid="change-password-btn" className="px-6 py-3 rounded-sm border border-lake-blue text-lake-blue text-sm disabled:opacity-50">
                        {pwdSaving ? "Aggiornamento..." : "Cambia password di accesso"}
                    </button>
                </div>
            </div>
        </div>
    );
}
