import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Mail, Send, FlaskConical, Plus, X, Eye, PenLine } from "lucide-react";
import { api } from "../../lib/api";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";

// etichette leggibili dei dati che si possono inserire nel testo
const VAR_LABELS = {
    nome: "nome", nome_completo: "nome e cognome", data_arrivo: "data di arrivo", data_partenza: "data di partenza",
    notti: "notti", telefono: "telefono della casa", indirizzo: "indirizzo", link_sito: "link del sito",
    link_prenota: "link per prenotare", firma: "firma",
};
const LINK_CHOICES = [["link_prenota", "Pagina di prenotazione"], ["link_sito", "Home del sito"], ["altro", "Un altro link"]];

/**
 * Scheda «Scrivi email»: stessa carta intestata di tutte le email del sito.
 * kind: "booking" (scheda prenotazione) | "message" (risposta dall'Inbox) | "marketing" (iscritti scelti in `recipients`).
 * Senza `inline` si apre in una finestra (open/onClose).
 */
export default function EmailComposer({ kind, id, recipients = [], previewName, initial, inline = false, open = true, onClose, onSent }) {
    const [ctx, setCtx] = useState(null);
    const [key, setKey] = useState("");
    const [subject, setSubject] = useState("");
    const [body, setBody] = useState("");
    const [button, setButton] = useState(null);       // {label, url} o null
    const [linkChoice, setLinkChoice] = useState("link_prenota");
    const [html, setHtml] = useState("");
    const [busy, setBusy] = useState("");
    const [tab, setTab] = useState("write");          // telefono: «Scrivi» / «Anteprima»
    const bodyRef = useRef(null);

    const choiceFor = (url, links) => (Object.entries(links || {}).find(([, u]) => u === url)?.[0] || (url ? "altro" : "link_prenota"));

    const load = async (k) => {
        try {
            const r = await api.post("/admin/email/compose/start", { kind, id, key: k || undefined });
            setCtx(r.data);
            setKey(k || "");
            setSubject(r.data.subject);
            setBody(r.data.body);
            setButton(r.data.button);
            setLinkChoice(choiceFor(r.data.button?.url, r.data.links));
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Impossibile preparare l'email");
            onClose && onClose();
        }
    };
    useEffect(() => {
        if (!open) return;
        if (initial) {
            api.post("/admin/email/compose/start", { kind, id }).then((r) => {
                setCtx(r.data); setKey(initial.key || ""); setSubject(initial.subject || ""); setBody(initial.body || "");
                setButton(initial.button || null); setLinkChoice(choiceFor(initial.button?.url, r.data.links));
            }).catch(() => toast.error("Impossibile preparare l'email"));
        } else load();
    }, [open, kind, id, initial]); // eslint-disable-line react-hooks/exhaustive-deps

    const draft = () => ({ kind, id, key: key || undefined, subject, body, button: button && button.label && button.url ? button : undefined });

    // anteprima dal vivo (poco dopo l'ultima modifica)
    useEffect(() => {
        if (!ctx || !subject.trim() || !body.trim()) { setHtml(""); return undefined; }
        const t = setTimeout(() => {
            api.post("/admin/email/compose/preview", { ...draft(), preview_name: previewName })
                .then((r) => setHtml(r.data.html)).catch(() => {});
        }, 450);
        return () => clearTimeout(t);
    }, [ctx, subject, body, button, previewName]); // eslint-disable-line react-hooks/exhaustive-deps

    const insertVar = (v) => {
        const el = bodyRef.current;
        const token = `{${v}}`;
        if (!el) { setBody((b) => b + token); return; }
        const start = el.selectionStart ?? body.length, end = el.selectionEnd ?? body.length;
        const next = body.slice(0, start) + token + body.slice(end);
        setBody(next);
        requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + token.length, start + token.length); });
    };

    const setLink = (choice) => {
        setLinkChoice(choice);
        setButton((b) => ({ label: b?.label || "Prenota ora", url: choice === "altro" ? "" : ctx.links[choice] }));
    };

    const test = async () => {
        setBusy("test");
        try {
            const r = await api.post("/admin/email/compose/test", { ...draft(), preview_name: previewName });
            if (r.data.ok) toast.success(`Prova inviata a ${r.data.to}`);
            else toast.error(`Prova non partita: ${r.data.reason}`);
        } catch (e) { toast.error(e?.response?.data?.detail || "Prova non inviata"); }
        finally { setBusy(""); }
    };

    const send = async () => {
        if (kind === "marketing") {
            if (!recipients.length) return toast.error("Seleziona almeno un destinatario");
            if (!window.confirm(`Inviare questa email a ${recipients.length === 1 ? recipients[0] : `${recipients.length} iscritti`}?`)) return;
        }
        setBusy("send");
        try {
            if (kind === "marketing") {
                const r = await api.post("/admin/marketing/send", { ...draft(), recipients: [...recipients] });
                if (r.data.failed) toast.warning(`Inviate ${r.data.sent} su ${r.data.total}. ${r.data.errors?.[0] || ""}`);
                else toast.success(`Email inviata a ${r.data.sent} ${r.data.sent === 1 ? "iscritto" : "iscritti"}`);
                if (r.data.skipped) toast.info(`${r.data.skipped} indirizzi esclusi perché non iscritti o disiscritti.`);
                onSent && onSent(r.data);
            } else {
                const r = await api.post("/admin/email/compose/send", draft());
                toast.success(`Email inviata a ${ctx.to}`);
                onSent && onSent(r.data);
                onClose && onClose();
            }
        } catch (e) { toast.error(e?.response?.data?.detail || "Email non inviata"); }
        finally { setBusy(""); }
    };

    const groups = ctx ? [...new Set(ctx.templates.map((t) => t.group))] : [];
    const canSend = ctx && subject.trim() && body.trim() && (kind === "marketing" ? recipients.length > 0 : !!ctx.to)
        && (!button || (button.label?.trim() && /^https?:\/\/\S+$/.test(button.url || "")));

    const editor = !ctx ? <p className="text-sm text-lake-ink/60 py-6">Preparazione…</p> : (
        <div className="grid lg:grid-cols-2 gap-5" data-testid="email-composer">
            {/* telefono: scegli tra scrivere e vedere l'anteprima */}
            <div className="lg:hidden col-span-full inline-flex rounded-xl border border-lake-border bg-white p-1 w-full">
                {[["write", "Scrivi", PenLine], ["preview", "Anteprima", Eye]].map(([k, l, I]) => (
                    <button key={k} type="button" onClick={() => setTab(k)}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-sm rounded-lg ${tab === k ? "bg-lake-blue text-white" : "text-lake-ink"}`}>
                        <I size={15} /> {l}
                    </button>
                ))}
            </div>

            <div className={`space-y-4 min-w-0 ${tab === "write" ? "" : "hidden lg:block"}`}>
                {kind !== "marketing" && (
                    <p className="text-sm text-lake-ink/70">A <strong className="text-lake-ink">{ctx.name || "ospite"}</strong>{" "}
                        {ctx.to ? <span className="text-lake-ink/55">· {ctx.to}</span> : <span className="text-rose-600">· nessun indirizzo email</span>}</p>
                )}
                <div>
                    <Label htmlFor="ec-template" className="text-xs font-semibold text-lake-ink/70">Modello</Label>
                    <select id="ec-template" value={key} onChange={(e) => load(e.target.value)} data-testid="ec-template"
                            className="mt-1 w-full h-11 rounded-xl border border-input bg-white px-3 text-sm">
                        <option value="">Testo libero</option>
                        {groups.map((g) => (
                            <optgroup key={g} label={g}>
                                {ctx.templates.filter((t) => t.group === g).map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}
                            </optgroup>
                        ))}
                    </select>
                </div>
                <div>
                    <Label htmlFor="ec-subject" className="text-xs font-semibold text-lake-ink/70">Oggetto</Label>
                    <Input id="ec-subject" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} className="mt-1 h-11" data-testid="ec-subject" />
                </div>
                <div>
                    <Label htmlFor="ec-body" className="text-xs font-semibold text-lake-ink/70">Testo</Label>
                    <Textarea id="ec-body" ref={bodyRef} rows={11} maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)}
                              className="mt-1 leading-relaxed" data-testid="ec-body" />
                    <p className="text-[11px] text-lake-ink/50 mt-1">Scrivi normalmente: vai a capo con Invio, lascia una riga vuota tra i paragrafi. I link diventano cliccabili da soli.</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                        {(ctx.variables || []).map((v) => (
                            <button key={v} type="button" onClick={() => insertVar(v)} title={`Inserisci {${v}}`}
                                    className="text-xs rounded-full border border-dashed border-lake-blue/50 bg-lake-blue/5 text-lake-blue-dark px-2.5 py-1 hover:bg-lake-blue/10">
                                + {VAR_LABELS[v] || v}
                            </button>
                        ))}
                    </div>
                    {kind === "marketing" && <p className="text-[11px] text-lake-ink/50 mt-1.5">{"{nome}"} diventa il nome di ogni iscritto; se non lo conosciamo, «Ciao {"{nome}"},» diventa «Ciao,».</p>}
                </div>

                <div className="rounded-2xl border border-lake-border p-3 space-y-3">
                    {!button ? (
                        <button type="button" onClick={() => setLink("link_prenota")} className="text-sm font-semibold text-lake-blue inline-flex items-center gap-1.5" data-testid="ec-add-button">
                            <Plus size={15} /> Aggiungi un pulsante (facoltativo)
                        </button>
                    ) : (
                        <>
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-lake-ink/70">Pulsante</span>
                                <button type="button" onClick={() => setButton(null)} className="text-xs text-rose-600 inline-flex items-center gap-1"><X size={13} /> Togli</button>
                            </div>
                            <div className="grid sm:grid-cols-2 gap-2">
                                <Input value={button.label} maxLength={60} placeholder="Testo del pulsante" onChange={(e) => setButton({ ...button, label: e.target.value })} aria-label="Testo del pulsante" />
                                <select value={linkChoice} onChange={(e) => setLink(e.target.value)} aria-label="Dove porta il pulsante"
                                        className="h-10 rounded-xl border border-input bg-white px-3 text-sm">
                                    {LINK_CHOICES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                                </select>
                            </div>
                            {linkChoice === "altro" && (
                                <Input value={button.url} placeholder="https://…" onChange={(e) => setButton({ ...button, url: e.target.value.trim() })} aria-label="Link del pulsante" />
                            )}
                        </>
                    )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                    <Button type="button" variant="outline" onClick={test} disabled={!(subject.trim() && body.trim()) || !!busy} data-testid="ec-test">
                        <FlaskConical className="w-4 h-4 mr-1.5" /> {busy === "test" ? "Invio…" : "Mandala a me per prova"}
                    </Button>
                    <Button type="button" onClick={send} disabled={!canSend || !!busy} className="bg-lake-blue hover:bg-lake-blue-dark text-white sm:ml-auto" data-testid="ec-send">
                        <Send className="w-4 h-4 mr-1.5" />
                        {busy === "send" ? "Invio…" : kind === "marketing"
                            ? (recipients.length ? `Invia a ${recipients.length} ${recipients.length === 1 ? "iscritto" : "iscritti"}` : "Scegli i destinatari")
                            : "Invia"}
                    </Button>
                </div>
            </div>

            <div className={`min-w-0 ${tab === "preview" ? "" : "hidden lg:block"}`}>
                <p className="text-xs font-semibold text-lake-ink/70 mb-1">Anteprima: così arriva{kind === "marketing" && previewName ? ` a ${previewName}` : ""}</p>
                <div className="rounded-2xl overflow-hidden border border-lake-border bg-[#EEF4F7]">
                    {html ? <iframe title="Anteprima dell'email" srcDoc={html} className="w-full h-[560px] border-0" data-testid="ec-preview" sandbox="" />
                        : <p className="p-10 text-center text-sm text-lake-ink/50">Scrivi oggetto e testo per vedere l'anteprima.</p>}
                </div>
            </div>
        </div>
    );

    if (inline) return editor;
    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose && onClose()}>
            <DialogContent className="sm:max-w-5xl max-h-[92dvh] overflow-y-auto" data-testid="email-composer-dialog">
                <DialogHeader>
                    <DialogTitle className="text-xl font-display text-lake-ink flex items-center gap-2"><Mail className="w-5 h-5 text-lake-blue" /> Scrivi email</DialogTitle>
                    <DialogDescription>Scegli un modello o scrivi liberamente: l'email arriva con il logo e i colori del sito.</DialogDescription>
                </DialogHeader>
                {editor}
            </DialogContent>
        </Dialog>
    );
}
