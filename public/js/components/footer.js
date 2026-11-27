import { getSiteConfig } from '../core/config.js';

/**
 * Renders the shared SR Institute footer with verified portal links and contact details.
 */
export async function initFooter() {
  const mount = document.getElementById('site-footer-mount');
  if (!mount) return;

  const config = await getSiteConfig();
  const email = config?.contact?.email?.trim();
  const phone = config?.contact?.phoneDisplay?.trim() || '+91 70792 48804';
  const address =
    config?.contact?.address ||
    'Near Fountain Chowk, Main Ring Road, Dehradun, Uttarakhand – 248001';
  const listings = config?.verifiedListings || {
    sulekha: 'https://www.sulekha.com/sr-institute-dehradun-g-p-o-dehradun-contact-address',
    targetstudy: 'https://targetstudy.com/coaching/36455/sr-institute/',
    kulguru: 'https://www.kulguru.com/coaching-institute/sr-institute-vabqgnwl/videos',
    growfy: 'https://growfy.in/listings/s-r-institute-dehradun-2026-04-14-17-06-32'
  };

  mount.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a class="site-logo" href="/index.html" style="margin-block-end: 0.9rem;">
              <img class="site-logo__img" src="/assets/images/sr-logo-white.png" alt="SR Institute logo" width="46" height="42">
              <span class="site-logo__text">
                <span class="site-logo__name">SR INSTITUTE</span>
                <span class="site-logo__tagline">Learn Beyond Boundaries</span>
              </span>
            </a>
            <p style="font-size: 0.92rem; color: #cbd5e1;">
              Global Online Learning &amp; Skill Development Academy serving KG to Grade 12 learners across international, Indian, and American curricula.
            </p>
            <p style="font-size: 0.85rem; color: #94a3b8; margin-bottom: 0;">
              ${address}
            </p>
          </div>

          <div>
            <h3>Academy</h3>
            <ul class="footer-links">
              <li><a href="/index.html">Home</a></li>
              <li><a href="/about.html">About Us</a></li>
              <li><a href="/how-it-works.html">How It Works</a></li>
              <li><a href="/tutors.html">Our Tutors</a></li>
              <li><a href="/testimonials.html">Testimonials</a></li>
              <li><a href="/contact.html">Contact Us</a></li>
            </ul>
          </div>

          <div>
            <h3>Programmes</h3>
            <ul class="footer-links">
              <li><a href="/tutoring.html">Academic Tutoring (KG–12)</a></li>
              <li><a href="/courses.html">All Signature Programmes</a></li>
              <li><a href="/courses/math-champ.html">Math Champ (50 Sessions)</a></li>
              <li><a href="/courses/public-speaking-creative-writing.html">Public Speaking &amp; Writing</a></li>
              <li><a href="/courses/science-wizard.html">Science Wizard (50 Sessions)</a></li>
              <li><a href="/curricula.html">Global Curricula Coverage</a></li>
            </ul>
          </div>

          <div>
            <h3>Verified Listings &amp; Legal</h3>
            <ul class="footer-links">
              <li><a href="tel:${phone.replace(/[^+\d]/g, '')}">${phone}</a></li>
              ${email ? `<li><a href="mailto:${email}">${email}</a></li>` : ''}
              <li><a href="${listings.targetstudy}" target="_blank" rel="noopener noreferrer">TargetStudy Profile &rarr;</a></li>
              <li><a href="${listings.sulekha}" target="_blank" rel="noopener noreferrer">Sulekha Listing &rarr;</a></li>
              <li><a href="${listings.kulguru}" target="_blank" rel="noopener noreferrer">KulGuru Profile &rarr;</a></li>
              <li><a href="${listings.growfy}" target="_blank" rel="noopener noreferrer">Growfy Listing &rarr;</a></li>
              <li><a href="/legal/privacy-policy.html">Privacy Policy</a></li>
              <li><a href="/legal/terms-and-conditions.html">Terms &amp; Conditions</a></li>
              <li><a href="/legal/refund-policy.html">Cancellation &amp; Refund Policy</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>&copy; <span id="footer-year"></span> SR Institute. All rights reserved.</span>
          <span>Dehradun, India &bull; Global Online Learning &amp; Skill Development Academy</span>
        </div>
      </div>
    </footer>
  `;

  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}
