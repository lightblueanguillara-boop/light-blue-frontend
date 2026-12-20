import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import {
    Euro, MoonStar, CalendarCheck, Percent, Inbox, MessageCircle, Star, ClipboardList,
    ArrowUpRight, ArrowDownRight, LogIn, LogOut, ChevronRight, CheckCircle2,
} from "lucide-react";
import { api } from "../../lib/api";

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const GIORNI = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
const ACQUA = "#2FA4C7";
const INK = "#2A333C";
const MUTED = "#7B8794";
const GRID = "#E7EDF0";

const isoToday = () => new Date().toLocaleDateString("sv-SE");
const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };
const dayLabel = (iso) => {
    const t = isoToday();
    if (iso === t) return "Oggi";
    if (iso === addDays(t, 1)) return "Domani";
    const d = new Date(`${iso}T12:00:00`);
    return `${GIORNI[d.getDay()].slice(0, 3)} ${d.getDate()} ${MESI[d.getMonth()].slice(0, 3)}`;
};
const nights = (b) => Math.max(0, Math.round((new Date(b.check_out) - new Date(b.check_in)) / 86400000));
const euro0 = (v) => `€ ${Math.round(Number(v || 0)).toLocaleString("it-IT")}`;
const initials = (name) => (name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");

function greeting() {
    const h = new Date().getHours();
    return h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
}

function statusPill(b) {
    if (b.status === "external") {
        const src = b.source === "booking" ? "Booking" : b.source === "airbnb" ? "Airbnb" : "Esterna";
        return <span className="pill bg-violet-100 text-violet-700">{src}</span>;
    }
    if (b.status === "confirmed") {
        if (b.payment_status === "deposit_paid") return <span className="pill bg-amber-100 text-amber-800">Acconto</span>;
        return <span className="pill bg-emerald-100 text-emerald-700">Confermata</span>;
    }
    if (b.status === "awaiting_payment" || b.status === "pending") return <span className="pill bg-amber-100 text-amber-800">Attende pagamento</span>;
    if (b.status === "request") return <span className="pill bg-sky-100 text-sky-800">Richiesta</span>;
    return null;
}

function Trend({ now, prev }) {
    if (!prev) return null;
    const pct = Math.round(((now - prev) / prev) * 100);
    const up = pct >= 0;
    const Icon = up ? ArrowUpRight : ArrowDownRight;
    return (
        <span className={`inline-flex items-center gap-0.5 text-xs font-semibold rounded-full px-1.5 py-0.5 ${up ? "text-emerald-700 bg-emerald-50" : "text-rose-700 bg-rose-50"}`}
              title="Rispetto agli stessi mesi dell'anno prima">
            <Icon size={12} strokeWidth={2.4} />{up ? "+" : ""}{pct}%
        </span>
    );
}

function Kpi({ icon: Icon, tone, label, value, trend, hint, testid }) {
    return (
        <div className="admin-card bg-white border border-lake-border p-4 sm:p-5 flex flex-col gap-3" data-testid={testid}>
            <div className="flex items-center justify-between">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${tone}`}><Icon size={19} strokeWidth={1.9} /></span>
                {trend}
            </div>
            <div>
                <p className="font-display text-2xl sm:text-[28px] text-lake-ink leading-tight tabular-nums">{value}</p>
                <p className="text-xs sm:text-sm text-lake-ink/55 mt-0.5">{label}</p>
                {hint && <p className="text-[11px] text-lake-ink/40 mt-0.5">{hint}</p>}
            </div>
        </div>
    );
}

const SOURCES = [
    { key: "site", label: "Sito e prenotazioni manuali", color: "#2FA4C7" },
    { key: "airbnb", label: "Airbnb", color: "#E0565B" },
    { key: "booking", label: "Booking", color: "#2B4C8C" },
];
const shortDate = (iso) => { const d = new Date(`${iso}T12:00:00`); return `${d.getDate()} ${MESI[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };

/** Da dove arrivano i soldi e soggiorni Airbnb/Booking finiti a cui manca l'importo. */
function IncomeSources({ totals, missing }) {
    const by = totals.revenue_by_source || {};
    return (
        <section className="admin-card bg-white border border-lake-border p-5 sm:p-6" data-testid="income-sources">
            <h2 className="font-display text-lg text-lake-ink font-normal">Da dove arrivano gli incassi</h2>
            <p className="text-xs text-lake-ink/50">Ultimi 12 mesi, per mese di arrivo. Airbnb e Booking passano solo le date: gli importi li scrivi tu.</p>
            <ul className="mt-4 space-y-3">
                {SOURCES.map((x) => {
                    const v = by[x.key] || 0;
                    const pct = totals.revenue > 0 ? Math.round((v / totals.revenue) * 100) : 0;
                    return (
                        <li key={x.key} data-testid={`income-${x.key}`}>
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                                <span className="text-lake-ink/75">{x.label}</span>
                                <span className="font-semibold text-lake-ink tabular-nums whitespace-nowrap">{euro0(v)} <span className="font-normal text-xs text-lake-ink/50">{pct}%</span></span>
                            </div>
                            <div className="h-2 mt-1 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true"><div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: x.color }} /></div>
                        </li>
                    );
                })}
            </ul>
            {missing.length > 0 && (
                <div className="mt-5 rounded-xl bg-amber-50 border border-amber-200 p-4" data-testid="missing-payouts">
                    <p className="text-sm text-amber-900"><strong>{missing.length === 1 ? "Manca l'importo di 1 soggiorno finito" : `Mancano gli importi di ${missing.length} soggiorni finiti`}</strong>: il totale vero può essere più alto.</p>
                    <ul className="mt-2 divide-y divide-amber-200/70">
                        {missing.slice(0, 5).map((m) => (
                            <li key={m.id}>
                                <Link to={`/admin/bookings?open=${encodeURIComponent(m.id)}`} className="flex items-center justify-between gap-3 py-2.5 text-sm text-amber-900 hover:underline">
                                    <span>{m.source === "booking" ? "Booking" : "Airbnb"} · {shortDate(m.check_in)} → {shortDate(m.check_out)}</span>
                                    <span className="font-semibold whitespace-nowrap">Scrivi</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    {missing.length > 5 && <p className="text-xs text-amber-900/80 mt-1">Compilati questi, compariranno gli altri.</p>}
                </div>
            )}
        </section>
    );
}

function ChartTip({ active, payload, kind }) {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload;
    return (
        <div className="rounded-xl bg-lake-ink text-white text-xs px-3 py-2 shadow-lg">
            <p className="opacity-70 capitalize">{p.long}</p>
            <p className="font-semibold text-sm mt-0.5">{kind === "revenue" ? euro0(p.revenue) : `${p.nights} ${p.nights === 1 ? "notte" : "notti"}`}</p>
            {kind === "revenue" && (p.airbnb > 0 || p.booking > 0) && SOURCES.filter((x) => p[x.key] > 0).map((x) => (
                <p key={x.key} className="opacity-80">{x.key === "site" ? "Sito" : x.label}: {euro0(p[x.key])}</p>
            ))}
        </div>
    );
}

export default function AdminOverview() {
    const [data, setData] = useState(null);
    const [badges, setBadges] = useState({});
    const [bookings, setBookings] = useState([]);

    useEffect(() => {
        api.get("/admin/analytics").then((r) => {
            const monthly = r.data.monthly.map((m) => ({
                ...m,
                short: MESI[m.month - 1].slice(0, 3),
                long: `${MESI[m.month - 1]} ${m.year}`,
            }));
            setData({ ...r.data, monthly });
        });
        api.get("/admin/badges").then((r) => setBadges(r.data)).catch(() => {});
        api.get("/admin/bookings").then((r) => setBookings(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    }, []);

    const today = isoToday();
    const { arrivals, departures } = useMemo(() => {
        const live = bookings.filter((b) => ["confirmed", "external", "awaiting_payment", "pending"].includes(b.status));
        const limit = addDays(today, 14);
        return {
            arrivals: live.filter((b) => b.check_in >= today && b.check_in <= limit).sort((a, b) => a.check_in.localeCompare(b.check_in)).slice(0, 5),
            departures: live.filter((b) => b.check_out === today || b.check_out === addDays(today, 1)).sort((a, b) => a.check_out.localeCompare(b.check_out)),
        };
    }, [bookings, today]);

    if (!data) return <div className="p-4 sm:p-10 text-lake-ink/50 italic">Caricamento...</div>;
    const t = data.totals;
    const todo = [
        { n: badges.requests ?? t.open_requests, one: "richiesta di prenotazione da valutare", many: "richieste di prenotazione da valutare", to: "/admin/bookings", icon: ClipboardList, testid: "todo-requests" },
        { n: badges.whatsapp, one: "WhatsApp da inviare", many: "WhatsApp da inviare", to: "/admin/whatsapp", icon: MessageCircle, testid: "todo-whatsapp" },
        { n: badges.reviews ?? t.reviews_pending, one: "recensione da approvare", many: "recensioni da approvare", to: "/admin/reviews", icon: Star, testid: "todo-reviews" },
        { n: badges.inbox ?? t.new_messages, one: "messaggio nuovo", many: "messaggi nuovi", to: "/admin/inbox", icon: Inbox, testid: "todo-inbox" },
    ].filter((x) => x.n > 0);
    const occupancy = Math.min(100, Math.round((t.nights / 365) * 100));
    const now = new Date();

    return (
        <div className="p-4 sm:p-8 lg:p-10 space-y-6 sm:space-y-8 max-w-[1400px]" data-testid="admin-overview-page">
            {/* saluto */}
            <div>
                <p className="text-sm text-lake-ink/50">{GIORNI[now.getDay()][0].toUpperCase() + GIORNI[now.getDay()].slice(1)} {now.getDate()} {MESI[now.getMonth()]}</p>
                <h1 className="font-display text-3xl sm:text-4xl text-lake-ink mt-1">{greeting()}!</h1>
            </div>

            <div className="grid lg:grid-cols-5 gap-4 sm:gap-6">
                {/* da fare */}
                <section className="lg:col-span-2 rounded-3xl p-5 sm:p-6 text-white bg-gradient-to-br from-[#2FA4C7] to-[#43BCC4] shadow-[0_18px_40px_-22px_rgba(47,164,199,0.9)] relative overflow-hidden"
                         data-testid="todo-card">
                    <span aria-hidden="true" className="absolute -right-10 -top-12 w-44 h-44 rounded-full bg-white/10" />
                    <span aria-hidden="true" className="absolute right-8 -bottom-16 w-36 h-36 rounded-full bg-white/10" />
                    <h2 className="relative font-display text-xl font-normal">Da fare</h2>
                    {todo.length ? (
                        <div className="relative mt-4 space-y-2">
                            {todo.map((x) => (
                                <Link key={x.to} to={x.to} data-testid={x.testid}
                                      className="flex items-center gap-3 rounded-2xl bg-white/15 hover:bg-white/25 transition-colors px-3.5 py-3">
                                    <x.icon size={18} strokeWidth={2} className="shrink-0" />
                                    <span className="text-sm font-medium"><strong className="text-base">{x.n}</strong> {x.n === 1 ? x.one : x.many}</span>
                                    <span className="ml-auto text-[11px] font-bold bg-white text-[#2490B0] rounded-full px-2.5 py-1">Apri</span>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <p className="relative mt-4 flex items-center gap-2 text-white/90" data-testid="todo-empty">
                            <CheckCircle2 size={20} /> Tutto in ordine: niente da fare per ora.
                        </p>
                    )}
                </section>

                {/* arrivi e partenze */}
                <section className="lg:col-span-3 admin-card bg-white border border-lake-border p-5 sm:p-6" data-testid="arrivals-card">
                    <div className="flex items-center justify-between">
                        <h2 className="font-display text-xl text-lake-ink font-normal">Arrivi e partenze</h2>
                        <Link to="/admin/calendar" className="text-sm font-semibold text-lake-blue hover:underline flex items-center gap-0.5">Calendario <ChevronRight size={15} /></Link>
                    </div>
                    {!arrivals.length && !departures.length ? (
                        <p className="mt-6 text-sm text-lake-ink/50">Nessun arrivo nei prossimi 14 giorni.</p>
                    ) : (
                        <ul className="mt-4 divide-y divide-lake-border/70">
                            {departures.map((b) => (
                                <li key={`d-${b.id}`} className="py-3 flex items-center gap-3">
                                    <span className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0"><LogOut size={17} /></span>
                                    <Link to={`/admin/bookings?open=${encodeURIComponent(b.id)}`} className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold text-lake-ink truncate">{b.guest_name || "Ospite"}</p>
                                        <p className="text-xs text-lake-ink/55">Parte {dayLabel(b.check_out).toLowerCase()}</p>
                                    </Link>
                                    {statusPill(b)}
                                </li>
                            ))}
                            {arrivals.map((b) => (
                                <li key={`a-${b.id}`} className="py-3 flex items-center gap-3">
                                    <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2FA4C7] to-[#9AD3E3] text-white text-xs font-bold flex items-center justify-center shrink-0">
                                        {b.status === "external" ? <LogIn size={16} /> : initials(b.guest_name)}
                                    </span>
                                    <Link to={`/admin/bookings?open=${encodeURIComponent(b.id)}`} className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold text-lake-ink truncate">{b.guest_name || "Ospite"}</p>
                                        <p className="text-xs text-lake-ink/55">
                                            <span className={b.check_in === today ? "text-lake-blue font-semibold" : ""}>{dayLabel(b.check_in)}</span>
                                            {" · "}{nights(b)} {nights(b) === 1 ? "notte" : "notti"}
                                        </p>
                                    </Link>
                                    {statusPill(b)}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            {/* numeri */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <Kpi testid="stat-revenue" icon={Euro} tone="bg-sky-50 text-[#2490B0]" label="Incassato ultimi 12 mesi" value={euro0(t.revenue)} hint={data.missing_payouts?.length ? "mancano importi Airbnb/Booking" : "sito, Airbnb e Booking, tolti i rimborsi"}
                     trend={t.revenue_comparable && <Trend now={t.revenue} prev={t.revenue_prev} />} />
                <Kpi testid="stat-nights" icon={MoonStar} tone="bg-violet-50 text-violet-600" label="Notti prenotate (12 mesi)" value={t.nights}
                     trend={<Trend now={t.nights} prev={t.nights_prev} />} />
                <Kpi testid="stat-occupancy" icon={Percent} tone="bg-emerald-50 text-emerald-600" label="Occupazione (12 mesi)" value={`${occupancy}%`}
                     hint="notti occupate su 365" />
                <Kpi testid="stat-confirmed" icon={CalendarCheck} tone="bg-amber-50 text-amber-600" label="Prenotazioni confermate" value={t.confirmed_bookings} />
            </div>

            <IncomeSources totals={t} missing={data.missing_payouts || []} />

            {/* grafici */}
            <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
                <section className="admin-card bg-white border border-lake-border p-5 sm:p-6" data-testid="chart-revenue">
                    <h2 className="font-display text-lg text-lake-ink font-normal">Incassato per mese</h2>
                    <p className="text-xs text-lake-ink/50">Sito, Airbnb e Booking, per mese di arrivo</p>
                    <div className="h-56 sm:h-64 mt-4 -ml-2">
                        <ResponsiveContainer>
                            <AreaChart data={data.monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor={ACQUA} stopOpacity={0.35} />
                                        <stop offset="100%" stopColor={ACQUA} stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke={GRID} vertical={false} />
                                <XAxis dataKey="short" stroke={MUTED} fontSize={11} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                                <YAxis stroke={MUTED} fontSize={11} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => `€${v}`} allowDecimals={false} />
                                <Tooltip content={<ChartTip kind="revenue" />} cursor={{ stroke: ACQUA, strokeOpacity: 0.3 }} />
                                <Area type="monotone" dataKey="revenue" stroke={ACQUA} strokeWidth={2.5} fill="url(#rev)" dot={false}
                                      activeDot={{ r: 5, fill: ACQUA, stroke: "#fff", strokeWidth: 2 }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </section>
                <section className="admin-card bg-white border border-lake-border p-5 sm:p-6" data-testid="chart-occupancy">
                    <h2 className="font-display text-lg text-lake-ink font-normal">Notti occupate per mese</h2>
                    <p className="text-xs text-lake-ink/50">Sito, prenotazioni manuali, Airbnb e Booking</p>
                    <div className="h-56 sm:h-64 mt-4 -ml-2">
                        <ResponsiveContainer>
                            <BarChart data={data.monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="nts" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor={INK} stopOpacity={0.9} />
                                        <stop offset="100%" stopColor={INK} stopOpacity={0.6} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke={GRID} vertical={false} />
                                <XAxis dataKey="short" stroke={MUTED} fontSize={11} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                                <YAxis stroke={MUTED} fontSize={11} tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                                <Tooltip content={<ChartTip kind="nights" />} cursor={{ fill: "rgba(47,164,199,0.08)" }} />
                                <Bar dataKey="nights" fill="url(#nts)" radius={[8, 8, 3, 3]} maxBarSize={28} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>
            </div>
        </div>
    );
}
