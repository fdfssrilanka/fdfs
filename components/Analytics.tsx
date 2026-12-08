import Script from "next/script";
import { GTM_ID } from "@/lib/site";

// Visitors in these places get no analytics cookies (consent would be needed); everywhere else analytics is on.
const CONSENT_REGIONS = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" ");

/**
 * Google Tag Manager, installed the way Google documents it: consent defaults first, then the container loader
 * (which pushes gtm.start itself), plus the no-script frame. Google Analytics and its events are set up inside the
 * container; the site sends its click events with gtag('event') from trackEvent in lib/track.ts, which the container's Google tag picks up. Renders nothing when GTM_ID is empty.
 */
export default function Analytics() {
  if (!GTM_ID) return null;
  const init = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',region:${JSON.stringify(CONSENT_REGIONS)}});
gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(GTM_ID)});`;
  return (
    <>
      <Script id="gtm" strategy="afterInteractive">{init}</Script>
      <noscript>
        <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" />
      </noscript>
    </>
  );
}
