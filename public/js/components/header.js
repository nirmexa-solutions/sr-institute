/**
 * Renders and initializes the responsive SR Institute header & navigation bar.
 * Implements the modern-web-guidance `navbar` pattern:
 * - Single <nav> landmark with popover="auto" on narrow viewports and inline layout when wide
 * - ResizeObserver measuring natural row width (scrollWidth <= clientWidth)
 * - Accessible dropdown submenus with popovertarget, aria-expanded, and hover preview
 */
export function initHeader() {
  const mount = document.getElementById('site-header-mount');
  if (!mount) return;

  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
  }

  mount.innerHTML = `
    <div class="top-announcement">
      <div class="container top-announcement__inner">
        <span><span class="top-announcement__tag">Learn Beyond Boundaries.</span> Global Online Learning (KG – Grade 12)</span>
        <span>One-on-One &amp; Small-Group Live Classes • International, Indian &amp; US Curricula</span>
      </div>
    </div>
    <header class="site-header" id="site-header">
      <div class="container header-inner" id="header-inner">
        <a class="site-logo" href="/index.html" aria-label="SR Institute Home">
          <img class="site-logo__img" src="/assets/images/sr-logo-white.png" alt="SR Institute logo" width="50" height="46">
          <span class="site-logo__text">
            <span class="site-logo__name">SR INSTITUTE</span>
            <span class="site-logo__tagline">Learn Beyond Boundaries</span>
          </span>
        </a>

        <nav class="site-nav" aria-label="Primary">
          <button
            class="menu-button"
            type="button"
            popovertarget="site-menu"
            popovertargetaction="toggle"
            aria-controls="site-menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
            <span>Menu</span>
          </button>

          <ul id="site-menu" class="site-menu" popover="auto">
            <li><a href="/index.html">Home</a></li>
            <li><a href="/about.html">About Us</a></li>
            <li class="nav-dropdown">
              <button
                class="dropdown-trigger"
                type="button"
                aria-expanded="false"
                aria-controls="programmes-menu"
                popovertarget="programmes-menu"
              >
                <span>Programmes</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
              <ul id="programmes-menu" class="dropdown-list">
                <li><a href="/tutoring.html">Academic Tutoring (KG–12)</a></li>
                <li><a href="/courses.html">Signature Programmes</a></li>
                <li><a href="/courses/math-champ.html">Course 01: Math Champ</a></li>
                <li><a href="/courses/public-speaking-creative-writing.html">Course 02: Public Speaking &amp; Writing</a></li>
                <li><a href="/courses/science-wizard.html">Course 03: Science Wizard</a></li>
                <li><a href="/curricula.html">Global Curricula</a></li>
              </ul>
            </li>
            <li><a href="/how-it-works.html">How It Works</a></li>
            <li><a href="/tutors.html">Our Tutors</a></li>
            <li><a href="/testimonials.html">Testimonials</a></li>
            <li><a href="/contact.html">Contact Us</a></li>
          </ul>
        </nav>

        <button class="btn btn--gold btn--sm header-cta" type="button" data-open-enquiry data-source="Header CTA">
          Book a Free Demo
        </button>
      </div>
    </header>
  `;

  const header = document.getElementById('site-header');
  const inner = document.getElementById('header-inner');
  const menu = document.getElementById('site-menu');
  const dropdownItem = header.querySelector('.nav-dropdown');
  const trigger = header.querySelector('.dropdown-trigger');
  const submenu = document.getElementById('programmes-menu');

  // Mark active link with aria-current="page"
  const currentPath = window.location.pathname === '/' ? '/index.html' : window.location.pathname;
  menu.querySelectorAll('a').forEach((link) => {
    const href = link.getAttribute('href');
    if (href === currentPath) {
      link.setAttribute('aria-current', 'page');
    }
  });

  let lastMeasuredWidth = 0;
  let isWide = false;
  let isHoverPreview = false;

  function syncLayout(force = false) {
    const currentWidth = header.clientWidth;
    if (!force && !isWide && currentWidth <= lastMeasuredWidth) {
      return;
    }
    lastMeasuredWidth = currentWidth;

    const wasMenuOpen = menu.matches(':popover-open, .\\:popover-open');
    header.classList.add('is-measuring');
    header.classList.add('is-wide');
    menu.removeAttribute('popover');

    const fits = inner.scrollWidth <= inner.clientWidth;
    isWide = fits;

    if (fits) {
      submenu.setAttribute('popover', 'auto');
      submenu.hidden = false;
      trigger.setAttribute('aria-expanded', 'false');
    } else {
      header.classList.remove('is-wide');
      menu.setAttribute('popover', 'auto');
      submenu.removeAttribute('popover');
      submenu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (wasMenuOpen) {
        try {
          menu.showPopover();
        } catch {
          // Ignore if already open
        }
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  }

  // Narrow layout disclosure click handler
  trigger.addEventListener('click', (event) => {
    if (isWide) {
      if (isHoverPreview) {
        isHoverPreview = false;
        event.preventDefault();
        trigger.setAttribute('aria-expanded', 'true');
      }
      return;
    }
    const nextHidden = !submenu.hidden;
    submenu.hidden = nextHidden;
    trigger.setAttribute('aria-expanded', String(!nextHidden));
  });

  // Sync aria-expanded and anchor fallback on native popover toggle
  submenu.addEventListener('toggle', (event) => {
    if (!isWide) return;
    const isOpen = event.newState === 'open';
    trigger.setAttribute('aria-expanded', String(isOpen));
    if (!isOpen) isHoverPreview = false;

    if (isOpen && !CSS.supports('position-area', 'block-end')) {
      const tRect = trigger.getBoundingClientRect();
      const sRect = submenu.getBoundingClientRect();
      let top = tRect.bottom + 8;
      if (top + sRect.height > window.innerHeight) {
        top = Math.max(8, tRect.top - sRect.height - 8);
      }
      const left = Math.max(8, Math.min(tRect.left, window.innerWidth - sRect.width - 8));
      submenu.style.top = `${top}px`;
      submenu.style.left = `${left}px`;
    }
  });

  // Wide layout hover preview
  dropdownItem.addEventListener('pointerenter', (event) => {
    if (!isWide || !window.matchMedia('(hover: hover)').matches || event.pointerType === 'touch') return;
    if (!submenu.matches(':popover-open, .\\:popover-open')) {
      isHoverPreview = true;
      try {
        submenu.showPopover({ source: trigger });
      } catch {
        // Ignore if unsupported
      }
    }
  });

  dropdownItem.addEventListener('pointerleave', () => {
    if (!isWide || !isHoverPreview) return;
    isHoverPreview = false;
    try {
      submenu.hidePopover();
    } catch {
      // Ignore
    }
  });

  dropdownItem.addEventListener('focusout', (event) => {
    if (!isWide) return;
    if (event.relatedTarget && !dropdownItem.contains(event.relatedTarget)) {
      try {
        submenu.hidePopover();
      } catch {
        // Ignore
      }
    }
  });

  const ro = new ResizeObserver(() => syncLayout(false));
  ro.observe(header);
  ro.observe(menu);
  syncLayout(true);
}
