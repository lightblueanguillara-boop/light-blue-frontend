import { useEffect } from "react";

/** Attiva lo stile del pannello (blu acqua, angoli arrotondati) finché la pagina è aperta.
 *  La classe va su <html> così la ereditano anche finestre e avvisi che si aprono fuori dal layout. */
export function useAdminTheme() {
    useEffect(() => {
        const root = document.documentElement;
        root.classList.add("admin-theme");
        const meta = document.querySelector('meta[name="theme-color"]');
        const previous = meta?.getAttribute("content");
        meta?.setAttribute("content", "#F4F8FA");
        return () => {
            root.classList.remove("admin-theme");
            if (meta && previous) meta.setAttribute("content", previous);
        };
    }, []);
}
