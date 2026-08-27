import { setPageInert } from './layout.js';

function initBioModals() {
  const triggers = Array.from(document.querySelectorAll('[data-modal-target]'));
  if (!triggers.length) return;

  let lastFocused = null;
  let activeModal = null;

  function open(modal) {
    lastFocused = document.activeElement;
    activeModal = modal;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    setPageInert(true);
    modal.querySelector('.bio-modal-close')?.focus();
  }

  function close() {
    if (!activeModal) return;
    activeModal.classList.remove('is-open');
    document.body.style.overflow = '';
    setPageInert(false);
    lastFocused?.focus();
    activeModal = null;
  }

  triggers.forEach(trigger => {
    const modal = document.getElementById(trigger.dataset.modalTarget);
    if (!modal) return;
    trigger.addEventListener('click', () => open(modal));
    modal.querySelector('.bio-modal-close')?.addEventListener('click', close);
    modal.querySelector('.bio-modal-overlay')?.addEventListener('click', close);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModal) close();
  });
}

initBioModals();
