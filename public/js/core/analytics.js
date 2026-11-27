import { getSiteConfig } from './config.js';

let analyticsInitialized = false;

/**
 * Initializes Google Analytics 4 and Google Ads gtag only when real IDs are configured
 * and the user has accepted analytics cookies.
 */
export async function initAnalytics() {
  if (analyticsInitialized) return;

  const consent = localStorage.getItem('sr_cookie_consent');
  if (consent !== 'accepted') return;

  const config = await getSiteConfig();
  const ga4Id = config?.google?.ga4MeasurementId?.trim();
  const adsId = config?.google?.adsConversionId?.trim();
  const primaryId = ga4Id || adsId;

  if (!primaryId) return;

  analyticsInitialized = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());

  if (ga4Id) window.gtag('config', ga4Id);
  if (adsId) window.gtag('config', adsId);

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(primaryId)}`;
  document.head.appendChild(script);
}

/**
 * Fires conversion tracking events for enquiry form submissions or WhatsApp clicks.
 * @param {'enquiry_submit' | 'whatsapp_click'} eventName
 * @param {Record<string, string>} [params]
 */
export async function trackConversion(eventName, params = {}) {
  if (typeof window.gtag !== 'function') return;

  window.gtag('event', eventName, params);

  const config = await getSiteConfig();
  const adsId = config?.google?.adsConversionId?.trim();
  if (!adsId) return;

  const label =
    eventName === 'enquiry_submit'
      ? config?.google?.adsFormLabel?.trim()
      : config?.google?.adsWhatsappLabel?.trim();

  if (label) {
    window.gtag('event', 'conversion', { send_to: `${adsId}/${label}` });
  }
}
