import { useState } from "react";
import { toast } from "sonner";
import { HandCoins } from "lucide-react";
import { api } from "../../lib/api";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

const NAMES = { airbnb: "Airbnb", booking: "Booking" };
const isoToday = () => new Date().toLocaleDateString("sv-SE");
const toText = (v) => (v === null || v === undefined ? "" : String(v).replace(".", ","));
/** «1.250,50», «1250,50» e «1250.50» sono la stessa cifra; null se non è un numero valido. */
export const parseEuro = (text) => {
    let t = text.replace(/[€\s]/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    return /^\d+(\.\d{1,2})?$/.test(t) && Number(t) <= 100000 ? Number(t) : null;
};

/** Soggiorno Airbnb/Booking: il proprietario scrive quanto ha ricevuto (i calendari passano solo le date). */
export default function PlatformPayout({ booking, onSaved }) {
    const [text, setText] = useState(toText(booking.platform_payout));
    const [saving, setSaving] = useState(false);
    const name = NAMES[booking.source] || "la piattaforma";
    const value = parseEuro(text);

    const save = async (body, done) => {
        setSaving(true);
        try {
            const r = await api.put(`/admin/bookings/${encodeURIComponent(booking.id)}/platform-payout`, body);
            setText(toText(r.data.platform_payout));
            toast.success(done);
            onSaved(r.data);
        } catch (e) {
            const d = e?.response?.data?.detail;
            toast.error(typeof d === "string" ? d : "Importo non salvato: riprova");
        } finally { setSaving(false); }
    };

    if (booking.check_in > isoToday()) {
        return <p className="p-3 rounded-sm border bg-slate-50 border-slate-200 text-sm text-lake-ink/70" data-testid="payout-later">Dal giorno di arrivo potrai scrivere qui quanto ricevi da {name}.</p>;
    }
    if (booking.not_a_stay) {
        return (
            <div className="p-3 rounded-sm border bg-slate-50 border-slate-200 text-sm text-lake-ink space-y-2" data-testid="payout-not-a-stay">
                <p>Hai indicato che queste erano <strong>date chiuse</strong>, non una prenotazione: non contano nelle statistiche.</p>
                <Button size="sm" variant="outline" disabled={saving} onClick={() => save({ amount: null, not_a_stay: false }, "Conta di nuovo come prenotazione")}>Era una prenotazione</Button>
            </div>
        );
    }
    return (
        <form className="p-3 rounded-sm border bg-slate-50 border-slate-200 text-sm text-lake-ink space-y-2" data-testid="payout-form"
              onSubmit={(e) => { e.preventDefault(); if (value !== null) save({ amount: value }, "Importo salvato"); }}>
            <Label htmlFor="payout" className="flex items-center gap-1.5 font-semibold"><HandCoins className="w-4 h-4 text-lake-blue" /> Quanto hai ricevuto da {name}</Label>
            <div className="flex gap-2">
                <Input id="payout" inputMode="decimal" autoComplete="off" placeholder="Es.: 350,00" value={text} onChange={(e) => setText(e.target.value)} className="bg-white" data-testid="payout-input" />
                <Button type="submit" disabled={saving || value === null} className="bg-lake-blue hover:bg-lake-blue-dark text-white shrink-0" data-testid="payout-save">{saving ? "Salvo..." : "Salva"}</Button>
            </div>
            {text.trim() && value === null && <p className="text-xs text-rose-700">Scrivi solo la cifra, per esempio 350,00.</p>}
            <p className="text-xs text-lake-ink/60">Scrivi la cifra arrivata a te, già tolte le commissioni. Se non hai ricevuto nulla scrivi 0.</p>
            <button type="button" disabled={saving} onClick={() => save({ amount: null, not_a_stay: true }, "Non conta più nelle statistiche")} className="text-xs underline text-lake-ink/70 hover:text-lake-ink py-1" data-testid="payout-not-stay-btn">
                Non era una prenotazione: avevo chiuso io le date
            </button>
        </form>
    );
}
