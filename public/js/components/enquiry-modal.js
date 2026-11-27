import { mountEnquiryForm } from './enquiry-form.js';

/**
 * Initializes the native <dialog> modal for Book a Free Demo / Enrol Now / Callback buttons.
 * Follows modern-web-guidance `dialog` and `light-dismiss-a-dialog` rules.
 */
export function initEnquiryModal() {
  if (document.getElementById('enquiry-dialog')) return;

  const dialog = document.createElement('dialog');
  dialog.id = 'enquiry-dialog';
  dialog.className = 'sr-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'enquiry-dialog-title');

  dialog.innerHTML = `
    <div class="sr-dialog__header">
      <h1 id="enquiry-dialog-title">Book a Free Demo Class</h1>
      <button type="button" class="sr-dialog__close" id="enquiry-dialog-close" aria-label="Close dialog">&times;</button>
    </div>
    <div class="sr-dialog__body" id="enquiry-dialog-body"></div>
  `;

  document.body.appendChild(dialog);

  const closeBtn = document.getElementById('enquiry-dialog-close');
  const bodyEl = document.getElementById('enquiry-dialog-body');
  const titleEl = document.getElementById('enquiry-dialog-title');

  closeBtn.addEventListener('click', () => dialog.close());

  // Fallback light-dismiss for browsers without closedby="any" (e.g. Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    });
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-enquiry]');
    if (!trigger) return;

    const customTitle = trigger.dataset.title || 'Book a Free Demo Class';
    const defaultCourse = trigger.dataset.course || '';
    const defaultMode = trigger.dataset.mode || 'One-on-One';
    const source = trigger.dataset.source || 'SR Institute Website Modal';

    titleEl.textContent = customTitle;
    mountEnquiryForm(bodyEl, {
      idPrefix: 'modal-enq',
      defaultCourse,
      defaultMode,
      source
    });

    dialog.showModal();
    const firstInput = bodyEl.querySelector('input:not([type="hidden"])');
    if (firstInput) firstInput.focus();
  });
}
