import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "../../lib/api";
import EmailComposer from "../../components/admin/EmailComposer";
import { fmtItDateTime } from "../../lib/date";
import { Badge } from "../../components/ui/badge";

export default function AdminMarketing() {
    // contenuto ricaricato dallo storico (null = si parte dal testo libero)
    const [initial, setInitial] = useState(null);
    
    // Gestione Iscritti
    const [subscribers, setSubscribers] = useState([]);
    const [selectedEmails, setSelectedEmails] = useState([]);
    
    // Gestione Log/Storico
    const [logs, setLogs] = useState([]);
    const [previewLog, setPreviewLog] = useState(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [subsRes, logsRes] = await Promise.all([
                api.get("/admin/subscribers"),
                api.get("/admin/marketing/logs")
            ]);
            setSubscribers(subsRes.data);
            setLogs(logsRes.data);
        } catch (e) {
            toast.error("Errore nel caricamento dati");
        }
    };

    // Logica Selezione
    const toggleSelectAll = () => {
        if (selectedEmails.length === subscribers.length) {
            setSelectedEmails([]);
        } else {
            setSelectedEmails(subscribers.map(s => s.email));
        }
    };

    const toggleSelectOne = (email) => {
        setSelectedEmails(prev => 
            prev.includes(email) 
                ? prev.filter(e => e !== email) 
                : [...prev, email]
        );
    };

    const deleteLog = async (id, e) => {
        e.stopPropagation();
        if (!window.confirm("Eliminare definitivamente questo log dallo storico?")) return;
        try {
            await api.delete(`/admin/marketing/logs/${id}`);
            toast.success("Log eliminato");
            setLogs(logs.filter(l => l.id !== id));
        } catch (e) { toast.error("Errore"); }
    };

    const handleRestore = () => {
        setInitial({ subject: previewLog.subject, body: previewLog.body, button: previewLog.button, key: previewLog.key, at: Date.now() });
        setPreviewLog(null);
        toast.info("Testo ricaricato nella scheda");
    };
    const firstSelected = subscribers.find((s) => s.email === selectedEmails[0]);

    return (
        <div className="p-4 sm:p-10 grid lg:grid-cols-12 gap-6 sm:gap-8 relative">
            
            {/* COLONNA SINISTRA: EDITOR E SELEZIONE */}
            <div className="lg:col-span-8 space-y-8">
                <div>
                    <p className="overline text-lake-blue">Marketing</p>
                    <h1 className="font-display text-3xl sm:text-4xl text-lake-ink mt-2">Comunicazione agli ospiti</h1>
                    <p className="text-sm text-lake-ink/65 mt-2 max-w-2xl">Le email di marketing vanno solo agli iscritti alla newsletter (lo richiede la legge) e hanno sempre il link per disiscriversi.</p>
                </div>

                {/* Box Selezione Destinatari */}
                <div className="bg-white border border-lake-border rounded-sm p-4 sm:p-6 shadow-sm">
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                        <h3 className="font-bold text-lake-ink flex flex-wrap items-center gap-2">
                            1. Seleziona destinatari
                            <span className={`text-xs font-normal px-2 py-0.5 rounded-full whitespace-nowrap ${selectedEmails.length > 0 ? 'bg-lake-blue text-white' : 'bg-gray-100 text-gray-500'}`}>
                                {selectedEmails.length} / {subscribers.length} selezionati
                            </span>
                        </h3>
                        <button 
                            onClick={toggleSelectAll}
                            className="text-xs font-bold uppercase tracking-wider text-lake-blue hover:underline"
                        >
                            {selectedEmails.length === subscribers.length && subscribers.length > 0 ? "Deseleziona tutti" : "Seleziona tutti"}
                        </button>
                    </div>
                    <div className="max-h-48 overflow-y-auto border rounded-sm p-4 grid grid-cols-1 md:grid-cols-2 gap-2 bg-gray-50">
                        {subscribers.length === 0 && (
                            <p className="text-sm text-gray-400 italic col-span-2 text-center py-4">Nessun iscritto trovato</p>
                        )}
                        {subscribers.map((s) => (
                            <label key={s.id} className="flex items-center space-x-3 cursor-pointer p-2 hover:bg-white rounded-md transition-colors">
                                <input 
                                    type="checkbox" 
                                    className="w-4 h-4 accent-lake-blue"
                                    checked={selectedEmails.includes(s.email)}
                                    onChange={() => toggleSelectOne(s.email)}
                                />
                                <span className="text-sm text-lake-ink truncate">{s.email}</span>
                            </label>
                        ))}
                    </div>
                    {/* FIX: lista visibile dei destinatari selezionati per trasparenza */}
                    {selectedEmails.length > 0 && selectedEmails.length < subscribers.length && (
                        <div className="mt-3 p-3 bg-blue-50 rounded-sm border border-blue-100">
                            <p className="text-xs font-bold text-lake-blue uppercase tracking-wider mb-1">
                                Invio selettivo — solo a questi {selectedEmails.length}:
                            </p>
                            <p className="text-xs text-lake-ink/70 break-all">
                                {selectedEmails.join(', ')}
                            </p>
                        </div>
                    )}
                </div>

                {/* Box Scrivi email: stessa scheda e stessa carta intestata di tutte le email */}
                <div className="bg-white border border-lake-border rounded-sm p-4 sm:p-6 space-y-4 shadow-sm">
                    <h3 className="font-bold text-lake-ink">2. Scrivi l'email</h3>
                    <EmailComposer inline kind="marketing" recipients={selectedEmails} initial={initial}
                                   previewName={firstSelected?.name || ""} onSent={loadData} />
                </div>
            </div>

            {/* COLONNA DESTRA: STORICO */}
            <div className="lg:col-span-4">
                <p className="overline text-lake-ink/60">Storico invii</p>
                <div className="mt-4 bg-white border border-lake-border rounded-sm divide-y divide-lake-border shadow-sm max-h-[80vh] overflow-y-auto">
                    {logs.length === 0 && <p className="p-10 text-center text-sm text-gray-400 italic">Nessun invio registrato</p>}
                    {logs.map((l) => (
                        <div 
                            key={l.id} 
                            onClick={() => setPreviewLog(l)} 
                            className="p-5 flex justify-between items-start group hover:bg-lake-blue/5 cursor-pointer transition-colors"
                        >
                            <div className="truncate flex-1">
                                <p className="font-medium text-lake-ink text-sm truncate">{l.subject}</p>
                                <p className="text-[10px] text-lake-ink/50 mt-1">{fmtItDateTime(l.created_at)}</p>
                                {/* FIX: mostra il conteggio reale dei destinatari dallo storico */}
                                <p className="text-[10px] text-lake-blue/70 mt-0.5">
                                    Inviato a {l.sent_count}/{l.total} destinatari
                                </p>
                            </div>
                            <button 
                                onClick={(e) => deleteLog(l.id, e)} 
                                className="text-xs text-red-500 opacity-0 group-hover:opacity-100 ml-2 p-1 hover:bg-red-50 rounded"
                            >
                                Elimina
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* MODAL ANTEPRIMA */}
            {previewLog && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-sm w-full max-w-4xl max-h-[95vh] flex flex-col shadow-2xl overflow-hidden">
                        <div className="p-4 border-b flex justify-between items-center bg-lake-cream">
                            <div>
                                <h2 className="font-bold text-lake-ink">Dettaglio Invio</h2>
                                <p className="text-xs text-lake-ink/60 font-mono">{previewLog.subject}</p>
                                <p className="text-xs text-lake-blue/80 mt-0.5">
                                    {previewLog.sent_count} inviati · {previewLog.failed_count} falliti · {previewLog.total} totali
                                </p>
                                {/* Mostra a chi è stato inviato */}
                                {previewLog.recipients_list && previewLog.recipients_list.length > 0 && (
                                    <p className="text-[10px] text-lake-ink/40 mt-1 max-w-xl truncate">
                                        Destinatari: {previewLog.recipients_list.join(', ')}
                                    </p>
                                )}
                            </div>
                            <button onClick={() => setPreviewLog(null)} className="text-2xl font-light p-2">&times;</button>
                        </div>
                        
                        <div className="flex-1 overflow-auto bg-gray-200 p-6">
                            <div className="bg-white shadow-lg mx-auto w-full min-h-full">
                                {previewLog.html_content ? (
                                    <iframe 
                                        title="Anteprima Email"
                                        srcDoc={previewLog.html_content} 
                                        className="w-full h-[600px] border-none"
                                    />
                                ) : (
                                    <div className="p-20 text-center text-gray-400 italic">Contenuto non disponibile.</div>
                                )}
                            </div>
                        </div>

                        <div className="p-4 border-t flex justify-end gap-3 bg-white">
                            <button 
                                onClick={() => setPreviewLog(null)} 
                                className="px-6 py-2 text-xs font-bold uppercase border border-lake-border hover:bg-gray-50 transition-colors"
                            >
                                Chiudi
                            </button>
                            {previewLog.body ? (
                                <button
                                    onClick={handleRestore}
                                    className="px-6 py-2 text-xs font-bold uppercase bg-lake-blue text-white hover:bg-lake-ink transition-colors"
                                >
                                    Riusa questo testo
                                </button>
                            ) : (
                                <span className="self-center text-xs text-lake-ink/50">Invio fatto con il vecchio editor: si può solo guardare.</span>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
