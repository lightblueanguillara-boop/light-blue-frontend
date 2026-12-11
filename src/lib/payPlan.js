/** Come paga l'ospite (tutto online, acconto + saldo, in struttura): testi comuni del pannello. */
import { fmtItLong, toIsoDate } from "./date";

export const euroShort = (v) => `€${Number(v || 0).toLocaleString("it-IT", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Quanto è passato davvero (online o segnato a mano). */
export const paidSoFar = (b) => {
    if (b?.payment_status === "fully_paid") return Number(b.total_price || 0);
    if (b?.payment_status === "deposit_paid") return Number(b.amount_paid ?? b.deposit_amount ?? 0);
    return 0;
};

/** Quanto resta da pagare. */
export const balanceDue = (b) => {
    const total = Number(b?.total_price || 0);
    if (b?.payment_status === "deposit_paid") return Math.max(0, Math.round((total - paidSoFar(b)) * 100) / 100);
    if (b?.payment_status === "unpaid" && b?.payment_choice === "deposit") return Math.max(0, Math.round((total - Number(b.deposit_amount || 0)) * 100) / 100);
    if (b?.payment_status === "unpaid" && b?.payment_choice === "property") return total;
    return 0;
};

/** Saldo scaduto e non ancora pagato. */
export const balanceOverdue = (b) => b?.status === "confirmed" && b?.payment_status === "deposit_paid"
    && !!b?.balance_due_date && b.balance_due_date < toIsoDate(new Date());

/** Riga breve: che cosa ha scelto l'ospite. */
export const planText = (b) => {
    if (b?.payment_choice === "property") return "Paga tutto in struttura, all'arrivo";
    if (b?.payment_choice === "deposit") {
        const due = b.balance_due_date ? ` entro il ${fmtItLong(b.balance_due_date)}` : "";
        return `Acconto ${euroShort(b.deposit_amount)} online, saldo ${euroShort(Number(b.total_price || 0) - Number(b.deposit_amount || 0))} online${due}`;
    }
    return "Tutto online";
};
