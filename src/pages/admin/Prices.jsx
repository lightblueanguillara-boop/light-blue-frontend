import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Sparkles, Euro, CalendarRange, Search, CreditCard, CalendarCheck, ShieldCheck } from "lucide-react";
import { api } from "../../lib/api";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Switch } from "../../components/ui/switch";
import LastMinuteBanner from "../../components/site/LastMinuteBanner";
import InfoTip from "../../components/admin/InfoTip";
import { Textarea } from "../../components/ui/textarea";
import { PRICE_FIELDS } from "../../lib/priceFields";

// campi di questa pagina: si salvano solo questi (Impostazioni non li tocca)
const FIELDS = PRICE_FIELDS;
const PRIORITY = [[1, "Normale"], [2, "Alta"], [3, "Massima"]];
const YEAR = new Date().getFullYear();
const euro = (v) => `€ ${Number(v || 0).toLocaleString("it-IT", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

// una tariffa salva le date «MM-GG» (ogni anno) o «AAAA-MM-GG» (solo un anno): nell'editor sono sempre date complete
const toInput = (v) => (v && v.length === 5 ? `${YEAR}-${v}` : v || "");
const fromInput = (v, yearly) => (yearly ? v.slice(5) : v);

function Card({ icon: Icon, title, children, testid }) {
    return (
        <section className="admin-card bg-white border border-lake-border p-5 sm:p-7 space-y-5" data-testid={testid}>
            <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-lake-blue/10 text-lake-blue flex items-center justify-center"><Icon size={19} strokeWidth={1.8} /></span>
                <h2 className="font-display text-xl text-lake-ink font-normal">{title}</h2>
            </div>
            {children}
        </section>
    );
}

function RateRow({ r, i, onChange, onRemove }) {
    const yearly = (r.start_date || "").length !== 10;
    const setYearly = (y) => onChange(i, {
        start_date: y ? toInput(r.start_date).slice(5) : toInput(r.start_date),
        end_date: y ? toInput(r.end_date).slice(5) : toInput(r.end_date),
    });
    return (
        <div className="rounded-2xl border border-lake-border p-4 space-y-3" data-testid={`rate-row-${i}`}>
            <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[180px]"><Label>Nome del periodo</Label><Input value={r.name} maxLength={80} onChange={(e) => onChange(i, { name: e.target.value })} placeholder="Es. Alta stagione" /></div>
                <div className="w-36"><Label>Prezzo a notte</Label><Input type="number" min="1" value={r.price_per_night} onChange={(e) => onChange(i, { price_per_night: parseFloat(e.target.value || 0) })} /></div>
                <button onClick={() => onRemove(i)} data-testid={`delete-rate-${i}`} aria-label="Elimina periodo"
                        className="h-10 px-3 inline-flex items-center gap-1.5 text-sm text-rose-600 rounded-xl hover:bg-rose-50"><Trash2 size={16} /> Elimina</button>
            </div>
            <div className="grid sm:grid-cols-4 gap-3">
                <div><Label>Dal</Label><Input type="date" value={toInput(r.start_date)} onChange={(e) => e.target.value && onChange(i, { start_date: fromInput(e.target.value, yearly) })} /></div>
                <div><Label>Al (compreso)</Label><Input type="date" value={toInput(r.end_date)} onChange={(e) => e.target.value && onChange(i, { end_date: fromInput(e.target.value, yearly) })} /></div>
                <div><Label className="inline-flex items-center">Si ripete<InfoTip label="Ogni anno o solo quell'anno">«Ogni anno»: il periodo torna da solo ogni anno sulle stesse date, anche a cavallo d'anno (es. dal 20 dicembre al 6 gennaio). «Solo quell'anno»: vale per le date esatte che hai scelto e poi non torna più (es. un ponte particolare).</InfoTip></Label>
                    <select value={yearly ? "y" : "n"} onChange={(e) => setYearly(e.target.value === "y")} className="mt-1 w-full h-10 rounded-xl border border-input bg-white px-3 text-sm">
                        <option value="y">Ogni anno</option>
                        <option value="n">Solo quell'anno</option>
                    </select></div>
                <div><Label className="inline-flex items-center">Priorità
                        <InfoTip label="Cos'è la priorità">
                            Serve solo quando due periodi si sovrappongono: in quel giorno vale il prezzo del periodo con la priorità più alta.
                            <span className="block mt-2">Esempio: «Estate» 1 giugno–31 agosto a €150 (Normale) e «Ferragosto» 10–20 agosto a €200 (Alta): il 15 agosto costa €200, il 5 agosto €150.</span>
                            <span className="block mt-2">Se i periodi non si sovrappongono, lascia «Normale». A parità di priorità vince quello più in alto nella lista.</span>
                        </InfoTip>
                    </Label>
                    <select value={Math.min(3, r.priority || 1)} onChange={(e) => onChange(i, { priority: parseInt(e.target.value, 10) })} className="mt-1 w-full h-10 rounded-xl border border-input bg-white px-3 text-sm">
                        {PRIORITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select></div>
            </div>
            {yearly && (r.start_date || "") > (r.end_date || "") && (
                <p className="text-xs text-lake-ink/55">Periodo a cavallo d'anno: vale dal {r.start_date.split("-").reverse().join("/")} al {r.end_date.split("-").reverse().join("/")} dell'anno dopo.</p>
            )}
        </div>
    );
}


/** Come si prenota: su richiesta o immediata, e i tempi. */
function BookingRules({ s, update }) {
    const mode = s.booking_mode || "request";
    return (
        <Card icon={CalendarCheck} title="Come si prenota" testid="prices-booking-mode">
            <div className="grid md:grid-cols-2 gap-3">
                {[
                    { v: "request", t: "Su richiesta", d: "L'ospite invia una richiesta, tu la accetti o rifiuti dal pannello. Se accetti riceve il link per pagare." },
                    { v: "instant", t: "Immediata", d: "L'ospite paga subito con Stripe e la prenotazione è confermata senza il tuo intervento. Più veloce, ma non puoi scegliere." },
                ].map((o) => (
                    <button type="button" key={o.v} onClick={() => update({ booking_mode: o.v })} data-testid={`mode-${o.v}`} aria-pressed={mode === o.v}
                        className={`text-left p-4 rounded-2xl border-2 transition-all ${mode === o.v ? "border-lake-blue bg-lake-blue/5" : "border-lake-border hover:border-lake-border/70"}`}>
                        <p className="font-bold text-lake-ink">{o.t}</p>
                        <p className="text-sm text-lake-ink/65 mt-1">{o.d}</p>
                    </button>
                ))}
            </div>
            {mode === "request" && (
                <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                        <Label className="inline-flex items-center">Ore per rispondere a una richiesta<InfoTip label="Tempo per rispondere">Mentre aspetti di rispondere, quelle date restano bloccate per l'ospite. Se non rispondi entro questo tempo la richiesta si chiude da sola, l'ospite riceve un'email e le date tornano libere. Ti arriva un avviso sul telefono prima della scadenza.</InfoTip></Label>
                        <Input type="number" min={1} max={168} data-testid="s-hold-hours" value={s.request_hold_hours ?? 24} onChange={(e) => update({ request_hold_hours: parseInt(e.target.value || 0, 10) })} />
                        <p className="text-xs text-lake-ink/55 mt-1">Intanto le date restano bloccate (da 1 a 168 ore).</p>
                    </div>
                    <div>
                        <Label className="inline-flex items-center">Ore per pagare dopo che hai accettato<InfoTip label="Tempo per pagare">Dopo che accetti, l'ospite ha questo tempo per pagare con il link ricevuto. Se non paga, la prenotazione si chiude da sola e le date tornano libere. Massimo 24 ore: è un limite di Stripe.</InfoTip></Label>
                        <Input type="number" min={1} max={24} data-testid="s-payment-hours" value={s.payment_link_hours ?? 24} onChange={(e) => update({ payment_link_hours: parseInt(e.target.value || 0, 10) })} />
                        <p className="text-xs text-lake-ink/55 mt-1">Massimo 24 ore (limite di Stripe).</p>
                    </div>
                </div>
            )}
        </Card>
    );
}

/** Disdetta: giorni di disdetta gratuita (tariffa rimborsabile) e sconto della non rimborsabile. */
function CancellationRules({ s, update }) {
    const n = Number(s.free_cancellation_days) || 10;
    const ex = new Date(); ex.setDate(ex.getDate() + 60);
    const lim = new Date(ex); lim.setDate(lim.getDate() - n);
    const fmt = (d) => d.toLocaleDateString("it-IT", { day: "numeric", month: "long" });
    return (
        <Card icon={ShieldCheck} title="Disdetta e tariffe" testid="prices-cancellation">
            <p className="text-sm text-lake-ink/70 leading-relaxed">
                Quando prenota, l'ospite sceglie tra due tariffe: <strong>rimborsabile</strong> (può disdire gratis fino a qualche giorno prima)
                e <strong>non rimborsabile</strong> (costa meno, ma se disdice non riceve niente).
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
                <div><Label className="inline-flex items-center">Disdetta gratuita fino a quanti giorni prima dell'arrivo<InfoTip label="Come funziona la disdetta gratuita">Con la tariffa rimborsabile l'ospite riceve indietro tutto se disdice almeno questi giorni prima dell'arrivo; dopo, nessun rimborso. Vale per le prenotazioni nuove: quelle già fatte tengono la regola accettata dall'ospite quando ha prenotato. Il numero compare sul sito, nelle Condizioni e nelle email, e lo usa il pulsante «Cancella e rimborsa».</InfoTip></Label>
                    <Input data-testid="s-free-cancel-days" type="number" min="1" max="60" value={s.free_cancellation_days ?? 10} onChange={(e) => update({ free_cancellation_days: parseInt(e.target.value || 0, 10) })} />
                    <p className="text-xs text-lake-ink/55 mt-1">Es.: arrivo il {fmt(ex)} → rimborso completo se disdice entro il {fmt(lim)}.</p></div>
                <div><Label className="inline-flex items-center">Sconto tariffa non rimborsabile (%)<InfoTip label="Come funziona la tariffa non rimborsabile">Chi sceglie la tariffa non rimborsabile paga meno, ma se cancella non riceve nessun rimborso. Si somma al last minute: prima si toglie lo sconto last minute, poi questo. Esempio: notte €100, last minute 15% → €85, non rimborsabile 5% → €80,75.</InfoTip></Label><Input data-testid="s-non-refundable-discount" type="number" min="0" max="90" step="0.5" value={s.non_refundable_discount_percent ?? 5} onChange={(e) => update({ non_refundable_discount_percent: parseFloat(e.target.value || 0) })} />
                    <p className="text-xs text-lake-ink/55 mt-1">Es. 5%: una notte a €100 diventa €95 per chi rinuncia al rimborso.</p></div>
            </div>
        </Card>
    );
}

/** Come pagano gli ospiti: acconto online + saldo, pagamento in struttura. Entrambi spenti di base. */
function PaymentOptions({ s, update }) {
    const pct = Number(s.deposit_percent) || 0;
    const days = Number(s.balance_due_days) || 10;
    const cancelDays = Number(s.free_cancellation_days) || 10;
    const example = 360;
    const dep = Math.round(example * pct) / 100;
    const instant = s.booking_mode === "instant";
    const toggleRow = (key, label, testid) => (
        <div className="flex items-center gap-3">
            <Switch data-testid={testid} checked={!!s[key]} onCheckedChange={(v) => update({ [key]: v })} />
            <span className="text-sm font-semibold text-lake-ink">{label}</span>
        </div>
    );
    return (
        <Card icon={CreditCard} title="Come pagano gli ospiti" testid="prices-payments">
            <p className="text-sm text-lake-ink/70 leading-relaxed">
                Di base l'ospite paga <strong>tutto online</strong>, con la carta, quando accetti la sua richiesta.
                Qui puoi aggiungere altri due modi: se li accendi, l'ospite sceglie quello che preferisce quando prenota.
                Valgono solo per la <strong>tariffa rimborsabile</strong>: la non rimborsabile si paga sempre tutta subito.
            </p>

            <div className="rounded-2xl border border-lake-border p-4 space-y-4" data-testid="payments-deposit">
                {toggleRow("deposit_enabled", s.deposit_enabled ? "Acconto online: attivo" : "Acconto online: spento", "s-deposit-enabled")}
                <div className={`grid sm:grid-cols-2 gap-4 ${s.deposit_enabled ? "" : "opacity-50"}`}>
                    <div><Label className="inline-flex items-center">Acconto (%)<InfoTip label="Come funziona l'acconto">Per confermare la prenotazione l'ospite paga online questa percentuale del totale. Il resto (il saldo) lo paga online più tardi, con un link personale che gli mandiamo noi.</InfoTip></Label>
                        <Input data-testid="s-deposit" type="number" min="1" max="99" disabled={!s.deposit_enabled} value={s.deposit_percent} onChange={(e) => update({ deposit_percent: parseFloat(e.target.value || 0) })} /></div>
                    <div><Label className="inline-flex items-center">Saldo entro quanti giorni prima dell'arrivo<InfoTip label="Quanti giorni scegliere">Ti consigliamo lo stesso numero della disdetta gratuita (qui sopra): così l'ospite paga il saldo proprio quando i soldi diventano non rimborsabili, e non devi restituirgli il saldo se disdice in tempo. Chi prenota quando mancano meno giorni di questi paga tutto subito. Vale per le prenotazioni nuove: quelle già fatte tengono la loro scadenza.</InfoTip></Label>
                        <Input data-testid="s-balance-days" type="number" min="1" max="60" disabled={!s.deposit_enabled} value={s.balance_due_days ?? 10} onChange={(e) => update({ balance_due_days: parseInt(e.target.value || 0, 10) })} /></div>
                </div>
                {s.deposit_enabled && days !== cancelDays && (
                    <p className="text-xs text-amber-800 bg-amber-50 rounded-xl p-3" data-testid="balance-days-hint">
                        La disdetta gratuita è di {cancelDays} giorni e il saldo scade {days} giorni prima dell'arrivo.
                        {days > cancelDays
                            ? " Chi paga il saldo e poi disdice in tempo va rimborsato anche del saldo."
                            : " Per qualche giorno l'ospite non può più disdire gratis, ma non ha ancora pagato il saldo."}
                        {" "}Di solito conviene lo stesso numero.
                    </p>
                )}
                {s.deposit_enabled && pct > 0 && pct < 100 && (
                    <div className="text-xs text-lake-ink/70 rounded-xl bg-lake-cream p-3 space-y-1" data-testid="deposit-example">
                        <p><strong>Esempio</strong> con un soggiorno da {euro(example)}:</p>
                        <p>1. per confermare l'ospite paga l'acconto di <strong>{euro(dep)}</strong>;</p>
                        <p>2. {days + 3} giorni prima dell'arrivo riceve in automatico email e WhatsApp con il link per il saldo di <strong>{euro(example - dep)}</strong>;</p>
                        <p>3. il saldo va pagato entro {days} giorni prima dell'arrivo. Se non arriva, l'ospite riceve un promemoria e tu un avviso: decidi tu cosa fare, niente si cancella da solo.</p>
                        <p className="text-lake-ink/55">Chi prenota quando mancano {days} giorni o meno all'arrivo paga tutto subito.</p>
                    </div>
                )}
            </div>

            <div className="rounded-2xl border border-lake-border p-4 space-y-3" data-testid="payments-property">
                {toggleRow("pay_at_property_enabled", s.pay_at_property_enabled ? "Pagamento in struttura: attivo" : "Pagamento in struttura: spento", "s-property-enabled")}
                <p className="text-xs text-lake-ink/70 leading-relaxed">
                    L'ospite può scegliere di pagare tutto all'arrivo. Quando accetti la sua richiesta la prenotazione è subito confermata,
                    senza nessun pagamento online. Quando ti paga, apri la prenotazione e premi «Segna come pagata».
                </p>
                <p className="text-xs text-amber-800 bg-amber-50 rounded-xl p-3">
                    Attenzione: se l'ospite non si presenta non incassi nulla e le date sono rimaste bloccate.
                </p>
                {instant && s.pay_at_property_enabled && (
                    <p className="text-xs text-rose-700">Il sito ora è in modalità «pagamento immediato»: il pagamento in struttura compare solo con le prenotazioni su richiesta (vedi «Come si prenota» qui sopra).</p>
                )}
            </div>
        </Card>
    );
}

export default function AdminPrices() {
    const [s, setS] = useState(null);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [lm, setLm] = useState(null);
    const [checkDate, setCheckDate] = useState(new Date().toLocaleDateString("sv-SE"));
    const [checkPrice, setCheckPrice] = useState(null);

    const loadPreview = () => api.get("/villa/last-minute").then((r) => setLm(r.data)).catch(() => {});
    useEffect(() => {
        api.get("/admin/settings").then((r) => setS(r.data)).catch(() => toast.error("Impostazioni non caricate"));
        loadPreview();
    }, []);
    if (!s) return <div className="p-4 sm:p-10 text-lake-ink/50 italic">Caricamento...</div>;
    const update = (patch) => { setS({ ...s, ...patch }); setDirty(true); };
    const rates = s.seasonal_rates || [];
    const setRate = (i, patch) => { const next = [...rates]; next[i] = { ...next[i], ...patch }; update({ seasonal_rates: next }); };
    const addRate = () => update({ seasonal_rates: [...rates, { id: crypto.randomUUID(), name: "Alta stagione", start_date: "07-01", end_date: "08-31", price_per_night: Math.round((s.default_price_per_night || 120) * 1.3), priority: 2 }] });
    const removeRate = (i) => update({ seasonal_rates: rates.filter((_, j) => j !== i) });

    const save = async () => {
        setSaving(true);
        try {
            const body = Object.fromEntries(FIELDS.filter((f) => f in s).map((f) => [f, s[f]]));
            body.last_minute_end_date = s.last_minute_end_date || "";
            const r = await api.put("/admin/settings", body);
            setS(r.data && r.data.id ? r.data : s);
            setDirty(false);
            toast.success("Prezzi e offerte salvati");
            loadPreview();
            setCheckPrice(null);
        } catch (e) {
            const d = e?.response?.data?.detail;
            toast.error(typeof d === "string" ? `Non salvato: ${d}` : "Non salvato: controlla i campi");
        } finally { setSaving(false); }
    };

    const check = async () => {
        try {
            const next = new Date(`${checkDate}T12:00:00`); next.setDate(next.getDate() + 1);
            const r = await api.post(`/quote?check_in=${checkDate}&check_out=${next.toLocaleDateString("sv-SE")}`);
            setCheckPrice(r.data);
        } catch (e) { toast.error(e?.response?.data?.detail || "Prezzo non calcolato"); }
    };

    return (
        <div className="p-4 sm:p-8 lg:p-10 space-y-6 max-w-5xl" data-testid="admin-prices-page">
            <div>
                <p className="overline">Prezzi</p>
                <h1 className="font-display text-3xl sm:text-4xl text-lake-ink mt-1">Prezzi e offerte</h1>
                <p className="text-sm text-lake-ink/65 mt-2 max-w-2xl">
                    Come si calcola il prezzo di una notte: se nel <a href="/admin/calendar" className="underline">Calendario</a> hai messo un prezzo personalizzato vale quello,
                    altrimenti la tariffa stagionale di quel periodo, altrimenti il prezzo base. Poi, se è attiva, si toglie l'offerta last minute.
                    Qui trovi anche come si prenota, la disdetta e come pagano gli ospiti.
                </p>
            </div>

            <BookingRules s={s} update={update} />

            <CancellationRules s={s} update={update} />

            <Card icon={Euro} title="Prezzo base e imposta di soggiorno" testid="prices-base">
                <div className="grid sm:grid-cols-2 gap-4">
                    <div><Label className="inline-flex items-center">Prezzo base a notte (€)<InfoTip label="Cos'è il prezzo base">Vale solo nei giorni che non hanno una tariffa stagionale e a cui non hai dato un prezzo a mano nel Calendario. Se c'è un prezzo nel Calendario vince quello, poi la tariffa stagionale, infine il prezzo base.</InfoTip></Label><Input data-testid="s-price" type="number" min="1" value={s.default_price_per_night} onChange={(e) => update({ default_price_per_night: parseFloat(e.target.value || 0) })} />
                        <p className="text-xs text-lake-ink/55 mt-1">Vale nei giorni senza tariffa stagionale.</p></div>
                    <div><Label className="inline-flex items-center">Imposta di soggiorno<InfoTip label="Imposta di soggiorno">Testo che l'ospite legge nel modulo di prenotazione e nelle Condizioni. Il sito non la aggiunge al prezzo: si paga in loco. Lascia vuoto se non è prevista.</InfoTip></Label>
                        <Textarea rows={2} data-testid="s-legal-tourist-tax" placeholder="Es.: Imposta di soggiorno di € X a persona per notte, da pagare in loco. Esenti i minori di 10 anni." value={s.tourist_tax_note || ""} onChange={(e) => update({ tourist_tax_note: e.target.value })} /></div>
                </div>
            </Card>

            <PaymentOptions s={s} update={update} />

            <Card icon={CalendarRange} title="Tariffe stagionali" testid="prices-seasonal">
                <p className="text-sm text-lake-ink/65">Periodi con un prezzo diverso dal base, per esempio l'estate o le feste. «Ogni anno» si ripete da solo;
                    «Solo quell'anno» vale per le date esatte. Se due periodi si sovrappongono vince quello con priorità più alta.</p>
                <div className="space-y-3">
                    {rates.map((r, i) => <RateRow key={r.id || i} r={r} i={i} onChange={setRate} onRemove={removeRate} />)}
                    {!rates.length && <p className="text-sm text-lake-ink/55">Nessuna tariffa stagionale: tutte le notti costano il prezzo base.</p>}
                </div>
                <button onClick={addRate} data-testid="add-rate-btn" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-lake-border text-sm font-semibold text-lake-blue hover:bg-lake-blue/5">
                    <Plus size={15} /> Aggiungi periodo
                </button>
                <div className="rounded-2xl bg-lake-cream p-4 flex flex-wrap items-end gap-3">
                    <div><Label>Controlla il prezzo di una notte</Label><Input type="date" value={checkDate} onChange={(e) => { setCheckDate(e.target.value); setCheckPrice(null); }} /></div>
                    <button onClick={check} disabled={dirty} className="h-10 px-4 rounded-xl bg-white border border-lake-border text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"><Search size={15} /> Calcola</button>
                    {dirty && <p className="text-xs text-lake-ink/55">Salva prima le modifiche.</p>}
                    {checkPrice && (
                        <p className="text-sm text-lake-ink" data-testid="check-price">
                            Notte del {checkDate.split("-").reverse().join("/")}: <strong>{euro(checkPrice.refundable_total)}</strong>
                            {checkPrice.last_minute_saving > 0 && <> (prezzo pieno {euro(checkPrice.full_total)}, con last minute −{checkPrice.last_minute_percent}%)</>}
                            {" "}· non rimborsabile {euro(checkPrice.non_refundable_total)}
                        </p>
                    )}
                </div>
            </Card>

            <Card icon={Sparkles} title="Offerta last minute" testid="prices-last-minute">
                <div className="text-sm text-lake-ink/70 space-y-2 leading-relaxed">
                    <p><strong>Come funziona.</strong> Quando è attiva, le notti da oggi ai prossimi giorni indicati costano meno della percentuale scelta.
                        Ogni giorno la finestra si sposta in avanti da sola. Le notti più lontane restano a prezzo pieno.
                        Lo sconto vale anche sui prezzi personalizzati e si somma a quello della tariffa non rimborsabile.</p>
                    <p>In home compare una fascia con lo sconto, fino a quale notte vale e i periodi liberi in quei giorni (fino a 4).
                        Con una data di fine, dopo quel giorno l'offerta si spegne da sola.</p>
                </div>
                <div className="flex items-center gap-3 rounded-2xl border border-lake-border p-3">
                    <Switch data-testid="s-lm-enabled" checked={!!s.last_minute_enabled} onCheckedChange={(v) => update({ last_minute_enabled: v })} />
                    <span className="text-sm font-semibold text-lake-ink">{s.last_minute_enabled ? "Offerta attiva: prezzi scontati e fascia in home" : "Offerta spenta"}</span>
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                    <div><Label>Sconto (%)</Label><Input data-testid="s-lm-discount" type="number" min="0" max="90" value={s.last_minute_discount_percent ?? 15} onChange={(e) => update({ last_minute_discount_percent: parseFloat(e.target.value || 0) })} /></div>
                    <div><Label className="inline-flex items-center">Notti in offerta: da oggi ai prossimi … giorni<InfoTip label="Come si sposta la finestra">La finestra si sposta in avanti da sola ogni giorno. Esempio con 14: oggi 7 dicembre sono scontate le notti fino al 21 dicembre, domani fino al 22, e così via. Le notti più lontane restano a prezzo pieno.</InfoTip></Label><Input data-testid="s-lm-window" type="number" min="1" max="90" value={s.last_minute_window_days ?? 14} onChange={(e) => update({ last_minute_window_days: parseInt(e.target.value || 0, 10) })} /></div>
                    <div><Label className="inline-flex items-center">Si spegne da sola dopo il (facoltativo)<InfoTip label="Data di fine dell'offerta">È l'ultimo giorno in cui si può prenotare con lo sconto: il giorno dopo l'offerta si spegne da sola, la fascia sparisce dalla home e i prezzi tornano pieni. Le prenotazioni già fatte non cambiano prezzo. Lascia vuoto per tenerla accesa finché non la spegni tu.</InfoTip></Label>
                        <div className="flex gap-2">
                            <Input data-testid="s-lm-end" type="date" value={s.last_minute_end_date || ""} onChange={(e) => update({ last_minute_end_date: e.target.value })} />
                            {s.last_minute_end_date && <button onClick={() => update({ last_minute_end_date: "" })} className="text-xs text-lake-ink/60 underline shrink-0">Togli</button>}
                        </div>
                        <p className="text-xs text-lake-ink/55 mt-1">Ultimo giorno per prenotare con lo sconto.</p></div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                    <div><Label>Titolo della fascia</Label><Input data-testid="s-lm-title" maxLength={80} value={s.last_minute_title || ""} onChange={(e) => update({ last_minute_title: e.target.value })} /></div>
                    <div><Label>Sottotitolo</Label><Input data-testid="s-lm-subtitle" maxLength={140} value={s.last_minute_subtitle || ""} onChange={(e) => update({ last_minute_subtitle: e.target.value })} /></div>
                </div>
                <div>
                    <p className="text-xs font-semibold text-lake-ink/70 mb-2">Anteprima della fascia in home {dirty ? "(si aggiorna dopo il salvataggio)" : "(come la vedono gli ospiti adesso)"}</p>
                    {lm?.enabled ? <LastMinuteBanner data={lm} preview />
                        : <p className="text-sm text-lake-ink/55 rounded-2xl border border-dashed border-lake-border p-5 text-center">L'offerta è spenta: in home la fascia non compare.</p>}
                </div>
            </Card>

            <div className="sticky admin-sticky-bottom z-20 -mx-4 sm:mx-0 px-4 sm:px-0 py-3 bg-lake-cream/95 backdrop-blur">
                <button onClick={save} disabled={saving || !dirty} data-testid="save-prices-btn"
                        className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-lake-blue text-white text-sm font-semibold disabled:opacity-50">
                    {saving ? "Salvataggio..." : dirty ? "Salva prezzi e offerte" : "Tutto salvato"}
                </button>
            </div>
        </div>
    );
}
