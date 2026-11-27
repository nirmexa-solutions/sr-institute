import { getSiteConfig } from '../core/config.js';
import { trackConversion } from '../core/analytics.js';
import { initAnalytics } from '../core/analytics.js';

/**
 * Renders the floating WhatsApp Help button when a public WhatsApp number is configured,
 * or opens the enquiry modal as a helpful fallback.
 */
export async function initWhatsappFloat() {
  const config = await getSiteConfig();
  const waNumber = (config?.whatsapp?.publicNumber || '').replace(/[^\d]/g, '');
  const greeting = encodeURIComponent(
    config?.whatsapp?.defaultGreeting ||
      'Hello SR Institute, I would like to enquire about online tutoring and a free demo class.'
  );

  const btn = document.createElement(waNumber ? 'a' : 'button');
  btn.className = 'whatsapp-float';

  if (waNumber) {
    btn.href = `https://wa.me/${waNumber}?text=${greeting}`;
    btn.target = '_blank';
    btn.rel = 'noopener noreferrer';
    btn.setAttribute('aria-label', 'Chat with SR Institute on WhatsApp');
    btn.addEventListener('click', () => trackConversion('whatsapp_click', { location: 'floating_button' }));
  } else {
    btn.type = 'button';
    btn.setAttribute('data-open-enquiry', '');
    btn.setAttribute('data-title', 'Quick Enquiry & Demo Request');
    btn.setAttribute('data-source', 'Floating Help Button');
    btn.setAttribute('aria-label', 'Open quick enquiry form');
  }

  btn.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 14.07c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.2-.15.32-.29.49-.14.17-.31.38-.44.51-.15.14-.3.3-.13.59.17.29.76 1.26 1.64 2.04 1.13 1 2.08 1.31 2.38 1.46.3.15.47.13.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.34.07.12.07.7-.17 1.38z"/>
    </svg>
    <span>${waNumber ? 'WhatsApp Help' : 'Quick Enquiry'}</span>
  `;

  document.body.appendChild(btn);
}

/**
 * Displays a non-intrusive cookie consent notice until the user makes a choice.
 */
export function initCookieConsent() {
  const existing = localStorage.getItem('sr_cookie_consent');
  if (existing === 'accepted') {
    initAnalytics();
    return;
  }
  if (existing === 'declined') return;

  const banner = document.createElement('aside');
  banner.className = 'cookie-banner';
  banner.setAttribute('aria-label', 'Cookie and privacy notice');
  banner.innerHTML = `
    <p style="margin: 0;">
      We use essential storage and optional analytics cookies to improve your experience. See our
      <a href="/legal/privacy-policy.html" style="color: var(--color-gold);">Privacy Policy</a>.
    </p>
    <div class="cookie-banner__actions">
      <button type="button" class="btn btn--gold btn--sm" id="cookie-accept">Accept</button>
      <button type="button" class="btn btn--outline-light btn--sm" id="cookie-decline">Essential Only</button>
    </div>
  `;

  document.body.appendChild(banner);

  document.getElementById('cookie-accept').addEventListener('click', () => {
    localStorage.setItem('sr_cookie_consent', 'accepted');
    banner.remove();
    initAnalytics();
  });

  document.getElementById('cookie-decline').addEventListener('click', () => {
    localStorage.setItem('sr_cookie_consent', 'declined');
    banner.remove();
  });
}
