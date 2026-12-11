import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import AppSplash from "./components/AppSplash";

import Home from "./pages/Home";
import Booking from "./pages/Booking";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentCancel from "./pages/PaymentCancel";
import BalancePay from "./pages/BalancePay";
import Privacy from "./pages/legal/Privacy";
import Cookie from "./pages/legal/Cookie";
import Conditions from "./pages/legal/Conditions";
import Unsubscribe from "./pages/Unsubscribe";
import ShortLink from "./pages/ShortLink";
import ReviewForm from "./pages/ReviewForm";

import AdminLogin from "./pages/admin/Login";
import AdminLayout from "./pages/admin/Layout";
import AdminOverview from "./pages/admin/Overview";
import AdminBookings from "./pages/admin/Bookings";
import AdminCalendar from "./pages/admin/Calendar";
import AdminInbox from "./pages/admin/Inbox";
import AdminCRM from "./pages/admin/CRM";
import AdminMarketing from "./pages/admin/Marketing";
import AdminSettings from "./pages/admin/Settings";
import AdminGallery from "./pages/admin/Gallery";
import AdminWhatsApp from "./pages/admin/WhatsApp";
import AdminMessages from "./pages/admin/Messages";
import AdminReviews from "./pages/admin/Reviews";
import AdminPrices from "./pages/admin/Prices";
import AdminPayments from "./pages/admin/Payments";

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
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/book" element={<Booking />} />
                    <Route path="/payment/success" element={<PaymentSuccess />} />
                    <Route path="/payment/cancel" element={<PaymentCancel />} />
                    <Route path="/saldo/:token" element={<BalancePay />} />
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
                        <Route path="settings" element={<AdminSettings />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </div>
    );
}

export default App;
