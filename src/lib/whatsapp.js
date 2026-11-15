import { toast } from "sonner";

/** WhatsApp «al tocco»: i link li prepara il server (mai wa.me, che rovina le emoji). */

const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

/**
 * Apre un link WhatsApp o SMS nel modo che funziona su ogni dispositivo.
 * - https://… (api.whatsapp.com, WhatsApp Web): scheda nuova; da computer api.whatsapp.com diventa whatsapp://
 * - whatsapp:// e sms: nella stessa pagina (in una scheda nuova resterebbe bianca). Se dopo 2,5 s la pagina
 *   non ha perso il focus l'app non si è aperta: proponiamo WhatsApp Web.
 * - SMS da computer: il testo va negli appunti.
 */
export function openMessage(url, { webUrl, text } = {}) {
    if (!url) return;
    if (url.startsWith("sms:") && !isMobile()) {
        if (text) navigator.clipboard?.writeText(text).catch(() => {});
        toast.info("Gli SMS si mandano dal telefono: ho copiato il testo negli appunti.");
        return;
    }
    let target = url;
    if (!isMobile() && url.startsWith("https://api.whatsapp.com/send")) target = url.replace("https://api.whatsapp.com/send", "whatsapp://send");
    if (target.startsWith("https://")) {
        window.open(target, "_blank", "noopener,noreferrer");
        return;
    }
    let left = false;
    const onLeave = () => { left = true; };
    const onVisibility = () => { if (document.visibilityState === "hidden") left = true; };
    window.addEventListener("blur", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    window.location.href = target;
    setTimeout(() => {
        window.removeEventListener("blur", onLeave);
        document.removeEventListener("visibilitychange", onVisibility);
        if (!left && target.startsWith("whatsapp://") && webUrl) {
            toast("WhatsApp non si è aperto su questo computer.", {
                action: { label: "Apri con WhatsApp Web", onClick: () => window.open(webUrl, "_blank", "noopener,noreferrer") },
                duration: 10000,
            });
        }
    }, 2500);
}

const time = (iso) => new Date(iso).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
const day = (iso) => {
    const d = new Date(iso);
    const today = new Date();
    return d.toDateString() === today.toDateString() ? "oggi" : d.toLocaleDateString("it-IT", { day: "numeric", month: "short" });
};

const REASONS = {
    non_attivo: "servizio email non attivo",
    solo_prove: "modalità prova (indirizzo non ammesso)",
    limite: "limite giornaliero raggiunto",
    errore: "errore del servizio email",
};

/** Stato leggibile di un'email del registro: { text, tone: ok | warn | bad | info } */
export function emailStatus(rec) {
    if (!rec) return { text: "Nessuna email", tone: "info" };
    const when = (iso) => `${day(iso)} alle ${time(iso)}`;
    if (rec.delivery === "tornata_indietro") return { text: "Tornata indietro: controlla l'indirizzo", tone: "bad" };
    if (rec.delivery === "segnalata_spam") return { text: "Segnata come spam dall'ospite", tone: "bad" };
    if (rec.delivery === "consegnata") return { text: `Email consegnata ${when(rec.delivery_at || rec.created_at)}`, tone: "ok" };
    if (rec.delivery === "in_ritardo") return { text: "Consegna in ritardo, il servizio riprova da solo", tone: "warn" };
    if (rec.status === "inviata") return { text: `Email inviata ${when(rec.sent_at || rec.created_at)}`, tone: "ok" };
    return { text: `Non inviata: ${REASONS[rec.reason] || "motivo sconosciuto"}`, tone: rec.reason === "errore" ? "bad" : "warn" };
}

export const TONE_CLASS = {
    ok: "text-emerald-700 bg-emerald-50 border-emerald-100",
    warn: "text-amber-800 bg-amber-50 border-amber-100",
    bad: "text-rose-700 bg-rose-50 border-rose-200",
    info: "text-slate-600 bg-slate-50 border-slate-100",
};
