import { getSiteConfig } from '../core/config.js';
import { trackConversion } from '../core/analytics.js';
import { COUNTRIES, filterCountries, getTimeZoneForCountry } from '../core/countries.js';

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[ch]);
}

let announcerEl = null;
let announceTimer = null;

function getAnnouncer() {
  if (announcerEl) return announcerEl;
  announcerEl = document.createElement('div');
  announcerEl.setAttribute('aria-live', 'polite');
  announcerEl.className = 'visually-hidden';
  document.body.append(announcerEl);
  return announcerEl;
}

function linkError(el, shown) {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
}

function syncAria(el, announce = false) {
  if (!el.matches?.('input, select, textarea')) return;
  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const invalid = supportsUserInvalid
    ? el.matches(':user-invalid')
    : el.classList.contains('user-invalid-fallback');

  if (invalid) {
    el.setAttribute('aria-invalid', 'true');
    linkError(el, true);
    if (announce) {
      const errorNode = document.getElementById(el.dataset.error);
      if (errorNode) {
        const announcer = getAnnouncer();
        clearTimeout(announceTimer);
        announcer.textContent = '';
        announceTimer = setTimeout(() => {
          announcer.textContent = errorNode.textContent.trim();
        }, 400);
      }
    }
  } else {
    el.setAttribute('aria-invalid', 'false');
    linkError(el, false);
  }
}

function formatWhatsappMessage(data) {
  return [
    'NEW STUDENT ENQUIRY – SR INSTITUTE',
    '',
    `Parent Name: ${data.parentName}`,
    `Student Name: ${data.studentName}`,
    `Country: ${data.country}`,
    `Grade: ${data.grade}`,
    `Curriculum: ${data.curriculum}`,
    `Interested Programme: ${data.subjectOrCourse}`,
    `Learning Mode: ${data.classType}`,
    `Preferred Time Zone: ${data.timezone}`,
    `WhatsApp: ${data.whatsappNumber}`,
    `Email: ${data.email}`,
    `Additional Requirements: ${data.additionalRequirements || 'None'}`,
    '',
    `Source: ${data.source || 'SR Institute Website'}`
  ].join('\n');
}

/**
 * Renders and wires up the 11-field SR Institute Enquiry & Demo Booking Form.
 * Works purely statically: validates inputs, optionally posts to a configured static form
 * endpoint (e.g. Formspree/Web3Forms if set in site-config.json), and provides a direct
 * WhatsApp continuation button with pre-filled enquiry details.
 *
 * @param {HTMLElement} container
 * @param {{ defaultCourse?: string, defaultMode?: string, source?: string, idPrefix?: string }} [options]
 */
