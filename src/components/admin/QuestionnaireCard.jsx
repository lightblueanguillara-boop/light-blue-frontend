// TEMPORANEO: risposte del questionario del proprietario (public/questionario.htm). Da eliminare quando è completo.
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ClipboardList, Copy } from "lucide-react";
import { Button } from "../ui/button";
import { fmtItDateTime } from "../../lib/date";
import { api } from "../../lib/api";

const DIRECT = {
    legal_owner_name: "Titolare", legal_owner_tax_id: "Codice fiscale o Partita IVA", legal_owner_address: "Indirizzo del titolare",
    checkin_time: "Check-in dalle", checkout_time: "Check-out entro le", arrival_directions: "Come arrivare",
    entry_instructions: "Come entrare in casa", parking_info: "Parcheggio", wifi_info: "Wi-Fi",
    checkout_instructions: "Istruzioni per il check-out",
};

/** Dalle risposte alle impostazioni: [{ field, label, value, patch }]. Quello che non si può tradurre resta fuori. */
export function toSettings(answers) {
    const A = Object.fromEntries(answers.map((x) => [x.k, (x.a || "").trim()]));
    const out = [];
    const add = (field, label, value, patch) => out.push({ field, label, value, patch: patch || { [field]: value } });
    for (const [k, label] of Object.entries(DIRECT)) if (A[k]) add(k, label, A[k]);
    if (A.tassa === "Sì" && A.tassa_importo) {
        add("tourist_tax_note", "Imposta di soggiorno",
            `Imposta di soggiorno: ${A.tassa_importo} a persona per notte, da pagare in struttura.${A.tassa_esenti ? ` ${A.tassa_esenti}` : ""}`);
    } else if (A.tassa === "No") add("tourist_tax_note", "Imposta di soggiorno", "Non è prevista un'imposta di soggiorno.");
    return out;
}

const USED = [...Object.keys(DIRECT)];
const shown = (v) => (v === true ? "acceso" : v === false ? "spento" : v === "" || v == null ? "vuoto" : String(v));

export default function QuestionnaireCard({ settings, onApplied }) {
    const [d, setD] = useState(null);
    const [off, setOff] = useState({});
    const [busy, setBusy] = useState(false);
    const [sure, setSure] = useState(false);
    useEffect(() => { api.get("/admin/questionnaire").then((r) => setD(r.data)).catch(() => {}); }, []);
    if (!d) return null;

    const rows = toSettings(d.answers);
    const same = (r) => Object.entries(r.patch).every(([k, v]) => (settings[k] ?? "") === v);
    const todo = rows.filter((r) => !same(r));
    const chosen = todo.filter((r) => !off[r.field]);
    const byHand = d.answers.filter((x) => x.a && !USED.includes(x.k) && !(x.k.startsWith("tassa") && rows.some((r) => r.field === "tourist_tax_note")));
    const missing = d.answers.filter((x) => !x.a);

    const create = async () => { try { setD((await api.post("/admin/questionnaire")).data); } catch { toast.error("Link non creato"); } };
    const copy = async () => { try { await navigator.clipboard.writeText(d.link); toast.success("Link copiato"); } catch { toast.error("Tieni premuto sul link per copiarlo"); } };
    const apply = async () => {
        setBusy(true);
        const failed = [];
        const done = {};
        for (const r of chosen) {     // uno alla volta: se una risposta non va bene, le altre entrano lo stesso
            try { await api.put("/admin/settings", r.patch); Object.assign(done, r.patch); } catch { failed.push(r.label); }
        }
        onApplied(done);
        setBusy(false);
        if (failed.length) toast.error(`Da inserire a mano: ${failed.join(", ")}`); else toast.success("Risposte inserite nel sito");
    };
    const close = async () => {
        if (!sure) { setSure(true); setTimeout(() => setSure(false), 5000); return; }
        try { await api.delete("/admin/questionnaire"); setD({ link: null, answers: [] }); setSure(false); toast.success("Risposte cancellate, link spento"); } catch { toast.error("Non riuscito"); }
    };

    return (
        <div id="questionario" className="scroll-mt-20 bg-white border border-lake-border rounded-sm p-5 sm:p-8 space-y-5" data-testid="questionnaire-card">
            <div className="flex items-center gap-2"><ClipboardList className="w-5 h-5 text-lake-blue" strokeWidth={1.5} /><p className="font-display text-xl text-lake-ink">Questionario del proprietario</p></div>
            {!d.link ? (
                <><p className="text-sm text-lake-ink/65">Crea un link personale da mandare al proprietario: compila le informazioni che mancano e le ritrovi qui, pronte da inserire.</p>
                    <Button onClick={create} data-testid="q-create">Crea il link</Button></>
            ) : (
                <div className="space-y-2">
                    <p className="text-sm text-lake-ink/65">Link personale: mandalo solo al proprietario.</p>
                    <p className="text-sm break-all rounded-sm border border-lake-border p-3" data-testid="q-link">{d.link}</p>
                    <Button variant="outline" onClick={copy}><Copy className="w-4 h-4 mr-2" />Copia il link</Button>
                </div>
            )}
            {d.link && !d.sent_at && <p className="text-sm text-lake-ink/65" data-testid="q-wait">Non ha ancora inviato le risposte.</p>}
            {d.sent_at && (
                <>
                    <p className="text-sm text-lake-ink">Risposte ricevute {fmtItDateTime(d.sent_at)}.</p>
                    {todo.length > 0 ? (
                        <div className="space-y-2">
                            <p className="font-semibold text-lake-ink">Da inserire nel sito</p>
                            {todo.map((r) => (
                                <label key={r.field} className="flex gap-3 rounded-sm border border-lake-border p-3 text-sm cursor-pointer" data-testid={`q-row-${r.field}`}>
                                    <input type="checkbox" className="mt-1 w-4 h-4 shrink-0" checked={!off[r.field]} onChange={(e) => setOff({ ...off, [r.field]: !e.target.checked })} />
                                    <span className="min-w-0 break-words"><strong>{r.label}:</strong> <span className="whitespace-pre-line">{String(r.value)}</span>
                                        <span className="block text-lake-ink/60">Adesso: {shown(settings[r.field])}</span></span>
                                </label>
                            ))}
                            <Button onClick={apply} disabled={busy || !chosen.length} data-testid="q-apply">{busy ? "Inserisco…" : `Inserisci nel sito (${chosen.length})`}</Button>
                        </div>
                    ) : <p className="text-sm text-emerald-700" data-testid="q-done">Le risposte utilizzabili sono già tutte nel sito.</p>}
                    {byHand.length > 0 && <div className="text-sm space-y-2" data-testid="q-hand"><p className="font-semibold">Da leggere e gestire a mano</p>
                        {byHand.map((x) => <p key={x.k} className="break-words whitespace-pre-line"><span className="text-lake-ink/60">{x.q}</span>{"\n"}{x.a}</p>)}</div>}
                    {missing.length > 0 && <div className="text-sm" data-testid="q-missing"><p className="font-semibold">Senza risposta</p><ul className="list-disc pl-5 text-lake-ink/70">{missing.map((x) => <li key={x.k}>{x.q}</li>)}</ul></div>}
                </>
            )}
            {d.link && <Button variant="ghost" onClick={close} data-testid="q-close">{sure ? "Sicuro? Premi di nuovo" : "Cancella le risposte e spegni il link"}</Button>}
        </div>
    );
}
