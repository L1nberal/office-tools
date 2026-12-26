import { SITE } from "@/lib/site";

const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU",
  "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
];

const consentKeys = ["ad_storage", "ad_user_data", "ad_personalization", "analytics_storage"];
const all = (value: string) => Object.fromEntries(consentKeys.map((k) => [k, value]));

/**
 * The setup script adds Google's scripts itself, so they can never run before the
 * consent defaults are in place. Consent starts denied in Europe until the visitor answers the message that
 * AdSense's "Privacy & messaging" shows. Nothing here loads without an ID.
 */
export function GoogleTags() {
  if (!SITE.gaId && !SITE.adsClient) return null;
  const sources = [
    SITE.gaId && `https://www.googletagmanager.com/gtag/js?id=${SITE.gaId}`,
    SITE.adsClient && `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${SITE.adsClient}`,
  ].filter(Boolean);
  const setup = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)};
gtag('consent','default',${JSON.stringify({ ...all("denied"), region: CONSENT_REGIONS, wait_for_update: 500 })});
gtag('consent','default',${JSON.stringify(all("granted"))});
gtag('js',new Date());${SITE.gaId ? `gtag('config',${JSON.stringify(SITE.gaId)});` : ""}
${JSON.stringify(sources)}.forEach(function(src){var s=document.createElement('script');s.async=true;s.src=src;if(src.indexOf('adsbygoogle')>0)s.crossOrigin='anonymous';document.head.appendChild(s)});`;
  // Text pages carry someone's message in their address, which must not reach Google.
  return <script dangerouslySetInnerHTML={{ __html: `if(!/^(\\/vi)?\\/t$/.test(location.pathname)){${setup.replace("function gtag(){", "window.gtag=function(){")}}` }} />;
}
