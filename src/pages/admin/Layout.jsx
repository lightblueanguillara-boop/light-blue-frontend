import { Suspense, useEffect, useState } from "react";
import { api } from "../../lib/api";
import { logoUrl } from "../../lib/brand";
import { refreshAppBadge, registerServiceWorker } from "../../lib/push";
import { useAdminTheme } from "../../lib/adminTheme";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    CalendarDays, CalendarRange,
    Inbox,
    Users,
    Mail,
    Settings,
    LogOut,
    Image,
    Globe,
    X,
    MessageCircle,
    MessagesSquare,
    Star,
    Tag,
    Wallet,
    MoreHorizontal,
    ChevronRight,
} from "lucide-react";

const items = [
    { to: "/admin", label: "Panoramica", short: "Home", icon: LayoutDashboard, end: true, testid: "nav-overview", tab: true },
    { to: "/admin/calendar", label: "Calendario", icon: CalendarRange, testid: "nav-calendar", tab: true },
    { to: "/admin/bookings", label: "Prenotazioni", icon: CalendarDays, testid: "nav-bookings", badge: "requests", tab: true },
    { to: "/admin/inbox", label: "Inbox", icon: Inbox, testid: "nav-inbox", badge: "inbox" },
    { to: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle, testid: "nav-whatsapp", badge: "whatsapp", tab: true },
    { to: "/admin/messages", label: "Messaggi automatici", icon: MessagesSquare, testid: "nav-messages" },
    { to: "/admin/prezzi", label: "Prezzi e offerte", icon: Tag, testid: "nav-prices" },
    { to: "/admin/pagamenti", label: "Pagamenti", icon: Wallet, testid: "nav-payments" },
    { to: "/admin/reviews", label: "Recensioni", icon: Star, testid: "nav-reviews", badge: "reviews" },
    { to: "/admin/crm", label: "CRM", icon: Users, testid: "nav-crm" },
    { to: "/admin/marketing", label: "Marketing", icon: Mail, testid: "nav-marketing" },
    { to: "/admin/gallery", label: "Media & Galleria", icon: Image, testid: "nav-gallery" },
    { to: "/admin/seo", label: "Google e SEO", icon: Globe, testid: "nav-seo" },
    { to: "/admin/settings", label: "Impostazioni", icon: Settings, testid: "nav-settings" },
];
const tabs = items.filter((i) => i.tab);
const more = items.filter((i) => !i.tab);
const BADGE_COLOR = { whatsapp: "bg-green-600", requests: "bg-amber-500", inbox: "bg-lake-blue", reviews: "bg-amber-500" };

function Badge({ kind, n, className = "", testid }) {
    if (!n) return null;
    return (
        <span data-testid={testid}
              className={`min-w-[20px] h-5 px-1.5 rounded-full text-white text-[11px] font-bold flex items-center justify-center ${BADGE_COLOR[kind]} ${className}`}>
            {n > 99 ? "99+" : n}
        </span>
    );
}

