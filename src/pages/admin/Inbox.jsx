import { useCallback, useEffect, useState } from "react";
import EmailComposer from "../../components/admin/EmailComposer";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { api } from "../../lib/api";
import { Badge } from "../../components/ui/badge";
import { fmtItDateTime } from "../../lib/date";
import { Trash2 } from "lucide-react";

// ─── Main Inbox Component ──────────────────────────────────────────────────────
export default function Inbox() {
    const [messages, setMessages] = useState([]);
    const [active, setActive] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showReply, setShowReply] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const loadMessages = useCallback(async () => {
        try {
            const r = await api.get("/admin/messages");
            const data = Array.isArray(r) ? r : (r?.data || []);
            setMessages(data);
        } catch {
            toast.error("Impossibile caricare i messaggi.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadMessages();
    }, [loadMessages]);

    // apertura diretta di un messaggio (es. dalla notifica): /admin/inbox?open=<id>
    const [params, setParams] = useSearchParams();
    useEffect(() => {
        const id = params.get("open");
        if (!id || loading) return;
        const m = messages.find((x) => x.id === id);
        if (m) setActive(m);
        setParams({}, { replace: true });
    }, [params, messages, loading, setParams]);

    const deleteMessage = async (id) => {
        if (!window.confirm("Sei sicuro di voler eliminare definitivamente questa chat? Questa azione non è reversibile.")) return;
        setDeleting(true);
        try {
            await api.delete(`/admin/messages/${id}`);
            toast.success("Chat eliminata con successo.");
            setMessages(prev => prev.filter(m => m.id !== id));
            setActive(null);
        } catch (e) {
            toast.error(e?.response?.data?.detail || "Errore durante l'eliminazione.");
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="p-10 text-center italic text-lake-ink/40 font-light">
                Caricamento messaggi...
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-6 lg:p-10" data-testid="admin-inbox-page">
            <div className="mb-4 sm:mb-6">
                <p className="overline">Inbox</p>
                <h1 className="font-display text-3xl sm:text-4xl text-lake-ink mt-2">Messaggi dal sito</h1>
            </div>
            <div className="grid md:grid-cols-12 border border-lake-border bg-white rounded-sm h-[calc(100dvh-170px)] md:h-[calc(100vh-200px)] min-h-[420px] shadow-sm overflow-hidden">
                {/* LISTA MESSAGGI (COL 5) - Fixato lo scroll isolato qui */}
                <div className={`md:col-span-5 md:border-r border-lake-border flex-col h-full max-h-full overflow-hidden bg-lake-sand/5 ${active ? "hidden md:flex" : "flex"}`}>
                    <div className="p-4 border-b border-lake-border bg-white shrink-0">
                        <h2 className="font-display text-lg text-lake-ink">Richieste di informazioni ({messages.length})</h2>
                    </div>
                    <div className="flex-1 overflow-y-auto min-h-0 divide-y divide-lake-border overscroll-contain">
                        {messages.length === 0 ? (
                            <p className="p-8 text-center text-sm italic text-lake-ink/40">Nessun messaggio ricevuto.</p>
                        ) : (
                            messages.map((m) => {
                                const isSelected = active?.id === m.id;
                                return (
                                    <div 
                                        key={m.id}
                                        onClick={() => setActive(m)}
                                        className={`p-4 cursor-pointer transition-colors space-y-2 text-left ${isSelected ? "bg-lake-blue/10 border-l-2 border-lake-blue" : "hover:bg-lake-sand/20"}`}
                                    >
                                        <div className="flex justify-between items-start gap-2">
                                            <p className="font-medium text-sm text-lake-ink truncate">{m.name}</p>
                                            <span className="text-[10px] text-lake-ink/40 whitespace-nowrap">{fmtItDateTime(m.created_at)}</span>
                                        </div>
                                        <p className="text-xs text-lake-ink/80 font-medium truncate">{m.subject || "Richiesta info"}</p>
                                        <p className="text-xs text-lake-ink/60 line-clamp-2 italic font-light">{m.message}</p>
                                        <div className="flex justify-between items-center pt-1">
                                            <span className="text-[10px] text-lake-ink/40 truncate">{m.email}</span>
                                            <Badge variant={m.status === "replied" ? "success" : "warning"} className="text-[9px] uppercase tracking-wider px-1.5 py-0">
                                                {m.status === "replied" ? "Risposto" : "Da gestire"}
                                            </Badge>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* VISUALIZZAZIONE CHAT / DETTAGLIO (COL 7) */}
                <div className={`md:col-span-7 flex-col h-full max-h-full overflow-hidden bg-white ${active ? "flex" : "hidden md:flex"}`}>
                    {active ? (
                        <div className="flex flex-col h-full max-h-full overflow-hidden">
                            {/* HEADER DETTAGLIO */}
                            <div className="p-4 sm:p-6 border-b border-lake-border flex flex-col sm:flex-row gap-3 justify-between sm:items-start bg-lake-sand/5 shrink-0">
                                <button onClick={() => setActive(null)} className="md:hidden self-start text-sm text-lake-blue font-medium -mb-1" data-testid="inbox-back">← Tutti i messaggi</button>
                                <div className="space-y-1 text-left min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-display text-xl text-lake-ink truncate">{active.name}</h3>
                                        <Badge variant={active.status === "replied" ? "success" : "warning"} className="text-[9px] uppercase tracking-wider">
                                            {active.status === "replied" ? "Risposto" : "Da gestire"}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-lake-ink/60 break-all">
                                        Email: <span className="text-lake-ink/80 font-medium">{active.email}</span> 
                                        {active.phone && <> &middot; Tel: <span className="text-lake-ink/80 font-medium">{active.phone}</span></>}
                                    </p>
                                    <p className="text-sm font-medium text-lake-ink pt-1">Oggetto: {active.subject || "Richiesta info"}</p>
                                </div>
                                <div className="flex gap-2 shrink-0">
                                    <button 
                                        disabled={deleting}
                                        onClick={() => deleteMessage(active.id)}
                                        className="p-2 border border-rose-200 text-rose-600 rounded-sm hover:bg-rose-50 transition-colors disabled:opacity-50"
                                        title="Elimina chat"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                    <button 
                                        onClick={() => setShowReply(true)}
                                        className="flex-1 sm:flex-none px-4 py-2 bg-lake-blue text-white text-sm sm:text-xs rounded-sm hover:opacity-90"
                                    >
                                        Rispondi
                                    </button>
                                </div>
                            </div>

                            {/* CORPO CRONOLOGIA MESSAGGI (Fixato il ciclo map dell'anteprima email inviata) */}
                            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-lake-cream/10 flex flex-col min-h-0 overscroll-contain">
                                {/* Messaggio Iniziale dell'Utente */}
                                <div className="bg-lake-sand/20 border border-lake-border/60 rounded-sm p-4 max-w-[92%] sm:max-w-[85%] text-left self-start shadow-sm">
                                    <p className="text-[10px] uppercase tracking-widest text-lake-blue font-bold mb-1">Richiesta iniziale</p>
                                    <p className="text-sm text-lake-ink whitespace-pre-line leading-relaxed font-light">{active.message}</p>
                                    <p className="text-[9px] text-lake-ink/40 mt-2 text-right">{fmtItDateTime(active.created_at)}</p>
                                </div>

                                {/* Cronologia delle risposte inviate da te */}
                                {active.chat && active.chat.length > 0 && (
                                    <div className="space-y-4 pt-4 border-t border-dashed border-lake-border w-full flex flex-col">
                                        <p className="text-[10px] uppercase tracking-widest text-center text-lake-ink/40 font-bold">Cronologia risposte</p>
                                        {active.chat.map((reply) => (
                                            <div key={reply.id} className="bg-lake-blue/5 border border-lake-blue/20 rounded-sm p-4 max-w-[92%] sm:max-w-[85%] text-left self-end shadow-sm w-full overflow-hidden">
                                                <p className="text-[10px] uppercase tracking-widest text-lake-blue font-bold mb-1">Tua risposta ({reply.subject})</p>
                                                <div 
                                                    className="text-sm text-lake-ink prose prose-sm max-w-none"
                                                    dangerouslySetInnerHTML={{ __html: reply.content }}
                                                />
                                                <p className="text-[9px] text-lake-ink/40 mt-2 text-right">{fmtItDateTime(reply.created_at)}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-10">
                            <p className="text-lake-ink/40 italic font-light">Seleziona una richiesta dalla lista per visualizzare la chat.</p>
                        </div>
                    )}
                </div>
            </div>

            {showReply && active && (
                <EmailComposer
                    kind="message"
                    id={active.id}
                    onClose={() => setShowReply(false)}
                    onSent={(data) => {
                        const updatedMsg = data.message;
                        if (!updatedMsg) return;
                        setActive(updatedMsg);
                        setMessages(prev => prev.map(m => m.id === updatedMsg.id ? updatedMsg : m));
                    }}
                />
            )}
        </div>
    );
}
