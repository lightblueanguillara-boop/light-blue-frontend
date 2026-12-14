import "@/App.css";
import { Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import AppSplash from "./components/AppSplash";
import SeoHead from "./components/SeoHead";
import { lazyPage } from "./lib/lazyPage";

import Home from "./pages/Home";
const Booking = lazyPage(() => import("./pages/Booking"));
const PaymentSuccess = lazyPage(() => import("./pages/PaymentSuccess"));
const PaymentCancel = lazyPage(() => import("./pages/PaymentCancel"));
const BalancePay = lazyPage(() => import("./pages/BalancePay"));
const Privacy = lazyPage(() => import("./pages/legal/Privacy"));
const Cookie = lazyPage(() => import("./pages/legal/Cookie"));
const Conditions = lazyPage(() => import("./pages/legal/Conditions"));
const Unsubscribe = lazyPage(() => import("./pages/Unsubscribe"));
const ShortLink = lazyPage(() => import("./pages/ShortLink"));
const ReviewForm = lazyPage(() => import("./pages/ReviewForm"));

const WhatToSee = lazyPage(() => import("./pages/WhatToSee"));
const GettingHere = lazyPage(() => import("./pages/GettingHere"));
const NotFound = lazyPage(() => import("./pages/NotFound"));

const AdminLogin = lazyPage(() => import("./pages/admin/Login"));
const AdminLayout = lazyPage(() => import("./pages/admin/Layout"));
const AdminOverview = lazyPage(() => import("./pages/admin/Overview"));
const AdminBookings = lazyPage(() => import("./pages/admin/Bookings"));
const AdminCalendar = lazyPage(() => import("./pages/admin/Calendar"));
const AdminInbox = lazyPage(() => import("./pages/admin/Inbox"));
const AdminCRM = lazyPage(() => import("./pages/admin/CRM"));
const AdminMarketing = lazyPage(() => import("./pages/admin/Marketing"));
const AdminSettings = lazyPage(() => import("./pages/admin/Settings"));
const AdminGallery = lazyPage(() => import("./pages/admin/Gallery"));
const AdminWhatsApp = lazyPage(() => import("./pages/admin/WhatsApp"));
const AdminMessages = lazyPage(() => import("./pages/admin/Messages"));
const AdminReviews = lazyPage(() => import("./pages/admin/Reviews"));
const AdminPrices = lazyPage(() => import("./pages/admin/Prices"));
const AdminSeo = lazyPage(() => import("./pages/admin/Seo"));
const AdminPayments = lazyPage(() => import("./pages/admin/Payments"));

const FIRST_PAGE = { "/book": Booking, "/privacy": Privacy, "/cookie": Cookie, "/condizioni": Conditions, "/cosa-vedere": WhatToSee, "/come-arrivare": GettingHere };
/** Scarica la pagina d'arrivo prima del primo disegno: finché non è pronta resta visibile l'HTML mandato dal server. */
export function preloadPage(path) {
    const pages = /^\/admin\/?$/.test(path) ? [AdminLayout, AdminOverview] : [FIRST_PAGE[path]].filter(Boolean);
    return Promise.all(pages.map((p) => p.preload())).catch(() => {});
}

const Loading = () => <div className="min-h-screen bg-lake-cream" />;

function RequireAuth({ children }) {
    const token = localStorage.getItem("lv_admin_token");
    if (!token) return <Navigate to="/admin/login" replace />;
    return children;
}

function App() {
    return (
        <div className="App">
            <AppSplash />
            <Toaster position="top-right" richColors />
            <BrowserRouter>
                <SeoHead />
                <Suspense fallback={<Loading />}>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/book" element={<Booking />} />
                    <Route path="/payment/success" element={<PaymentSuccess />} />
                    <Route path="/payment/cancel" element={<PaymentCancel />} />
                    <Route path="/saldo/:token" element={<BalancePay />} />
                    <Route path="/cosa-vedere" element={<WhatToSee />} />
                    <Route path="/come-arrivare" element={<GettingHere />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/cookie" element={<Cookie />} />
                    <Route path="/condizioni" element={<Conditions />} />
                    <Route path="/disiscrizione" element={<Unsubscribe />} />
                    <Route path="/l/:code" element={<ShortLink />} />
                    <Route path="/recensione/:token" element={<ReviewForm />} />

                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route
                        path="/admin"
                        element={
                            <RequireAuth>
                                <AdminLayout />
                            </RequireAuth>
                        }
                    >
                        <Route index element={<AdminOverview />} />
                        <Route path="calendar" element={<AdminCalendar />} />
                        <Route path="bookings" element={<AdminBookings />} />
                        <Route path="inbox" element={<AdminInbox />} />
                        <Route path="whatsapp" element={<AdminWhatsApp />} />
                        <Route path="messages" element={<AdminMessages />} />
                        <Route path="reviews" element={<AdminReviews />} />
                        <Route path="prezzi" element={<AdminPrices />} />
                        <Route path="pagamenti" element={<AdminPayments />} />
                        <Route path="crm" element={<AdminCRM />} />
                        <Route path="marketing" element={<AdminMarketing />} />
                        <Route path="gallery" element={<AdminGallery />} />
                        <Route path="seo" element={<AdminSeo />} />
                        <Route path="settings" element={<AdminSettings />} />
                    </Route>
                    <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
            </BrowserRouter>
        </div>
    );
}

export default App;
