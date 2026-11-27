import { initHeader } from './components/header.js';
import { initFooter } from './components/footer.js';
import { initEnquiryModal } from './components/enquiry-modal.js';
import { initWhatsappFloat, initCookieConsent } from './components/whatsapp-float.js';
import { mountEnquiryForm } from './components/enquiry-form.js';

function initScrollReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  els.forEach((el) => observer.observe(el));
}

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initFooter();
  initEnquiryModal();
  initWhatsappFloat();
  initCookieConsent();
  initScrollReveal();

  const inlineFormMount = document.getElementById('inline-enquiry-form-mount');
  if (inlineFormMount) {
    mountEnquiryForm(inlineFormMount, {
      idPrefix: 'contact-enq',
      source: inlineFormMount.dataset.source || 'Contact Page'
    });
  }
});
