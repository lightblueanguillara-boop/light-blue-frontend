import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { preloaded } from "../lib/preload";
import { seoFor } from "../lib/seo";

function setTag(selector, create, attr, value) {
    let el = document.head.querySelector(selector);
    if (!value) { el?.remove(); return; }
    if (!el) { el = document.createElement(create[0]); el.setAttribute(create[1], create[2]); document.head.appendChild(el); }
    el.setAttribute(attr, value);
}

/** Passando da una pagina all'altra aggiorna titolo, descrizione e indirizzo ufficiale (la prima pagina li ha già dal server). */
export default function SeoHead() {
    const { pathname } = useLocation();
    useEffect(() => {
        if (pathname.startsWith("/admin")) { document.title = "Light Blue | Anguillara"; return; }
        const seo = seoFor(pathname, { info: preloaded("info"), gallery: preloaded("gallery") });
        document.title = seo.title;
        setTag('meta[name="description"]', ["meta", "name", "description"], "content", seo.description);
        setTag('link[rel="canonical"]', ["link", "rel", "canonical"], "href", seo.canonical);
        setTag('meta[name="robots"]', ["meta", "name", "robots"], "content", seo.index ? null : "noindex");
        // la scheda dati vale solo per la pagina per cui è stata scritta
        const ld = document.getElementById("seo-jsonld");
        if (ld && ld.dataset.path !== pathname) ld.remove();
    }, [pathname]);
    return null;
}
