import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { api } from "../../lib/api";

/** Avviso chiaro quando le email non partono davvero (servizio spento o modalità prova). */
export default function MessagingBanner() {
    const [s, setS] = useState(null);
    useEffect(() => { api.get("/admin/messages/status").then((r) => setS(r.data)).catch(() => {}); }, []);
    if (!s) return null;
    const notes = [];
    if (!s.active) notes.push("Le email non partono: manca la chiave del servizio email (Resend). Restano comunque salvate nel Registro email.");
    if (s.active && s.test_only?.length) notes.push(`Modalità prova: le email partono solo verso ${s.test_only.join(", ")}.`);
    if (s.active && s.daily_limit) notes.push(`Modalità prova: massimo ${s.daily_limit} email al giorno.`);
    if (!s.owner_email) notes.push("Manca l'email del proprietario (ADMIN_NOTIFY_EMAIL): avvisi e prove non possono arrivarti.");
    if (s.active && !s.webhook) notes.push("Le email partono, ma il pannello non sa se vengono consegnate: manca il collegamento con Resend (RESEND_WEBHOOK_SECRET).");
    if (s.missing_info?.length) notes.push(<>Messaggi agli ospiti incompleti, manca: {s.missing_info.join(", ")}. <a href="/admin/settings#ospiti" className="underline font-semibold">Completa le informazioni</a></>);
    if (!notes.length) return null;
    return (
        <div className="flex gap-3 rounded-sm border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" data-testid="messaging-banner">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="space-y-1">{notes.map((n, i) => <p key={i}>{n}</p>)}</div>
        </div>
    );
}