export function mountEnquiryForm(container, options = {}) {
  if (!container) return;
  const p = options.idPrefix || 'enq';
  const defaultCourse = options.defaultCourse || '';
  const defaultMode = options.defaultMode || 'One-on-One';
  const source = options.source || 'SR Institute Website';

  container.innerHTML = `
    <form class="enquiry-form" id="${p}-form" novalidate>
      <input type="hidden" name="source" value="${source}">

      <div class="form-row form-row--2">
        <div class="field">
          <label for="${p}-parent">Parent's Name <span class="required-mark" aria-hidden="true">*</span></label>
          <input type="text" id="${p}-parent" name="parentName" required minlength="2" autocomplete="name" data-error="${p}-parent-err">
          <div id="${p}-parent-err" class="error-msg">Error: Please enter the parent's full name.</div>
        </div>

        <div class="field">
          <label for="${p}-student">Student's Name <span class="required-mark" aria-hidden="true">*</span></label>
          <input type="text" id="${p}-student" name="studentName" required minlength="2" data-error="${p}-student-err">
          <div id="${p}-student-err" class="error-msg">Error: Please enter the student's name.</div>
        </div>
      </div>

      <div class="form-row form-row--2">
        <div class="field">
          <label for="${p}-country">Country <span class="required-mark" aria-hidden="true">*</span></label>
          <div class="country-picker">
            <input
              type="text"
              id="${p}-country"
              name="country"
              required
              role="combobox"
              aria-expanded="false"
              aria-autocomplete="list"
              aria-controls="${p}-country-list"
              autocomplete="off"
              placeholder="Search or select country (e.g. UAE, UK, India)"
              data-error="${p}-country-err"
            >
            <ul id="${p}-country-list" class="country-picker__list" role="listbox" hidden></ul>
          </div>
          <div id="${p}-country-err" class="error-msg">Error: Please select or enter your country.</div>
        </div>

        <div class="field">
          <label for="${p}-grade">Student's Grade <span class="required-mark" aria-hidden="true">*</span></label>
          <select id="${p}-grade" name="grade" required data-error="${p}-grade-err">
            <option value="">Select Grade</option>
            <option value="Kindergarten (KG)">Kindergarten (KG)</option>
            <option value="Grade 1">Grade 1</option>
            <option value="Grade 2">Grade 2</option>
            <option value="Grade 3">Grade 3</option>
            <option value="Grade 4">Grade 4</option>
            <option value="Grade 5">Grade 5</option>
            <option value="Grade 6">Grade 6</option>
            <option value="Grade 7">Grade 7</option>
            <option value="Grade 8">Grade 8</option>
            <option value="Grade 9">Grade 9</option>
            <option value="Grade 10">Grade 10</option>
            <option value="Grade 11">Grade 11</option>
            <option value="Grade 12">Grade 12</option>
          </select>
          <div id="${p}-grade-err" class="error-msg">Error: Please select the student's grade.</div>
        </div>
      </div>

      <div class="form-row form-row--2">
        <div class="field">
          <label for="${p}-curriculum">Curriculum / Board <span class="required-mark" aria-hidden="true">*</span></label>
          <select id="${p}-curriculum" name="curriculum" required data-error="${p}-curriculum-err">
            <option value="">Select Curriculum</option>
            <option value="Cambridge Primary / Lower Secondary">Cambridge Primary / Lower Secondary</option>
            <option value="Cambridge IGCSE">Cambridge IGCSE</option>
            <option value="Cambridge AS & A Levels">Cambridge AS &amp; A Levels</option>
            <option value="Pearson Edexcel">Pearson Edexcel</option>
            <option value="International Baccalaureate (IB PYP/MYP/DP)">International Baccalaureate (IB PYP/MYP/DP)</option>
            <option value="Advanced Placement (AP)">Advanced Placement (AP)</option>
            <option value="British National Curriculum / GCSE">British National Curriculum / GCSE</option>
            <option value="CBSE">CBSE</option>
            <option value="ICSE / ISC / CISCE">ICSE / ISC / CISCE</option>
            <option value="State Boards / NIOS">State Boards / NIOS</option>
            <option value="US Curriculum / Common Core">US Curriculum / Common Core</option>
            <option value="Other Curriculum">Other (Specify in requirements)</option>
          </select>
          <div id="${p}-curriculum-err" class="error-msg">Error: Please select a curriculum or board.</div>
        </div>

        <div class="field">
          <label for="${p}-course">Subject or Course Interested In <span class="required-mark" aria-hidden="true">*</span></label>
          <select id="${p}-course" name="subjectOrCourse" required data-error="${p}-course-err">
            <option value="">Select Programme or Subject</option>
            <option value="Math Champ (50 Sessions)">Signature: Math Champ (50 Sessions)</option>
            <option value="Public Speaking & Creative Writing (50 Sessions)">Signature: Public Speaking &amp; Creative Writing</option>
            <option value="Science Wizard (50 Sessions)">Signature: Science Wizard (50 Sessions)</option>
            <option value="Phonics & Early Reading Mastery (KG - Grade 3)">Signature: Phonics &amp; Early Reading (KG &ndash; Grade 3)</option>
            <option value="Mathematics Tutoring">Academic Tutoring: Mathematics</option>
            <option value="English & Communication Tutoring">Academic Tutoring: English &amp; Communication</option>
            <option value="Science (Physics / Chemistry / Biology)">Academic Tutoring: Science</option>
            <option value="Languages (Hindi / Arabic / Spanish / German)">Academic Tutoring: Languages</option>
            <option value="Homework / Exam / Olympiad Support">Homework, Exam &amp; Olympiad Support</option>
          </select>
          <div id="${p}-course-err" class="error-msg">Error: Please select a subject or course.</div>
        </div>
      </div>

      <div class="form-row form-row--2">
        <fieldset class="radio-group">
          <legend>Preferred Class Type <span class="required-mark" aria-hidden="true">*</span></legend>
          <label class="radio-pill">
            <input type="radio" name="classType" value="One-on-One" ${defaultMode === 'One-on-One' ? 'checked' : ''} required>
            <span>One-on-One</span>
          </label>
          <label class="radio-pill">
            <input type="radio" name="classType" value="Group" ${defaultMode === 'Group' ? 'checked' : ''} required>
            <span>Small Group</span>
          </label>
        </fieldset>

        <div class="field">
          <label for="${p}-timezone">
            Preferred Time Zone <span class="required-mark" aria-hidden="true">*</span>
            <span id="${p}-tz-badge" class="tz-auto-badge" hidden>Auto-selected</span>
          </label>
          <input type="text" id="${p}-timezone" name="timezone" list="${p}-tz-options" required placeholder="Auto-fills on country selection (or type yours)" data-error="${p}-tz-err">
          <datalist id="${p}-tz-options">
            <option value="GST (Dubai / Abu Dhabi, UTC+4)">
            <option value="IST (India Standard Time, UTC+5:30)">
            <option value="GMT / BST (London, UTC+0/+1)">
            <option value="EST (New York, UTC-5)">
            <option value="CST (Chicago, UTC-6)">
            <option value="PST (Los Angeles, UTC-8)">
            <option value="AST (Riyadh / Doha, UTC+3)">
            <option value="SGT (Singapore, UTC+8)">
            <option value="AEST (Sydney / Melbourne, UTC+10)">
            <option value="NZST (Auckland, UTC+12)">
            <option value="CET (Central Europe, UTC+1)">
          </datalist>
          <div id="${p}-tz-err" class="error-msg">Error: Please enter your preferred time zone.</div>
        </div>
      </div>

      <div class="form-row form-row--2">
        <div class="field">
          <label for="${p}-whatsapp">WhatsApp Number (with country code) <span class="required-mark" aria-hidden="true">*</span></label>
          <span class="hint" id="${p}-wa-hint">Include country code, e.g. +971 50 123 4567</span>
          <input type="tel" id="${p}-whatsapp" name="whatsappNumber" required autocomplete="tel" pattern="\\+?[0-9\\s\\-()]{7,25}" aria-describedby="${p}-wa-hint" data-error="${p}-wa-err">
          <div id="${p}-wa-err" class="error-msg">Error: Enter a valid WhatsApp number with country code.</div>
        </div>

        <div class="field">
          <label for="${p}-email">Email Address <span class="required-mark" aria-hidden="true">*</span></label>
          <span class="hint" id="${p}-email-hint">Format: parent@example.com</span>
          <input type="email" id="${p}-email" name="email" required autocomplete="email" autocorrect="off" autocapitalize="none" spellcheck="false" aria-describedby="${p}-email-hint" data-error="${p}-email-err">
          <div id="${p}-email-err" class="error-msg">Error: Enter a valid email address in the format you@example.com.</div>
        </div>
      </div>

      <div class="field">
        <label for="${p}-notes">Additional Requirements</label>
        <textarea id="${p}-notes" name="additionalRequirements" placeholder="Share learning goals, preferred days/times, or specific exam targets (optional)"></textarea>
      </div>

      <div class="checkbox-field">
        <input type="checkbox" id="${p}-consent" name="consent" required data-error="${p}-consent-err">
        <label for="${p}-consent" style="font-size: 0.9rem;">
          I confirm that I am the parent or legal guardian and consent to SR Institute using these details to contact me regarding demo classes and tutoring, in accordance with the <a href="/legal/privacy-policy.html">Privacy Policy</a>. <span class="required-mark" aria-hidden="true">*</span>
        </label>
      </div>
      <div id="${p}-consent-err" class="error-msg">Error: Parental or guardian consent is required.</div>

      <div id="${p}-status" class="form-status" hidden role="status" aria-live="polite"></div>

      <div class="hp-field" aria-hidden="true">
        <label for="${p}-website">Website</label>
        <input type="text" id="${p}-website" name="website_url" tabindex="-1" autocomplete="off">
      </div>

      <div>
        <button type="submit" class="btn btn--primary" id="${p}-submit">
          Submit Enquiry &amp; Book Free Demo
        </button>
      </div>
    </form>
  `;

  const form = document.getElementById(`${p}-form`);
  const courseSelect = document.getElementById(`${p}-course`);
  if (defaultCourse && courseSelect) {
    courseSelect.value = defaultCourse;
  }

  // Searchable Country Picker + Automatic Time Zone Selection
  const countryInput = document.getElementById(`${p}-country`);
  const countryList = document.getElementById(`${p}-country-list`);
  const tzInput = document.getElementById(`${p}-timezone`);
  const tzBadge = document.getElementById(`${p}-tz-badge`);
  let activeIdx = -1;

  function applyCountryTimezone(countryName, explicitTz) {
    const tz = explicitTz || getTimeZoneForCountry(countryName);
    if (tz && tzInput) {
      tzInput.value = tz;
      tzInput.setAttribute('aria-invalid', 'false');
      tzInput.classList.remove('user-invalid-fallback');
      tzInput.classList.add('user-valid-fallback');
      if (tzBadge) tzBadge.hidden = false;
    }
  }

  function renderCountryOptions(items) {
    activeIdx = -1;
    if (!items.length) {
      countryList.innerHTML = '<li class="country-picker__option" style="cursor:default;color:var(--color-text-muted);">Type your country name &amp; time zone below</li>';
      countryList.hidden = false;
      countryInput.setAttribute('aria-expanded', 'true');
      return;
    }
    countryList.innerHTML = items
      .map(
        (c, i) => `
          <li class="country-picker__option" role="option" data-index="${i}" data-name="${escapeHtml(c.name)}" data-tz="${escapeHtml(c.timezone)}">
            <span>${escapeHtml(c.name)}</span>
            <span class="country-picker__tz">${escapeHtml(c.timezone.split(' ')[0])}</span>
          </li>`
      )
      .join('');
    countryList.hidden = false;
    countryInput.setAttribute('aria-expanded', 'true');
  }

  function closeCountryList() {
    countryList.hidden = true;
    countryInput.setAttribute('aria-expanded', 'false');
    activeIdx = -1;
  }

  function selectCountryOption(name, tz) {
    countryInput.value = name;
    countryInput.setAttribute('aria-invalid', 'false');
    countryInput.classList.remove('user-invalid-fallback');
    countryInput.classList.add('user-valid-fallback');
    applyCountryTimezone(name, tz);
    closeCountryList();
    saveDraft();
  }

  countryInput.addEventListener('focus', () => renderCountryOptions(filterCountries(countryInput.value)));
  countryInput.addEventListener('input', () => {
    renderCountryOptions(filterCountries(countryInput.value));
    const matched = COUNTRIES.find((c) => c.name.toLowerCase() === countryInput.value.trim().toLowerCase());
    if (matched) applyCountryTimezone(matched.name, matched.timezone);
  });

  countryInput.addEventListener('keydown', (e) => {
    const opts = countryList.querySelectorAll('.country-picker__option[data-name]');
    if (!opts.length || countryList.hidden) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % opts.length;
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + opts.length) % opts.length;
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      const chosen = opts[activeIdx];
      selectCountryOption(chosen.dataset.name, chosen.dataset.tz);
      return;
    } else if (e.key === 'Escape') {
      closeCountryList();
      return;
    } else {
      return;
    }
    opts.forEach((o, idx) => o.classList.toggle('is-active', idx === activeIdx));
    opts[activeIdx]?.scrollIntoView({ block: 'nearest' });
  });

  countryList.addEventListener('pointerdown', (e) => {
    const opt = e.target.closest('.country-picker__option[data-name]');
    if (!opt) return;
    e.preventDefault();
    selectCountryOption(opt.dataset.name, opt.dataset.tz);
  });

  document.addEventListener('pointerdown', (e) => {
    if (!form.contains(e.target)) closeCountryList();
  });

  tzInput.addEventListener('input', () => {
    if (tzBadge) tzBadge.hidden = true;
  });

  // Zero-data-loss local draft persistence
  const DRAFT_KEY = 'sr_enquiry_draft_v1';
  const draftFields = ['parentName', 'studentName', 'country', 'grade', 'curriculum', 'subjectOrCourse', 'timezone', 'whatsappNumber', 'email', 'additionalRequirements'];

  function saveDraft() {
    try {
      const draft = {};
      draftFields.forEach((name) => {
        const el = form.elements.namedItem(name);
        if (el && 'value' in el) draft[name] = el.value;
      });
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {}
  }

  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      draftFields.forEach((name) => {
        const el = form.elements.namedItem(name);
        if (el && 'value' in el && !el.value && saved[name]) {
          el.value = saved[name];
        }
      });
    }
  } catch {}

  form.querySelectorAll('input, select, textarea').forEach((el) => {
    if (el.type !== 'hidden') el.setAttribute('aria-invalid', 'false');
  });

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  form.addEventListener(
    'blur',
    (e) => {
      if (!supportsUserInvalid && e.target.checkValidity) {
        const invalid = !e.target.validity.valid;
        e.target.classList.toggle('user-invalid-fallback', invalid);
        e.target.classList.toggle('user-valid-fallback', !invalid);
      }
      syncAria(e.target, true);
    },
    true
  );

  form.addEventListener('input', (e) => {
    if (!supportsUserInvalid && e.target.classList.contains('user-invalid-fallback')) {
      const invalid = !e.target.validity.valid;
      e.target.classList.toggle('user-invalid-fallback', invalid);
      e.target.classList.toggle('user-valid-fallback', !invalid);
    }
    if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
    saveDraft();
  });

  form.addEventListener('change', saveDraft);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const statusBox = document.getElementById(`${p}-status`);
    const submitBtn = document.getElementById(`${p}-submit`);

    if (!form.checkValidity()) {
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (el.type === 'hidden') return;
        if (!supportsUserInvalid && el.checkValidity) {
          el.classList.toggle('user-invalid-fallback', !el.validity.valid);
        }
        syncAria(el, false);
      });
      const firstInvalid = form.querySelector(':invalid');
      if (firstInvalid) firstInvalid.focus();
      statusBox.hidden = false;
      statusBox.className = 'form-status form-status--error';
      statusBox.textContent = 'Please complete all required fields highlighted above.';
      return;
    }

    const formData = new FormData(form);
    if (String(formData.get('website_url') || '').trim() !== '') {
      return;
    }

    const payload = {
      parentName: String(formData.get('parentName') || '').trim(),
      studentName: String(formData.get('studentName') || '').trim(),
      country: String(formData.get('country') || '').trim(),
      grade: String(formData.get('grade') || '').trim(),
      curriculum: String(formData.get('curriculum') || '').trim(),
      subjectOrCourse: String(formData.get('subjectOrCourse') || '').trim(),
      classType: String(formData.get('classType') || 'One-on-One').trim(),
      timezone: String(formData.get('timezone') || '').trim(),
      whatsappNumber: String(formData.get('whatsappNumber') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      additionalRequirements: String(formData.get('additionalRequirements') || '').trim(),
      source: String(formData.get('source') || source)
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting Enquiry...';
    statusBox.hidden = true;

    try {
      const config = await getSiteConfig();
      const formEndpoint = config?.contact?.staticFormEndpoint?.trim();
      let referenceCode = `SR-${Date.now().toString(36).toUpperCase()}`;

      // Primary: Serverless Enquiry endpoint (Google Sheets + WhatsApp + optional alerts)
      let apiRes;
      try {
        apiRes = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          keepalive: true,
          signal: AbortSignal.timeout(10000),
          body: JSON.stringify(payload)
        });
      } catch {
        apiRes = null;
      }

      if (apiRes && apiRes.ok) {
        const json = await apiRes.json().catch(() => ({}));
        if (json.referenceCode) referenceCode = json.referenceCode;
      } else if (formEndpoint) {
        await fetch(formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          keepalive: true,
          body: JSON.stringify(payload)
        });
      }

      trackConversion('enquiry_submit', { programme: payload.subjectOrCourse });
      try { localStorage.removeItem(DRAFT_KEY); } catch {}

      statusBox.hidden = false;
      statusBox.className = 'form-status';
      statusBox.style.padding = '0';
      statusBox.style.border = 'none';
      statusBox.style.background = 'none';

      const waMsg = encodeURIComponent(
        `Hi SR Institute! I just submitted an enquiry for ${payload.studentName} (${payload.grade}). My reference code is ${referenceCode}. Please confirm my free demo class booking.`
      );
      const waLink = `https://wa.me/917079248804?text=${waMsg}`;

      statusBox.innerHTML = `
        <div class="form-success-card" role="alert">
          <div class="form-success-card__head">
            <span class="form-success-card__icon" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </span>
            <div>
              <strong class="form-success-card__title">&#127881; Enquiry Submitted Successfully!</strong>
              <span class="form-success-card__subtitle">
                Thank you, <strong>${escapeHtml(payload.parentName)}</strong>! Our academic counsellor will reach out on
                <strong>${escapeHtml(payload.whatsappNumber)}</strong> within 24 hours to schedule your <strong>free demo class</strong>.
              </span>
            </div>
          </div>
          <hr class="form-success-card__divider">
          <div class="form-success-card__meta">
            <div class="form-success-card__meta-item">
              <span class="form-success-card__meta-label">Student</span>
              <span class="form-success-card__meta-value">${escapeHtml(payload.studentName)}</span>
            </div>
            <div class="form-success-card__meta-item">
              <span class="form-success-card__meta-label">Grade</span>
              <span class="form-success-card__meta-value">${escapeHtml(payload.grade)}</span>
            </div>
            <div class="form-success-card__meta-item">
              <span class="form-success-card__meta-label">Programme</span>
              <span class="form-success-card__meta-value">${escapeHtml(payload.subjectOrCourse)}</span>
            </div>
            <div class="form-success-card__meta-item">
              <span class="form-success-card__meta-label">Country</span>
              <span class="form-success-card__meta-value">${escapeHtml(payload.country)}</span>
            </div>
          </div>
          <div class="form-success-card__ref">
            <span>&#128197; Save your reference number:</span>
            <code>${escapeHtml(referenceCode)}</code>
          </div>
          <a href="${waLink}" target="_blank" rel="noopener noreferrer" class="form-success-card__wa-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
            Chat on WhatsApp
          </a>
        </div>
      `;

      form.reset();
      if (tzBadge) tzBadge.hidden = true;
    } catch {
      statusBox.hidden = false;
      statusBox.className = 'form-status form-status--error';
      statusBox.textContent = 'Unable to submit right now. Please try again or call +91 70792 48804.';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Enquiry & Book Free Demo';
    }
  });
}
