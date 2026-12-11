import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Mail, RotateCw } from "lucide-react";
import { api } from "../../lib/api";
import { emailStatus, TONE_CLASS } from "../../lib/whatsapp";

const TITLES = {
    richiesta_ricevuta: "Richiesta ricevuta", richiesta_accettata: "Richiesta accettata", richiesta_rifiutata: "Richiesta non accettata",
    richiesta_scaduta: "Richiesta scaduta", pagamento_scaduto: "Pagamento non completato", prenotazione_confermata: "Conferma",
    prenotazione_modificata: "Modifica", prenotazione_cancellata: "Cancellazione", promemoria_saldo: "Promemoria saldo", saldo_richiesto: "Link del saldo", saldo_ricevuto: "Saldo ricevuto",
    istruzioni_arrivo: "Istruzioni per l'arrivo", grazie_recensione: "Grazie e recensione",
    gestore_nuova_richiesta: "Avviso a te: nuova richiesta", gestore_pagamento_ricevuto: "Avviso a te: pagamento",
    gestore_saldo_ricevuto: "Avviso a te: saldo ricevuto", gestore_saldo_non_pagato: "Avviso a te: saldo non pagato",
};

/** Nella scheda prenotazione: ultima email di ogni tipo, con lo stato e «Rimanda l'email». */
export default function BookingEmails({ bookingId }) {
    const [rows, setRows] = useState(null);
    const [busy, setBusy] = useState(null);
    const load = () => api.get(`/admin/email/booking/${encodeURIComponent(bookingId)}`).then((r) => setRows(r.data)).catch(() => setRows([]));
    useEffect(() => { if (bookingId) load(); }, [bookingId]); // eslint-disable-line react-hooks/exhaustive-deps

    const resend = async (rec) => {
        setBusy(rec.id);
        try {
            const r = await api.post(`/admin/email/${rec.id}/resend`);
            const st = emailStatus(r.data.email);
            r.data.ok ? toast.success("Email rimandata") : toast.error(st.text);
            load();
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Impossibile rimandare l'email");
        } finally { setBusy(null); }
    };

    if (!rows || !rows.length) return null;
    return (
        <div className="space-y-2" data-testid="booking-emails">
            <p className="text-[10px] uppercase text-slate-400 font-bold flex items-center gap-1"><Mail className="w-3 h-3" /> Email</p>
            {rows.map((rec) => {
                const st = emailStatus(rec);
                return (
                    <div key={rec.id} className={`flex items-start justify-between gap-2 border rounded-sm px-3 py-2 text-xs ${TONE_CLASS[st.tone]}`}>
                        <div className="min-w-0">
                            <p className="font-semibold">{TITLES[rec.key] || rec.subject}</p>
                            <p>{st.text}</p>
                            {!rec.can_resend && rec.resend_problem && st.tone !== "ok" && <p className="opacity-70 mt-0.5">{rec.resend_problem}</p>}
                        </div>
                        {rec.can_resend && (
                            <button onClick={() => resend(rec)} disabled={busy === rec.id} className="shrink-0 flex items-center gap-1 font-semibold underline disabled:opacity-50" data-testid="email-resend">
                                <RotateCw className="w-3 h-3" /> {busy === rec.id ? "Invio…" : "Rimanda"}
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
