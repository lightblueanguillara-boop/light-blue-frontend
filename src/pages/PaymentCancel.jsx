import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { XCircle } from "lucide-react";
import Header from "../components/site/Header";
import Footer from "../components/site/Footer";
import { api } from "../lib/api";

export default function PaymentCancel() {
    const [searchParams] = useSearchParams();
    const sessionId = searchParams.get("session_id");

    useEffect(() => {
        // Libera immediatamente le date non appena l'utente arriva su questa pagina
        if (!sessionId) return;
        api.delete(`/bookings/checkout/${sessionId}`).catch(() => {
            // Silenzioso: anche se fallisce, il cleanup automatico (10 min) risolverà
        });
    }, [sessionId]);

    return (
        <div className="site-page bg-lake-cream min-h-screen flex flex-col">
            <Header />
            <section className="flex-1 grid place-items-center px-6 py-24" data-testid="payment-cancel-page">
                <div className="max-w-lg w-full site-card bg-white border border-lake-border p-12  text-center">
                    <XCircle className="w-12 h-12 text-lake-ink/70 mx-auto" strokeWidth={1.2} />
                    <h1 className="font-display text-3xl text-lake-ink mt-6">Pagamento annullato</h1>
                    <p className="mt-3 text-lake-ink/70">Nessun addebito è stato effettuato. Se hai ricevuto un link di pagamento via email puoi riutilizzarlo finché è valido, altrimenti puoi riprovare quando vuoi.</p>
                    <Link to="/book" className="mt-8 inline-block px-6 py-3 rounded-full bg-lake-blue text-white text-sm font-semibold" data-testid="cancel-retry-btn">Riprova</Link>
                </div>
            </section>
            <Footer />
        </div>
    );
}
