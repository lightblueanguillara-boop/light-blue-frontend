import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, CreditCard, Info, Loader2, XCircle } from "lucide-react";
import Header from "../components/site/Header";
import Footer from "../components/site/Footer";
import { api } from "../lib/api";
import { fmtItLong } from "../lib/date";

const eur = (v) => `€${Number(v || 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Pagina del saldo: si apre dal link personale che l'ospite riceve per email o WhatsApp. Il link non scade. */
export default function BalancePay() {
    const { token } = useParams();
    const [params] = useSearchParams();
    const cancelled = params.get("annullato") === "1";
    const [info, setInfo] = useState(null);
    const [error, setError] = useState(false);
    const [paying, setPaying] = useState(false);
    const [payError, setPayError] = useState("");

    useEffect(() => {
        api.get(`/balance/${token}`).then((r) => setInfo(r.data)).catch(() => setError(true));
    }, [token]);

    const pay = async () => {
        setPaying(true);
        setPayError("");
        try {
            const r = await api.post(`/balance/${token}/checkout`);
            window.location.href = r.data.url;
        } catch (e) {
            const d = e?.response?.data?.detail;
            setPayError(typeof d === "string" ? d : "Il pagamento non è al momento disponibile. Riprova tra qualche minuto.");
            setPaying(false);
            api.get(`/balance/${token}`).then((r) => setInfo(r.data)).catch(() => {});
        }
    };

    return (
        <div className="site-page bg-lake-cream min-h-screen flex flex-col">
            <Header />
            <section className="flex-1 grid place-items-center px-4 sm:px-6 py-16 sm:py-24" data-testid="balance-page">
                <div className="max-w-lg w-full site-card bg-white border border-lake-border p-6 sm:p-10">
                    {!info && !error && (
                        <div className="text-center"><Loader2 className="w-10 h-10 text-lake-blue animate-spin mx-auto" /></div>
                    )}
                    {error && (
                        <div className="text-center">
                            <XCircle className="w-12 h-12 text-lake-ink/60 mx-auto" strokeWidth={1.2} />
                            <h1 className="font-display text-3xl text-lake-ink mt-6">Link non valido</h1>
                            <p className="mt-3 text-lake-ink/70">Controlla di aver aperto il link completo che ti abbiamo mandato, oppure rispondi alla nostra email: ti aiutiamo noi.</p>
                            <Link to="/" className="mt-8 inline-block px-6 py-3 rounded-full bg-lake-blue text-white text-sm font-semibold">Torna alla home</Link>
                        </div>
                    )}
                    {info?.state === "due" && (
                        <div className="space-y-6">
                            <div className="text-center">
                                <CreditCard className="w-11 h-11 text-lake-blue mx-auto" strokeWidth={1.3} />
                                <p className="overline text-xs mt-5">Saldo del soggiorno</p>
                                <h1 className="font-display text-3xl text-lake-ink mt-2">Ciao {info.name}!</h1>
                                <p className="mt-2 text-lake-ink/70">Soggiorno dal <strong>{fmtItLong(info.check_in)}</strong> al <strong>{fmtItLong(info.check_out)}</strong>.</p>
                            </div>
                            {cancelled && (
                                <p className="text-sm rounded-2xl bg-lake-cream border border-lake-border p-3 flex gap-2" data-testid="balance-cancelled">
                                    <Info className="w-4 h-4 text-lake-blue shrink-0 mt-0.5" /> Pagamento non completato: non ti è stato addebitato nulla. Puoi riprovare quando vuoi.
                                </p>
                            )}
                            <div className="rounded-2xl bg-lake-cream border border-lake-border p-4 text-sm text-lake-ink space-y-1.5">
                                <div className="flex justify-between"><span>Totale del soggiorno</span><span>{eur(info.total)}</span></div>
                                <div className="flex justify-between"><span>Già pagato</span><span>{eur(info.paid)}</span></div>
                                <div className="flex justify-between border-t border-lake-border/60 pt-2 mt-2 font-bold">
                                    <span>Saldo da pagare</span><span className="text-lg font-display text-lake-blue">{eur(info.due)}</span></div>
                                {info.due_date && <p className="text-xs text-lake-ink/60 pt-1">Da pagare entro il {fmtItLong(info.due_date)}.</p>}
                            </div>
                            {payError && <p className="text-sm text-rose-700" data-testid="balance-error">{payError}</p>}
                            <button onClick={pay} disabled={paying} data-testid="balance-pay-btn"
                                    className="w-full py-4 rounded-2xl bg-lake-blue text-white text-[15px] font-semibold hover:bg-lake-blue-dark transition-colors disabled:opacity-60">
                                {paying ? "Apertura del pagamento..." : `Paga il saldo · ${eur(info.due)}`}
                            </button>
                            <p className="text-[11px] text-lake-ink/55 text-center">Pagamento sicuro con la carta tramite Stripe. Il sito non vede né conserva i dati della carta.</p>
                        </div>
                    )}
                    {info?.state === "paid" && (
                        <div className="text-center" data-testid="balance-paid">
                            <CheckCircle2 className="w-12 h-12 text-lake-blue mx-auto" strokeWidth={1.2} />
                            <h1 className="font-display text-3xl text-lake-ink mt-6">Tutto pagato</h1>
                            <p className="mt-3 text-lake-ink/70">Il soggiorno dal {fmtItLong(info.check_in)} al {fmtItLong(info.check_out)} è interamente pagato. Grazie, ti aspettiamo!</p>
                            <Link to="/" className="mt-8 inline-block px-6 py-3 rounded-full bg-lake-blue text-white text-sm font-semibold">Torna alla home</Link>
                        </div>
                    )}
                    {info?.state === "closed" && (
                        <div className="text-center" data-testid="balance-closed">
                            <Info className="w-12 h-12 text-lake-ink/60 mx-auto" strokeWidth={1.2} />
                            <h1 className="font-display text-3xl text-lake-ink mt-6">Nessun saldo da pagare</h1>
                            <p className="mt-3 text-lake-ink/70">Per questa prenotazione non c'è niente da pagare online. Per qualsiasi dubbio rispondi alla nostra email.</p>
                            <Link to="/" className="mt-8 inline-block px-6 py-3 rounded-full bg-lake-blue text-white text-sm font-semibold">Torna alla home</Link>
                        </div>
                    )}
                </div>
            </section>
            <Footer />
        </div>
    );
}
