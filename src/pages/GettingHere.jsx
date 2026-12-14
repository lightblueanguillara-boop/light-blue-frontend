import { useVillaInfo } from "./legal/LegalLayout";
import GuideLayout, { Block } from "../components/site/GuideLayout";
import { GEO } from "../lib/seo";

export default function GettingHere() {
    const info = useVillaInfo() || {};
    const out = "underline underline-offset-4";
    return (
        <GuideLayout overline="Come arrivare" title="Come arrivare ad Anguillara Sabazia da Roma"
            other={["/cosa-vedere", "Cosa vedere nei dintorni"]}
            intro="Anguillara Sabazia è a nord-ovest di Roma, sul Lago di Bracciano. Da Roma si arriva in treno, senza cambi dalle stazioni della linea FL3, oppure in auto.">
            <Block title="In treno: linea FL3">
                <p>La stazione si chiama <strong>Anguillara</strong> ed è sulla linea regionale FL3, tra Roma e Viterbo. A Roma il treno ferma, tra le altre, a Roma Ostiense, Roma Trastevere, Roma San Pietro e Valle Aurelia.</p>
                <p><strong>Da Roma Termini</strong> si prende la metro A fino a Valle Aurelia e lì si sale sul treno FL3.</p>
                <p>La stazione è fuori dal centro storico. Il bus parte dal piazzale davanti alla stazione, e si può comprare un biglietto unico treno + bus. Orari e biglietti sono sul sito di <a className={out} href="https://www.trenitalia.com/it/regionale/collegamenti-regionale/anguillara-sabazia-citta.html" target="_blank" rel="noopener noreferrer">Trenitalia</a>.</p>
            </Block>
            <Block title="In auto">
                <p>Imposta sul navigatore l'indirizzo della casa{info.address ? <>: <strong>{info.address}</strong></> : null}. Siamo nel centro storico: prima di partire chiedici dove conviene lasciare l'auto.</p>
                <p><a className={out} href={`https://www.google.com/maps/dir/?api=1&destination=${GEO.lat},${GEO.lon}`} target="_blank" rel="noopener noreferrer">Apri le indicazioni stradali</a></p>
            </Block>
            <Block title="Dagli aeroporti">
                <p>Da Fiumicino puoi prendere un treno fino a Roma Trastevere o Roma Ostiense e lì cambiare con la linea FL3. Da Ciampino conviene raggiungere Roma Termini e proseguire come sopra.</p>
            </Block>
            <Block title="Arrivo alla casa">
                <p>Dopo la prenotazione ti mandiamo le istruzioni per entrare.{info.phone ? <> Per qualsiasi dubbio chiamaci al <a className={out} href={`tel:${info.phone.replace(/\s/g, "")}`}>{info.phone}</a>.</> : null}</p>
            </Block>
        </GuideLayout>
    );
}
