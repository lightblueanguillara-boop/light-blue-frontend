import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { logoUrl } from "../../lib/brand";
import { refreshAppBadge, registerServiceWorker } from "../../lib/push";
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
    Menu,
    X,
    MessageCircle,
    MessagesSquare,
    Star,
} from "lucide-react";

const items = [
    { to: "/admin", label: "Panoramica", icon: LayoutDashboard, end: true, testid: "nav-overview" },
    { to: "/admin/calendar", label: "Calendario", icon: CalendarRange, testid: "nav-calendar" },
    { to: "/admin/bookings", label: "Prenotazioni", icon: CalendarDays, testid: "nav-bookings" },
    { to: "/admin/inbox", label: "Inbox", icon: Inbox, testid: "nav-inbox" },
    { to: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle, testid: "nav-whatsapp", badge: "whatsapp" },
    { to: "/admin/messages", label: "Messaggi automatici", icon: MessagesSquare, testid: "nav-messages" },
    { to: "/admin/reviews", label: "Recensioni", icon: Star, testid: "nav-reviews" },
    { to: "/admin/crm", label: "CRM", icon: Users, testid: "nav-crm" },
    { to: "/admin/marketing", label: "Marketing", icon: Mail, testid: "nav-marketing" },
    { to: "/admin/gallery", label: "Media & Galleria", icon: Image, testid: "nav-gallery" },
    { to: "/admin/settings", label: "Impostazioni", icon: Settings, testid: "nav-settings" },
];

export default function AdminLayout() {
    const nav = useNavigate();
    const location = useLocation();
    const email = localStorage.getItem("lv_admin_email");
    const [menuOpen, setMenuOpen] = useState(false);
    const [logoVersion, setLogoVersion] = useState(null);
    const [waPending, setWaPending] = useState(0);

    // contatore dei WhatsApp da inviare: al cambio pagina, quando la coda cambia e ogni minuto
    useEffect(() => {
        const refresh = () => api.get("/admin/whatsapp/count").then((r) => setWaPending(r.data.pending)).catch(() => {});
        refresh();
        const timer = setInterval(refresh, 60000);
        window.addEventListener("wa-count-changed", refresh);
        return () => { clearInterval(timer); window.removeEventListener("wa-count-changed", refresh); };
    }, [location.pathname]);
    useEffect(() => { api.get("/villa/info").then((r) => setLogoVersion(r.data.logo_version || "default")).catch(() => setLogoVersion("default")); }, []);
    const Logo = ({ size }) => (logoVersion ? <img src={logoUrl(logoVersion, 192)} alt="" width={size} height={size} className="rounded-full shrink-0" style={{ width: size, height: size }} /> : <span style={{ width: size, height: size }} className="shrink-0" />);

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

    // su telefono il menu si chiude quando si cambia pagina
    useEffect(() => { setMenuOpen(false); }, [location.pathname]);

    const logout = () => {
        localStorage.removeItem("lv_admin_token");
        localStorage.removeItem("lv_admin_email");
        nav("/admin/login");
    };

    return (
        <div className="min-h-screen lg:flex bg-lake-cream">
            {/* barra superiore solo su schermi piccoli */}
            <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-lake-cream border-b border-lake-border">
                <Link to="/admin" className="flex items-center gap-2 font-display text-lg text-lake-ink"><Logo size={28} />Light Blue <span className="overline ml-1">Admin</span></Link>
                <button onClick={() => setMenuOpen(true)} aria-label={waPending ? `Apri menu (${waPending} WhatsApp da inviare)` : "Apri menu"} data-testid="admin-menu-btn" className="relative p-2 -mr-2 text-lake-ink">
                    {waPending > 0 && <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-green-600" />}
                    <Menu size={22} />
                </button>
            </header>

            {menuOpen && <div className="lg:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setMenuOpen(false)} />}

            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-lake-border bg-lake-cream flex flex-col
                    transition-transform duration-200 ${menuOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
                data-testid="admin-sidebar"
            >
                <div className="flex items-center justify-between border-b border-lake-border">
                    <Link to="/admin" className="px-6 py-6 flex items-center gap-3">
                        <Logo size={36} />
                        <span>
                            <span className="block font-display text-xl text-lake-ink leading-none">Light Blue</span>
                            <span className="block overline mt-1">Admin · Anguillara</span>
                        </span>
                    </Link>
                    <button onClick={() => setMenuOpen(false)} aria-label="Chiudi menu" className="lg:hidden p-4 text-lake-ink/60">
                        <X size={20} />
                    </button>
                </div>
                <nav className="flex-1 p-3 overflow-y-auto">
                    {items.map((it) => (
                        <NavLink
                            key={it.to}
                            to={it.to}
                            end={it.end}
                            data-testid={it.testid}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-2.5 my-1 rounded-sm text-sm transition-all ${
                                    isActive
                                    ? "bg-lake-blue text-white shadow-sm"
                                    : "text-lake-ink hover:bg-white"
                                }`
                            }
                        >
                            <it.icon size={16} strokeWidth={1.5} />
                            {it.label}
                            {it.badge === "whatsapp" && waPending > 0 && (
                                <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-green-600 text-white text-[11px] font-bold flex items-center justify-center" data-testid="nav-whatsapp-count">{waPending}</span>
                            )}
                        </NavLink>
                    ))}
                </nav>
                <div className="p-4 border-t border-lake-border">
                    <p className="text-xs text-lake-ink/60 truncate">{email}</p>
                    <button
                        onClick={logout}
                        data-testid="admin-logout-btn"
                        className="mt-2 flex items-center gap-2 text-sm text-lake-ink hover:text-red-500 transition-colors"
                    >
                        <LogOut size={14} /> Esci
                    </button>
                </div>
            </aside>
            <main className="flex-1 min-w-0 overflow-x-clip">
                <Outlet />
            </main>
        </div>
    );
}
