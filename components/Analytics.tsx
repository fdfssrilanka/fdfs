import Script from "next/script";
import { GTM_ID } from "@/lib/site";
import { analyticsInit } from "@/lib/analytics-init";

// Visitors in these places get no analytics cookies (consent would be needed); everywhere else analytics is on.
const CONSENT_REGIONS = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" ");

/**
 * Google Tag Manager, installed the way Google documents it: consent defaults first, then the container loader
 * (which pushes gtm.start itself), plus the no-script frame. Google Analytics and its events are set up inside the
 * container; the site sends its click events with gtag('event') from trackEvent in lib/track.ts, which the container's Google tag picks up. Renders nothing when GTM_ID is empty.
 */
export default function Analytics() {
  if (!GTM_ID) return null;
  const init = analyticsInit(GTM_ID, CONSENT_REGIONS);
  return (
    <>
      <Script id="gtm" strategy="lazyOnload">{init}</Script>
      <noscript>
        <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
      </noscript>
    </>
  );
}