export default function AdminLayout() {
    useAdminTheme();
    const nav = useNavigate();
    const location = useLocation();
    const email = localStorage.getItem("lv_admin_email");
    const [moreOpen, setMoreOpen] = useState(false);
    const [logoVersion, setLogoVersion] = useState(null);
    const [badges, setBadges] = useState({});

    // numeri accanto alle voci: al cambio pagina, quando la coda WhatsApp cambia e ogni minuto
    useEffect(() => {
        const refresh = () => api.get("/admin/badges").then((r) => setBadges(r.data)).catch(() => {});
        refresh();
        const timer = setInterval(refresh, 60000);
        window.addEventListener("wa-count-changed", refresh);
        return () => { clearInterval(timer); window.removeEventListener("wa-count-changed", refresh); };
    }, [location.pathname]);
    useEffect(() => { api.get("/villa/info").then((r) => setLogoVersion(r.data.logo_version || "default")).catch(() => setLogoVersion("default")); }, []);
    const Logo = ({ size }) => (logoVersion ? <img src={logoUrl(logoVersion, 192)} alt="" width={size} height={size} className="rounded-full shrink-0 ring-2 ring-white shadow-sm" style={{ width: size, height: size }} /> : <span style={{ width: size, height: size }} className="shrink-0" />);

    // notifiche: service worker, numero sull'icona, navigazione quando si tocca una notifica ad app aperta
    useEffect(() => {
        registerServiceWorker();
        refreshAppBadge();
        const onVisible = () => { if (document.visibilityState === "visible") refreshAppBadge(); };
        const onMessage = (e) => { if (e.data?.type === "navigate" && typeof e.data.url === "string" && e.data.url.startsWith("/admin")) nav(e.data.url); };
        document.addEventListener("visibilitychange", onVisible);
        navigator.serviceWorker?.addEventListener("message", onMessage);
        navigator.serviceWorker?.startMessages?.();   // senza questo i messaggi del service worker restano in coda
        return () => { document.removeEventListener("visibilitychange", onVisible); navigator.serviceWorker?.removeEventListener("message", onMessage); };
    }, [nav]);

    // su telefono il pannello «Altro» si chiude quando si cambia pagina
    useEffect(() => { setMoreOpen(false); }, [location.pathname]);

    const logout = () => {
        localStorage.removeItem("lv_admin_token");
        localStorage.removeItem("lv_admin_email");
        nav("/admin/login");
    };
    const moreCount = more.reduce((n, it) => n + (it.badge ? badges[it.badge] || 0 : 0), 0);
    const moreActive = more.some((it) => location.pathname.startsWith(it.to));

    return (
        <div className="min-h-screen lg:flex bg-lake-cream">
            {/* TELEFONO: barra in alto, leggera */}
            <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 bg-lake-cream/90 backdrop-blur border-b border-lake-border/70"
                    style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 10px)" }}>
                <Link to="/admin" className="flex items-center gap-2.5 font-display text-lg text-lake-ink"><Logo size={30} />Light Blue</Link>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-lake-blue bg-lake-blue/10 rounded-full px-2.5 py-1">Gestione</span>
            </header>

            {/* COMPUTER: menu laterale */}
            <aside className="hidden lg:flex sticky top-0 h-screen w-[264px] shrink-0 flex-col bg-white border-r border-lake-border/80" data-testid="admin-sidebar">
                <Link to="/admin" className="px-6 pt-7 pb-6 flex items-center gap-3">
                    <Logo size={40} />
                    <span>
                        <span className="block font-display text-xl text-lake-ink leading-none">Light Blue</span>
                        <span className="block text-xs text-lake-ink/50 mt-1">Gestione · Anguillara</span>
                    </span>
                </Link>
                <nav className="flex-1 px-3 pb-3 overflow-y-auto space-y-0.5">
                    {items.map((it) => (
                        <NavLink key={it.to} to={it.to} end={it.end} data-testid={it.testid}
                            className={({ isActive }) =>
                                `group flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                                    isActive ? "bg-lake-blue/10 text-lake-blue-dark font-semibold" : "text-lake-ink/75 hover:bg-lake-cream hover:text-lake-ink"}`}>
                            {({ isActive }) => (
                                <>
                                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                                        isActive ? "bg-lake-blue text-white shadow-[0_6px_14px_-8px_rgb(var(--lake-blue))]" : "bg-lake-cream text-lake-ink/60 group-hover:text-lake-ink"}`}>
                                        <it.icon size={16} strokeWidth={1.8} />
                                    </span>
                                    {it.label}
                                    {it.badge && <Badge kind={it.badge} n={badges[it.badge]} className="ml-auto"
                                                        testid={it.badge === "whatsapp" ? "nav-whatsapp-count" : undefined} />}
                                </>
                            )}
                        </NavLink>
                    ))}
                </nav>
                <div className="m-3 p-3 rounded-xl bg-lake-cream flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full bg-gradient-to-br from-lake-blue to-lake-sand text-white text-xs font-bold flex items-center justify-center">
                        {(email || "?")[0].toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="block text-xs text-lake-ink/70 truncate">{email}</span>
                        <button onClick={logout} data-testid="admin-logout-btn" className="flex items-center gap-1.5 text-xs font-semibold text-lake-ink/60 hover:text-red-600 transition-colors">
                            <LogOut size={12} /> Esci
                        </button>
                    </span>
                </div>
            </aside>

            <main className="flex-1 min-w-0 overflow-x-clip pb-24 lg:pb-0">
                <Suspense fallback={<div className="p-10 text-sm text-lake-ink/50">Un momento…</div>}><Outlet /></Suspense>
            </main>

            {/* TELEFONO: barra in basso */}
            <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-lake-border grid grid-cols-5"
                 style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }} data-testid="admin-tabbar" aria-label="Menu principale">
                {tabs.map((it) => (
                    <NavLink key={it.to} to={it.to} end={it.end} data-testid={`tab-${it.testid}`}
                        className={({ isActive }) => `relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[10.5px] font-semibold transition-colors ${isActive ? "text-lake-blue" : "text-lake-ink/50"}`}>
                        {({ isActive }) => (
                            <>
                                {isActive && <span className="absolute top-0 w-8 h-[3px] rounded-b-full bg-lake-blue" />}
                                <span className="relative">
                                    <it.icon size={22} strokeWidth={isActive ? 2.1 : 1.7} />
                                    {it.badge && <Badge kind={it.badge} n={badges[it.badge]} className="absolute -top-2 -right-3 !h-4 !min-w-[16px] !text-[9.5px] ring-2 ring-white" />}
                                </span>
                                {it.short || it.label}
                            </>
                        )}
                    </NavLink>
                ))}
                <button onClick={() => setMoreOpen(true)} data-testid="admin-menu-btn"
                        aria-label={moreCount ? `Altro (${moreCount} da vedere)` : "Altro"}
                        className={`relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[10.5px] font-semibold ${moreActive ? "text-lake-blue" : "text-lake-ink/50"}`}>
                    {moreActive && <span className="absolute top-0 w-8 h-[3px] rounded-b-full bg-lake-blue" />}
                    <span className="relative">
                        <MoreHorizontal size={22} strokeWidth={1.7} />
                        {moreCount > 0 && <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white" />}
                    </span>
                    Altro
                </button>
            </nav>

            {/* TELEFONO: pannello «Altro» che sale dal basso */}
            {moreOpen && (
                <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Altre pagine">
                    <div className="absolute inset-0 bg-lake-ink/40 backdrop-blur-[2px]" onClick={() => setMoreOpen(false)} />
                    <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-3xl shadow-2xl max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-200"
                         style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }} data-testid="admin-more-sheet">
                        <div className="sticky top-0 bg-white pt-3 pb-2 px-5 flex items-center justify-between">
                            <span className="absolute left-1/2 -translate-x-1/2 top-2 w-10 h-1 rounded-full bg-lake-ink/15" />
                            <p className="font-display text-xl text-lake-ink mt-3">Altre pagine</p>
                            <button onClick={() => setMoreOpen(false)} aria-label="Chiudi" className="mt-3 w-9 h-9 rounded-full bg-lake-cream flex items-center justify-center text-lake-ink/70"><X size={18} /></button>
                        </div>
                        <div className="px-3 pb-2">
                            {more.map((it) => (
                                <NavLink key={it.to} to={it.to} data-testid={it.testid}
                                    className={({ isActive }) => `flex items-center gap-3 px-3 py-3 rounded-2xl text-[15px] ${isActive ? "bg-lake-blue/10 text-lake-blue-dark font-semibold" : "text-lake-ink"}`}>
                                    <span className="w-10 h-10 rounded-xl bg-lake-cream flex items-center justify-center text-lake-blue"><it.icon size={19} strokeWidth={1.8} /></span>
                                    {it.label}
                                    <span className="ml-auto flex items-center gap-2">
                                        {it.badge && <Badge kind={it.badge} n={badges[it.badge]} />}
                                        <ChevronRight size={16} className="text-lake-ink/30" />
                                    </span>
                                </NavLink>
                            ))}
                            <div className="mt-2 mx-3 pt-3 border-t border-lake-border flex items-center justify-between">
                                <span className="text-xs text-lake-ink/55 truncate">{email}</span>
                                <button onClick={logout} className="flex items-center gap-1.5 text-sm font-semibold text-red-600 px-2 py-1"><LogOut size={14} /> Esci</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
