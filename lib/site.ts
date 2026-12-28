export const SITE_URL = "https://fdfs.lk";
export const SITE_NAME = "fdfs.lk";
export const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Public address for general enquiries, shown on the legal pages and the About page. NEXT_PUBLIC_CONTACT_EMAIL overrides it. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "fdfssrilanka@gmail.com";
/** Where advertisers write (the /advertise page). Set NEXT_PUBLIC_ADVERTISE_EMAIL (for example advertise@fdfs.lk once its mail works) to use a separate address; otherwise the contact address is used. The page hides its email buttons while this is empty. */
export const ADVERTISE_EMAIL = process.env.NEXT_PUBLIC_ADVERTISE_EMAIL || CONTACT_EMAIL;
/** Google Tag Manager container (GTM-XXXXXXX). Google Analytics runs from inside it. Set NEXT_PUBLIC_GTM_ID to "off" to load nothing; the analytics wording on the legal pages follows this. */
const gtm = process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-TG6DLS2K";
export const GTM_ID = gtm === "off" ? "" : gtm;
export const LEGAL_UPDATED = "8 December 2026";
