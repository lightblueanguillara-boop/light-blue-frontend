/** Impostazioni che si modificano (e si salvano) solo nella pagina «Prezzi e offerte»: Impostazioni non le tocca. */
export const PRICE_FIELDS = [
    "default_price_per_night", "tourist_tax_note",
    "booking_mode", "request_hold_hours", "payment_link_hours",
    "free_cancellation_days", "non_refundable_discount_percent",
    "deposit_enabled", "deposit_percent", "balance_due_days", "pay_at_property_enabled",
    "seasonal_rates",
    "last_minute_enabled", "last_minute_discount_percent", "last_minute_window_days", "last_minute_end_date",
    "last_minute_title", "last_minute_subtitle",
];

/** Come sopra, per la pagina «Google e SEO». */
export const SEO_FIELDS = ["seo_title", "seo_description", "seo_google_code", "seo_faq"];
