import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Download, CreditCard, HandCoins, Undo2, Wallet } from "lucide-react";
import { api } from "../../lib/api";
import { fmtItDate } from "../../lib/date";
import { Button } from "../../components/ui/button";
import InfoTip from "../../components/admin/InfoTip";

const euro = (v) => `€ ${Number(v || 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const statusLabels = {
    confirmed: "Confermata", cancelled: "Cancellata", expired: "Scaduta", rejected: "Rifiutata",
    pending: "In attesa", awaiting_payment: "In attesa di pagamento", request: "Richiesta",
};
const year = (iso) => (iso || "").slice(0, 4);

/** Numero per il foglio di calcolo italiano: virgola decimale, niente simbolo. */
const csvNum = (v) => Number(v || 0).toFixed(2).replace(".", ",");
const csvCell = (v) => {
    const s = String(v ?? "");
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function downloadCsv(rows, label) {
    const head = ["Data incasso", "Ospite", "Arrivo", "Partenza", "Stato prenotazione", "Pagato con",
        "Incassato", "Rimborsato", "Netto", "Data rimborso", "Codice pagamento Stripe", "Numero prenotazione"];
    const lines = rows.map((r) => [
        fmtItDate((r.paid_at || "").slice(0, 10)), r.guest_name, fmtItDate(r.check_in), fmtItDate(r.check_out),
        statusLabels[r.status] || r.status, r.online ? "Carta (Stripe)" : "A mano",
        csvNum(r.received), csvNum(r.refunded), csvNum(r.net),
        r.refund_at ? fmtItDate(r.refund_at.slice(0, 10)) : "", r.payment_intent_id || "", r.id,
    ].map(csvCell).join(";"));
    // BOM: Excel riconosce gli accenti
    const blob = new Blob(["﻿" + [head.join(";"), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `pagamenti-light-blue-${label}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
}

function Tile({ icon: Icon, tone, label, value, testid }) {
    return (
        <div className="admin-card bg-white border border-lake-border p-4 sm:p-5" data-testid={testid}>
            <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${tone}`}><Icon size={18} strokeWidth={1.9} /></span>
            <p className="font-display text-2xl text-lake-ink mt-3 tabular-nums">{value}</p>
            <p className="text-xs sm:text-sm text-lake-ink/55">{label}</p>
        </div>
    );
}

export default function Payments() {
    const [rows, setRows] = useState(null);
    const [selYear, setSelYear] = useState(String(new Date().getFullYear()));

    useEffect(() => {
        api.get("/admin/payments").then((r) => setRows(r.data)).catch(() => { setRows([]); toast.error("Pagamenti non caricati"); });
    }, []);

    const years = useMemo(() => {
        const ys = new Set((rows || []).map((r) => year(r.paid_at)).filter(Boolean));
        ys.add(String(new Date().getFullYear()));
        return [...ys].sort().reverse();
    }, [rows]);
    const shown = useMemo(() => (rows || []).filter((r) => selYear === "all" || year(r.paid_at) === selYear), [rows, selYear]);
    const sum = (k) => shown.reduce((t, r) => t + Number(r[k] || 0), 0);

    return (
        <div className="p-4 sm:p-8 lg:p-10 space-y-6 max-w-6xl" data-testid="admin-payments-page">
            <div>
                <p className="overline">Soldi</p>
                <h1 className="font-display text-3xl sm:text-4xl text-lake-ink mt-1">Pagamenti</h1>
                <p className="text-sm text-lake-ink/65 mt-2 max-w-2xl">
                    Tutto quello che gli ospiti hanno pagato (con carta sul sito o a mano), i rimborsi e quanto ti resta.
                    Le prenotazioni di Airbnb e Booking.com non ci sono: le incassano loro.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
                {[...years, "all"].map((y) => (
                    <button key={y} type="button" onClick={() => setSelYear(y)} data-testid={`year-${y}`}
                        className={`px-4 py-2 rounded-full text-sm font-semibold border ${selYear === y ? "bg-lake-blue text-white border-lake-blue" : "bg-white text-lake-ink/70 border-lake-border hover:border-lake-blue/40"}`}>
                        {y === "all" ? "Tutti" : y}
                    </button>
                ))}
                <Button variant="outline" className="ml-auto" disabled={!shown.length} data-testid="payments-csv"
                    onClick={() => downloadCsv(shown, selYear === "all" ? "tutti" : selYear)}>
                    <Download className="w-4 h-4 mr-2" /> Scarica per il commercialista
                </Button>
                <InfoTip label="Cosa contiene il file">
                    Un file che si apre con Excel o Fogli Google: una riga per ogni pagamento, con data, ospite, importi incassati, rimborsati e netti.
                    Le commissioni di Stripe non ci sono: il commercialista le trova nei resoconti mensili che Stripe manda via email.
                </InfoTip>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <Tile testid="pay-received" icon={HandCoins} tone="bg-sky-50 text-[#2490B0]" label="Incassato" value={euro(sum("received"))} />
                <Tile testid="pay-refunded" icon={Undo2} tone="bg-rose-50 text-rose-500" label="Rimborsato" value={euro(sum("refunded"))} />
                <Tile testid="pay-net" icon={Wallet} tone="bg-emerald-50 text-emerald-600" label="Netto (ti resta)" value={euro(sum("net"))} />
                <Tile testid="pay-count" icon={CreditCard} tone="bg-amber-50 text-amber-600" label="Pagamenti" value={shown.length} />
            </div>

            <section className="admin-card bg-white border border-lake-border overflow-hidden">
                {rows === null ? (
                    <p className="p-8 text-center text-sm text-lake-ink/50">Caricamento…</p>
                ) : !shown.length ? (
                    <p className="p-8 text-center text-sm text-lake-ink/50 italic">Nessun pagamento in questo periodo.</p>
                ) : (
                    <ul className="divide-y divide-lake-border">
                        {shown.map((r) => (
                            <li key={r.id} className="p-4 sm:px-5 flex flex-wrap items-center gap-x-4 gap-y-1" data-testid="payment-row">
                                <div className="min-w-0 flex-1">
                                    <Link to={`/admin/bookings?open=${encodeURIComponent(r.id)}`} className="font-semibold text-lake-ink hover:underline">{r.guest_name || "Ospite"}</Link>
                                    <p className="text-xs text-lake-ink/55">
                                        Pagato il {fmtItDate((r.paid_at || "").slice(0, 10))} · soggiorno {fmtItDate(r.check_in)} → {fmtItDate(r.check_out)}
                                    </p>
                                    <p className="text-[11px] text-lake-ink/45 mt-0.5">
                                        {r.online ? "Carta (Stripe)" : "A mano"} · {statusLabels[r.status] || r.status}
                                        {r.dispute && <span className="text-rose-600 font-semibold"> · contestazione {r.dispute}</span>}
                                    </p>
                                </div>
                                <div className="text-right tabular-nums">
                                    <p className="font-semibold text-lake-ink">{euro(r.net)}</p>
                                    {r.refunded > 0 && (
                                        <p className="text-[11px] text-rose-600">incassati {euro(r.received)}, rimborsati {euro(r.refunded)}</p>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
            <p className="text-xs text-lake-ink/50">
                Per i pagamenti più vecchi la data indicata è quella della prenotazione: prima il giorno esatto dell'incasso non veniva salvato.
            </p>
        </div>
    );
}
