// Titolo, descrizione e scheda dati di ogni pagina pubblica: unico punto per il server (server.js) e per il browser.
export const SITE_URL = "https://www.lightblueanguillara.com";
export const GEO = { lat: 42.092847, lon: 12.268746 };   // stesso punto della mappa nella home

export const AUTO_TITLE = "Casa vacanze ad Anguillara Sabazia vista lago | Light Blue";
export const AUTO_DESCRIPTION = "Appartamento vista lago per 4 persone nel centro storico di Anguillara Sabazia, sul Lago di Bracciano. Wi-Fi, aria condizionata e cucina. Prenota dal sito.";

const PAGES = {
    "/": {},
    "/book": { name: "Prenota", title: "Prenota la casa vacanze ad Anguillara Sabazia | Light Blue",
        description: "Controlla le date libere e il prezzo di Light Blue, appartamento vista lago ad Anguillara Sabazia, e prenota direttamente dal sito." },
    "/cosa-vedere": { name: "Cosa vedere", title: "Cosa vedere ad Anguillara Sabazia e sul Lago di Bracciano",
        description: "Il borgo, il lungolago, il castello di Bracciano, Trevignano, il museo dell'Aeronautica e il lago di Martignano: idee per un soggiorno ad Anguillara Sabazia." },
    "/come-arrivare": { name: "Come arrivare", title: "Come arrivare ad Anguillara Sabazia da Roma, in treno o in auto",
        description: "Treno FL3 da Roma e bus per il centro, oppure in auto: come raggiungere Anguillara Sabazia e la casa vacanze Light Blue sul Lago di Bracciano." },
    "/privacy": { name: "Informativa privacy", title: "Informativa privacy | Light Blue Anguillara", description: "Come Light Blue Anguillara tratta i dati personali di ospiti e visitatori del sito." },
    "/cookie": { name: "Cookie policy", title: "Cookie policy | Light Blue Anguillara", description: "Cookie e tecnologie simili usati dal sito di Light Blue Anguillara." },
    "/condizioni": { name: "Condizioni di prenotazione", title: "Condizioni di prenotazione | Light Blue Anguillara", description: "Prenotazione, pagamento, cancellazione e regole del soggiorno da Light Blue, casa vacanze ad Anguillara Sabazia." },
};
export const PUBLIC_PATHS = Object.keys(PAGES);

// pagine personali o di servizio: funzionano, ma non devono mai comparire su Google
const PRIVATE = /^\/(admin(\/.*)?|payment\/(success|cancel)|saldo\/[^/]+|recensione\/[^/]+|disiscrizione|l\/[^/]+)$/;
export const isPrivatePath = (path) => PRIVATE.test(path);

function lodging(info, gallery) {
    const m = /^(.*?),?\s*(\d{5})\s+([^(,]+)/.exec(info.address || "");
    const photos = (gallery || []).filter((g) => /^https:/.test(g.url)).map((g) => g.url);
    const amenity = (name) => ({ "@type": "LocationFeatureSpecification", name, value: true });
    return {
        "@type": "VacationRental", "@id": `${SITE_URL}/#casa`, identifier: info.cir || "light-blue-anguillara",
        name: "Light Blue", alternateName: "Light Blue Anguillara", url: `${SITE_URL}/`,
        description: info.description || AUTO_DESCRIPTION, additionalType: "Apartment",
        ...(info.phone && { telephone: info.phone }), ...(info.email && { email: info.email }),
        ...(m && { address: { "@type": "PostalAddress", streetAddress: m[1], postalCode: m[2], addressLocality: m[3].trim(), addressRegion: "RM", addressCountry: "IT" } }),
        geo: { "@type": "GeoCoordinates", latitude: GEO.lat, longitude: GEO.lon },
        ...(photos.length && { image: photos }),
        ...(info.checkin_time && { checkinTime: info.checkin_time }), ...(info.checkout_time && { checkoutTime: info.checkout_time }),
        containsPlace: {
            "@type": "Accommodation", additionalType: "EntirePlace",
            occupancy: { "@type": "QuantitativeValue", value: 4 }, numberOfBedrooms: 1, numberOfBathroomsTotal: 1,
            bed: [{ "@type": "BedDetails", numberOfBeds: 1, typeOfBed: "Matrimoniale" }, { "@type": "BedDetails", numberOfBeds: 1, typeOfBed: "Divano letto" }],
            amenityFeature: ["Wi-Fi", "Aria condizionata", "Cucina", "Vista lago"].map(amenity),
        },
    };
}

/** { title, description, canonical, index, jsonLd, googleCode } della pagina richiesta. */
export function seoFor(path, { info, gallery } = {}) {
    const page = PAGES[path];
    const own = info?.seo || {};
    if (!page) {
        return { title: isPrivatePath(path) ? "Light Blue | Anguillara" : "Pagina non trovata | Light Blue Anguillara",
            description: AUTO_DESCRIPTION, canonical: null, index: false, jsonLd: null };
    }
    const canonical = `${SITE_URL}${path}`;
    const seo = { title: page.title || own.title || AUTO_TITLE, description: page.description || own.description || AUTO_DESCRIPTION,
        canonical, index: true, googleCode: path === "/" ? own.google_code : null, jsonLd: null };
    const graph = [];
    if (path === "/") {
        graph.push({ "@type": "WebSite", "@id": `${SITE_URL}/#sito`, url: `${SITE_URL}/`, name: "Light Blue Anguillara", alternateName: "Light Blue", inLanguage: "it" });
        if (info) graph.push(lodging(info, gallery));
        if (own.faq?.length) {
            graph.push({ "@type": "FAQPage", "@id": `${SITE_URL}/#domande`,
                mainEntity: own.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
        }
    } else {
        graph.push({ "@type": "BreadcrumbList", itemListElement: [
            { "@type": "ListItem", position: 1, name: "Light Blue", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: page.name, item: canonical } ] });
    }
    seo.jsonLd = { "@context": "https://schema.org", "@graph": graph };
    return seo;
}
