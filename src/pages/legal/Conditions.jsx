import { Link } from "react-router-dom";
import LegalLayout, { Field, useVillaInfo } from "./LegalLayout";

export default function Conditions() {
    const i = useVillaInfo() || {};
    const cancelDays = i.free_cancellation_days || 10;
    return (
        <LegalLayout title="Condizioni di prenotazione" updated="14-12-2026">
            <p>
                Le presenti condizioni regolano le prenotazioni effettuate tramite questo sito per l'alloggio{" "}
                <strong>{i.name || "Light Blue - Anguillara Sabazia"}</strong>, situato in <Field value={i.address} />,
                identificato dal Codice Identificativo Nazionale (CIN) <Field value={i.cir} />{i.cir_regional ? <> e dal Codice Identificativo Regionale (CIR) {i.cir_regional}</> : null}.
            </p>

            <h2>1. Gestore</h2>
            <p>
                <Field value={i.legal_owner_name} /> {i.legal_owner_tax_id ? <> — P. IVA {i.legal_owner_tax_id}</> : null} —{" "}
                <Field value={i.legal_owner_address} /> — email <Field value={i.email} />
                {i.phone ? <> — tel. {i.phone}</> : null}.
            </p>

            <h2>2. Prenotazione e prezzo</h2>
            <ul>
                <li>
                    <strong>Prenotazione su richiesta</strong>: quando il sito opera su richiesta, l'invio del modulo non
                    costituisce una prenotazione e non comporta alcun addebito. Le date restano riservate per il tempo
                    indicato nella pagina di prenotazione{i.request_hold_hours ? ` (${i.request_hold_hours} ore)` : ""}. Se
                    il gestore accetta, ricevi via email un link di pagamento valido per il tempo indicato
                    {i.payment_link_hours ? ` (${i.payment_link_hours} ore)` : ""}: la prenotazione è confermata solo quando
                    hai pagato l'importo richiesto dal link (l'intero importo o, se lo hai scelto, l'acconto). Se la
                    richiesta viene rifiutata o scade, le date tornano disponibili.
                </li>
                <li>
                    <strong>Prenotazione immediata</strong>: quando il sito opera con pagamento immediato, la prenotazione
                    è confermata al termine del pagamento online.
                </li>
                <li>
                    Il prezzo mostrato prima del pagamento è il prezzo totale del soggiorno per le date e il numero di
                    ospiti indicati, comprensivo di tutti i costi obbligatori, salvo l'eventuale imposta di soggiorno
                    indicata al punto 4.
                </li>
                <li>
                    In entrambi i casi riceverai una email di conferma con il riepilogo del soggiorno.
                </li>
                {i.deposit_enabled && (
                    <li>
                        <strong>Acconto e saldo</strong>: con la Tariffa Rimborsabile, se mancano più di{" "}
                        {i.balance_due_days || 10} giorni all'arrivo, puoi scegliere di pagare subito un acconto
                        {i.deposit_percent ? ` del ${i.deposit_percent}%` : ""} del prezzo totale. Il saldo va pagato online
                        entro {i.balance_due_days || 10} giorni prima dell'arrivo, con un link personale che ti inviamo via
                        email. Se il saldo non viene pagato entro la scadenza, il gestore può cancellare la prenotazione
                        applicando le condizioni di cancellazione della tariffa (punto 3) come se la disdetta fosse arrivata
                        in quel momento.
                    </li>
                )}
                {i.pay_at_property_enabled && i.booking_mode !== "instant" && (
                    <li>
                        <strong>Pagamento in struttura</strong>: con la Tariffa Rimborsabile puoi scegliere di pagare
                        l'intero importo all'arrivo, in struttura. In questo caso la prenotazione è confermata quando il
                        gestore accetta la richiesta, senza alcun pagamento online. Se non puoi più venire, avvisa il
                        gestore almeno {cancelDays} giorni prima dell'arrivo.
                    </li>
                )}
                <li>I pagamenti online avvengono con carta tramite Stripe. Il sito non conserva i dati della carta.</li>
            </ul>

            <h2>3. Tariffe e cancellazione</h2>
            <ul>
                <li>
                    <strong>Tariffa Rimborsabile</strong>: cancellazione gratuita con rimborso del 100% dell'importo
                    pagato se la disdetta arriva almeno {cancelDays} giorni prima della data di arrivo. Per disdette successive o
                    in caso di mancata presentazione non è previsto alcun rimborso. Vale la regola indicata al momento
                    della prenotazione e riportata nell'email di conferma.
                </li>
                <li>
                    <strong>Tariffa Non Rimborsabile</strong>: prezzo scontato; in caso di cancellazione, modifica o
                    mancata presentazione l'importo pagato non è rimborsabile.
                </li>
                <li>
                    Per disdire scrivi a <Field value={i.email} /> indicando nome e date della prenotazione. I rimborsi
                    dovuti vengono effettuati sullo stesso metodo di pagamento.
                </li>
                <li>
                    Trattandosi di un servizio di alloggio con data determinata, non si applica il diritto di recesso di
                    14 giorni previsto per i contratti a distanza (art. 59, comma 1, lett. n, D.Lgs. 206/2005 - Codice
                    del Consumo). Restano valide le condizioni di cancellazione della tariffa scelta.
                </li>
            </ul>

            <h2>4. Imposta di soggiorno</h2>
            <p>
                {i.tourist_tax_note
                    ? i.tourist_tax_note
                    : "L'eventuale imposta di soggiorno prevista dal Comune non è compresa nel prezzo e si paga in struttura."}
            </p>

            <h2>5. Arrivo e soggiorno</h2>
            <ul>
                <li>
                    All'arrivo è obbligatorio presentare un documento d'identità valido per ogni ospite: per legge il
                    gestore deve comunicare le generalità degli ospiti alla Questura (art. 109 T.U.L.P.S.).
                </li>
                <li>Il numero di ospiti non può superare quello indicato nella prenotazione e comunque 4 persone, bambini compresi.</li>
                <li>
                    {i.checkin_time && i.checkout_time
                        ? <>Il check-in è possibile dalle {i.checkin_time} e il check-out va fatto entro le {i.checkout_time}. Orari diversi vanno concordati prima con il gestore.</>
                        : "Gli orari di arrivo e partenza vengono concordati con il gestore dopo la prenotazione."}
                </li>
            </ul>

            <h2>6. Reclami e foro competente</h2>
            <p>
                Per qualsiasi reclamo scrivi a <Field value={i.email} />: risponderemo il prima possibile. Per le
                controversie con i consumatori è competente il giudice del luogo di residenza o domicilio del
                consumatore, come previsto dal Codice del Consumo.
            </p>

            <h2>7. Privacy</h2>
            <p>
                I dati forniti con la prenotazione sono trattati come descritto nell'
                <Link to="/privacy">Informativa privacy</Link>.
            </p>
        </LegalLayout>
    );
}
