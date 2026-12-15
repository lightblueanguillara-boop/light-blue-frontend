import { useState } from "react";
import { toast } from "sonner";
import { api } from "../../lib/api";
import { logoUrl, shareImageUrl } from "../../lib/brand";

/** Caricamento di logo o immagine di anteprima: effetto immediato, senza "Salva impostazioni". */
export default function BrandUploader({ kind, version, onChanged }) {
    const [busy, setBusy] = useState(false);
    const isLogo = kind === "logo";
    const upload = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        if (file.size > 8 * 1024 * 1024) { toast.error("Immagine troppo grande (massimo 8 MB)"); return; }
        const fd = new FormData();
        fd.append("file", file);
        setBusy(true);
        try {
            const r = await api.post(`/admin/brand/${kind}`, fd);
            onChanged(r.data.version);
            toast.success(isLogo ? "Logo aggiornato ovunque" : "Immagine di anteprima aggiornata");
        } catch (err) {
            const d = err?.response?.data?.detail;
            toast.error(typeof d === "string" ? d : "Caricamento non riuscito");
        } finally { setBusy(false); }
    };
    const reset = async () => {
        if (!window.confirm(isLogo ? "Ripristinare il logo originale?" : "Ripristinare la foto del lago come anteprima?")) return;
        setBusy(true);
        try { await api.delete(`/admin/brand/${kind}`); onChanged("default"); toast.success("Ripristinato"); }
        catch { toast.error("Operazione non riuscita"); }
        finally { setBusy(false); }
    };
    return (
        <div className="space-y-3" data-testid={`brand-${kind}`}>
            <div>
                <p className="font-semibold text-lake-ink">{isLogo ? "Logo" : "Immagine di anteprima dei link"}</p>
                <p className="text-xs text-lake-ink/60 mt-0.5">
                    {isLogo
                        ? "Usato per icona del browser, app sul telefono, sito, pannello ed email."
                        : "Compare quando il link del sito viene condiviso su WhatsApp, Facebook o Telegram."}
                </p>
                <p className="text-xs text-lake-ink/80 mt-1" data-testid={`brand-${kind}-hint`}>
                    {isLogo
                        ? <><strong>Formato consigliato:</strong> PNG con sfondo trasparente (va bene anche JPG o WebP). <strong>Dimensioni consigliate:</strong> quadrato, 1024×1024 px (minimo 512×512). Il logo viene mostrato dentro un cerchio: tieni il disegno al centro, lontano dai bordi.</>
                        : <><strong>Formato consigliato:</strong> JPG (va bene anche PNG o WebP). <strong>Dimensioni consigliate:</strong> orizzontale, 1200×630 px. Tieni le cose importanti al centro: alcune app tagliano i lati.</>}
                </p>
            </div>
            <div className={`border border-lake-border rounded-sm bg-slate-50 flex items-center justify-center overflow-hidden ${isLogo ? "w-28 h-28" : "w-full max-w-sm aspect-[1200/630]"}`}>
                <img src={isLogo ? logoUrl(version, 192) : shareImageUrl(version)} alt="" className={isLogo ? "w-24 h-24 rounded-full" : "w-full h-full object-cover"} />
            </div>
            <div className="flex flex-wrap gap-2">
                <label className={`inline-flex items-center px-4 h-10 rounded-sm bg-lake-blue text-white text-sm cursor-pointer ${busy ? "opacity-50 pointer-events-none" : ""}`}>
                    {busy ? "Caricamento..." : isLogo ? "Carica nuovo logo" : "Carica nuova immagine"}
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={upload} data-testid={`brand-${kind}-input`} />
                </label>
                {version && version !== "default" && (
                    <button type="button" onClick={reset} disabled={busy} className="px-4 h-10 rounded-sm border border-lake-border text-sm">Ripristina originale</button>
                )}
            </div>
        </div>
    );
}
