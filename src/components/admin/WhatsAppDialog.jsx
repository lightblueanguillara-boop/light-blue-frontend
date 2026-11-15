import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageCircle, MessageSquare, Copy } from "lucide-react";
import { api } from "../../lib/api";
import { openMessage } from "../../lib/whatsapp";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";

/**
 * Pulsante WhatsApp di una prenotazione: testo pronto da un modello (o libero), modificabile, poi
 * «Apri WhatsApp». Non mette nulla in coda: è un messaggio occasionale.
 */
export default function WhatsAppDialog({ booking, onClose }) {
    const [data, setData] = useState(null);
    const [text, setText] = useState("");
    const [key, setKey] = useState(null);

    const load = async (k, freeText) => {
        try {
            const r = await api.post("/admin/whatsapp/link", { booking_id: booking.id, key: k || undefined, text: freeText });
            setData(r.data);
            setText(r.data.text);
            setKey(r.data.key);
        } catch {
            toast.error("Impossibile preparare il messaggio");
            onClose();
        }
    };
    useEffect(() => { if (booking) load(); }, [booking?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    const open = async (kind) => {
        // i link si rigenerano con il testo modificato (e i link lunghi accorciati)
        const r = await api.post("/admin/whatsapp/link", { booking_id: booking.id, text });
        if (kind === "sms") openMessage(r.data.sms_link, { text: r.data.text });
        else openMessage(r.data.link, { webUrl: r.data.web_link });
    };

    return (
        <Dialog open={!!booking} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[500px] border-t-4 border-t-green-600" data-testid="whatsapp-dialog">
                <DialogHeader>
                    <DialogTitle className="text-xl font-display text-lake-ink">Messaggio WhatsApp</DialogTitle>
                    <DialogDescription>Per {booking?.guest_name}. Puoi modificarlo prima di aprire WhatsApp; parte dal tuo numero.</DialogDescription>
                </DialogHeader>
                {!data ? <p className="text-sm text-lake-ink/60 py-4">Preparazione…</p> : (
                    <div className="space-y-3">
                        <div>
                            <Label htmlFor="wa-template" className="text-xs">Messaggio pronto</Label>
                            <select id="wa-template" value={key || ""} onChange={(e) => e.target.value ? load(e.target.value) : load(null, "")}
                                className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm" data-testid="wa-template">
                                <option value="">Testo libero</option>
                                {data.templates.map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}
                            </select>
                        </div>
                        <Textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} data-testid="wa-text" />
                        {!data.consent && (
                            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 p-2 rounded-sm">L'ospite non ha dato il consenso a essere contattato su WhatsApp: usalo solo se necessario.</p>
                        )}
                        {!data.phone && <p className="text-xs text-rose-600">Numero di telefono mancante o non valido.</p>}
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={() => open("wa")} disabled={!data.phone || !text.trim()} className="bg-green-600 hover:bg-green-700 text-white" data-testid="wa-open">
                                <MessageCircle className="w-4 h-4 mr-2" /> Apri WhatsApp
                            </Button>
                            <Button variant="outline" onClick={() => open("sms")} disabled={!data.phone || !text.trim()}>
                                <MessageSquare className="w-4 h-4 mr-2" /> SMS
                            </Button>
                            <Button variant="outline" onClick={() => { navigator.clipboard.writeText(text); toast.success("Testo copiato"); }}>
                                <Copy className="w-4 h-4 mr-2" /> Copia
                            </Button>
                        </div>
                    </div>
                )}
                <DialogFooter><Button variant="outline" onClick={onClose}>Chiudi</Button></DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
