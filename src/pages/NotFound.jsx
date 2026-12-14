import { Link } from "react-router-dom";
import Header from "../components/site/Header";
import Footer from "../components/site/Footer";

export default function NotFound() {
    return (
        <div className="site-page bg-lake-cream min-h-screen flex flex-col" data-testid="not-found">
            <Header />
            <main className="flex-1 mx-auto max-w-2xl w-full px-6 py-24 text-center">
                <h1 className="font-display font-light text-4xl text-lake-ink">Questa pagina non esiste.</h1>
                <p className="mt-4 text-lake-ink/70">Forse l'indirizzo è cambiato o contiene un errore.</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <Link to="/" className="px-6 py-3 rounded-full bg-lake-blue text-white font-semibold">Vai alla casa</Link>
                    <Link to="/book" className="px-6 py-3 rounded-full bg-white border border-lake-border text-lake-ink">Verifica disponibilità</Link>
                </div>
            </main>
            <Footer />
        </div>
    );
}
