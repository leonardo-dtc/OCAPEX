function initBioModals() {
  const triggers = Array.from(document.querySelectorAll('[data-modal-target]'));
  if (!triggers.length) return;

  let lastFocused = null;
  let activeModal = null;

  function open(modal) {
    lastFocused = document.activeElement;
    activeModal = modal;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modal.querySelector('.bio-modal-close')?.focus();
  }

  function close() {
    if (!activeModal) return;
    activeModal.classList.remove('is-open');
    activeModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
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
