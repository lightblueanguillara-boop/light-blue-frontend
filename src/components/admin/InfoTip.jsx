import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";

/** Simbolo «i»: passando con il mouse (o toccandolo sul telefono) mostra una spiegazione. */
export default function InfoTip({ children, label = "Spiegazione" }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    useEffect(() => {
        if (!open) return undefined;
        const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener("pointerdown", close);
        return () => document.removeEventListener("pointerdown", close);
    }, [open]);
    return (
        <span ref={ref} className="relative inline-flex align-middle group"
              onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}>
            <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((o) => !o)}
                    onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
                    className="ml-1 w-5 h-5 rounded-full text-lake-blue hover:bg-lake-blue/10 inline-flex items-center justify-center" data-testid="infotip">
                <Info size={15} strokeWidth={2} />
            </button>
            {open && (
                <span role="tooltip" className="absolute z-50 left-0 sm:left-1/2 sm:-translate-x-1/2 top-full mt-2 w-[min(18rem,80vw)] rounded-2xl bg-lake-ink text-white text-xs leading-relaxed font-normal normal-case tracking-normal p-3.5 shadow-xl">
                    {children}
                </span>
            )}
        </span>
    );
}
