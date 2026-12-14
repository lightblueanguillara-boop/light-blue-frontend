const isCloudinary = (url) => /res\.cloudinary\.com\/.+\/upload\//.test(url || "");

/** Foto di Cloudinary nella misura e nel formato più leggeri per lo schermo; le altre restano come sono. */
export function photoUrl(url, width) {
    return isCloudinary(url) ? url.replace("/upload/", `/upload/c_limit,w_${width},f_auto,q_auto/`) : url;
}
export function photoSrcSet(url) {
    return isCloudinary(url) ? [400, 640, 960, 1280].map((w) => `${photoUrl(url, w)} ${w}w`).join(", ") : undefined;
}
export const photoAlt = (img) => img.alt || img.caption || "Foto di Light Blue, casa vacanze ad Anguillara Sabazia";
