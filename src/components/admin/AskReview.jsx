import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Mail, MessageCircle } from "lucide-react";
import { api } from "../../lib/api";
import { Button } from "../ui/button";

const notifyCountChanged = () => window.dispatchEvent(new Event("wa-count-changed"));

/** Soggiorno a cui si può chiedere la recensione: confermato, dal sito o manuale, dal giorno della partenza. */
export const canAskReview = (b) =>
    b && b.status === "confirmed" && ["website", "manual"].includes(b.source)
    && (b.check_out || "9999") <= new Date().toLocaleDateString("sv-SE");

/** Pulsanti «Chiedi recensione»: email (parte subito) o WhatsApp (va nella lista al tocco). */
export default function AskReview({ bookingId, hasEmail = true, hasPhone = true, onDone, compact = false }) {
    const [busy, setBusy] = useState("");
    const navigate = useNavigate();
    const ask = async (channel) => {
        setBusy(channel);
        try {
            const r = await api.post("/admin/reviews/request", { booking_id: bookingId, channel });
            if (channel === "email") {
                if (r.data.ok) toast.success("Email con la richiesta di recensione inviata");
                else toast.error("Email non inviata: controlla lo stato delle email");
            } else {
                notifyCountChanged();
                toast.success("Messaggio aggiunto alla lista WhatsApp", {
                    action: { label: "Apri la lista", onClick: () => navigate(`/admin/whatsapp?highlight=${r.data.whatsapp_id}`) },
                });
            }
            onDone && onDone(channel);
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Richiesta non riuscita");
        } finally {
            setBusy("");
        }
    };
    const size = compact ? "sm" : "default";
    return (
        <div className="flex flex-wrap gap-2" data-testid="ask-review">
            <Button size={size} variant="outline" disabled={!hasEmail || !!busy} onClick={() => ask("email")}
                    title={hasEmail ? "Manda subito l'email con il link per la recensione" : "Nessun indirizzo email per questo ospite"}
                    data-testid="ask-review-email">
                <Mail className="w-4 h-4 mr-1.5" /> {busy === "email" ? "Invio..." : "Email"}
            </Button>
            <Button size={size} variant="outline" disabled={!hasPhone || !!busy} onClick={() => ask("whatsapp")}
                    title={hasPhone ? "Aggiunge il messaggio alla lista WhatsApp" : "Nessun numero di telefono per questo ospite"}
                    className="text-green-700 border-green-600/40" data-testid="ask-review-whatsapp">
                <MessageCircle className="w-4 h-4 mr-1.5" /> WhatsApp
            </Button>
        </div>
    );
}
