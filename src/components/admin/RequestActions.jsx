import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../../lib/api";
import { fmtItDate } from "../../lib/date";
import WhatsAppDialog from "./WhatsAppDialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";

/**
 * Azioni sulle richieste di prenotazione (accetta, rifiuta, messaggio WhatsApp),
 * condivise tra la pagina Prenotazioni e il Calendario.
 *
 *   const actions = useRequestActions(load);
 *   actions.askApprove(b); actions.askReject(b); actions.openWhatsapp(b);
 *   ...{actions.dialogs}
 */
export function useRequestActions(onChange) {
    const [decision, setDecision] = useState(null); // { type: "approve" | "reject", booking }
    const [rejectReason, setRejectReason] = useState("");
    const [deciding, setDeciding] = useState(false);
    const [waBooking, setWaBooking] = useState(null);
    const navigate = useNavigate();
    const load = () => onChange && onChange();

    const decide = async () => {
        if (!decision) return;
        setDeciding(true);
        try {
            const { type, booking } = decision;
            const r = type === "approve"
                ? await api.post(`/admin/bookings/${booking.id}/approve`)
                : await api.post(`/admin/bookings/${booking.id}/reject`, { reason: rejectReason });
            const what = type === "approve" ? "Richiesta accettata" : "Richiesta rifiutata";
            const mail = r.data.email_sent ? "email inviata all'ospite" : "email NON inviata (vedi Registro email)";
            setDecision(null);
            setRejectReason("");
            load();
            if (r.data.whatsapp_id) {
                // procedura a passi: si va subito alla coda con il messaggio da mandare evidenziato
                toast.success(`${what}: ${mail}. Ora manda il WhatsApp.`);
                window.dispatchEvent(new Event("wa-count-changed"));
                navigate(`/admin/whatsapp?highlight=${r.data.whatsapp_id}`);
            } else {
                r.data.email_sent ? toast.success(`${what}: ${mail}.`) : toast.warning(`${what}: ${mail}.`);
            }
        } catch (err) {
            const d = err?.response?.data?.detail;
            toast.error(typeof d === "string" ? d : "Operazione non riuscita");
        } finally {
            setDeciding(false);
        }
    };

    const openWhatsapp = (b) => setWaBooking(b);

    const askApprove = (b) => setDecision({ type: "approve", booking: b });
    const askReject = (b) => { setRejectReason(""); setDecision({ type: "reject", booking: b }); };

    const dialogs = (
        <>
        <Dialog open={!!decision} onOpenChange={(o) => !o && setDecision(null)}>
            <DialogContent className={`sm:max-w-[460px] border-t-4 ${decision?.type === "approve" ? "border-t-emerald-500" : "border-t-rose-400"}`}>
                <DialogHeader>
                    <DialogTitle className="text-xl font-display text-lake-ink">
                        {decision?.type === "approve" ? "Accetta richiesta" : "Rifiuta richiesta"}
                    </DialogTitle>
                    {decision && (
                        <DialogDescription className="pt-2">
                            <span className="block font-semibold text-lake-ink">{decision.booking.guest_name}</span>
                            <span className="block text-sm">{fmtItDate(decision.booking.check_in)} → {fmtItDate(decision.booking.check_out)} · €{decision.booking.total_price}</span>
                        </DialogDescription>
                    )}
                </DialogHeader>
                {decision?.type === "approve" ? (
                    <p className="text-sm text-lake-ink/80">All'ospite verrà inviata un'email con il <strong>link di pagamento</strong> (e, se ha accettato WhatsApp, il messaggio andrà nella coda da inviare). La prenotazione sarà confermata automaticamente quando avrà pagato; se non paga entro la scadenza, le date si liberano.</p>
                ) : (
                    <div className="space-y-2">
                        <p className="text-sm text-lake-ink/80">All'ospite verrà inviata un'email di cortesia e le date torneranno libere.</p>
                        <Label className="text-xs">Motivo (facoltativo, verrà mostrato all'ospite)</Label>
                        <Textarea rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Es.: la casa non è disponibile in quelle date." />
                    </div>
                )}
                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" onClick={() => setDecision(null)} disabled={deciding}>Annulla</Button>
                    <Button onClick={decide} disabled={deciding} data-testid="confirm-decision" className={decision?.type === "approve" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-rose-500 hover:bg-rose-600 text-white"}>
                        {deciding ? "Attendere..." : decision?.type === "approve" ? "Accetta e invia link" : "Rifiuta e avvisa"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        {waBooking && <WhatsAppDialog booking={waBooking} onClose={() => setWaBooking(null)} />}
        </>
    );

    return { askApprove, askReject, openWhatsapp, dialogs };
}
