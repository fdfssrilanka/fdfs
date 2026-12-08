/** localStorage key that marks a browser as the site owner's, so its visits and clicks are not counted. */
export const INTERNAL_KEY = "fdfs_internal";

/**
 * The inline script that starts Google Tag Manager (see components/Analytics.tsx).
 *
 * Open any page with ?internal=1 to switch analytics off in that browser, and ?internal=0 to switch it back on.
 * The choice is kept in localStorage; a short note on the page confirms it. A marked browser loads no Tag Manager at
 * all, so it sends no page views, and trackEvent / trackClick in lib/track.ts skip it as well.
 */
export function analyticsInit(gtmId: string, consentRegions: string[]): string {
  const key = JSON.stringify(INTERNAL_KEY);
  return `var fdfsInternal=false;
try{var m=location.search.match(/[?&]internal=([01])(&|$)/);
if(m){if(m[1]==="1")localStorage.setItem(${key},"1");else localStorage.removeItem(${key});
var n=document.createElement("div");n.textContent=m[1]==="1"?"Analytics is off for this browser":"Analytics is back on for this browser";
n.setAttribute("style","position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#111;color:#fff;padding:10px 16px;font:14px sans-serif;border-radius:6px;z-index:99999");
document.body.appendChild(n);setTimeout(function(){n.remove()},4000);}
fdfsInternal=localStorage.getItem(${key})==="1";}catch(e){}
if(!fdfsInternal){window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};
gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',region:${JSON.stringify(consentRegions)}});
gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtmId)});}`;
}
