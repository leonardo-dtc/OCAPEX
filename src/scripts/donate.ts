/** The donation box: pick or type an amount, and Give either goes to the processor or opens the notice. */
import { formatAmount, parseAmount } from '../lib/donate';

export const AMOUNT_ERROR = 'Enter an amount between $1 and $100,000.';

export function initDonate(root: Document = document): void {
  const form = root.querySelector<HTMLElement>('#give-form');
  const btn = root.querySelector<HTMLButtonElement>('#give-btn');
  const other = root.querySelector<HTMLInputElement>('#give-other');
  const err = root.querySelector<HTMLElement>('#give-error');
  const notice = root.querySelector<HTMLDialogElement>('#give-notice');
  const close = root.querySelector<HTMLButtonElement>('#give-notice-close');
  if (!form || !btn || !other || !err || !notice) return;
  const radios = [...form.querySelectorAll<HTMLInputElement>('input[name="amount"]')];

  /** The chosen amount: the typed one when there is text, else the selected radio. Null when unreadable. */
  const amount = (): number | null => {
    if (other.value.trim() !== '') return parseAmount(other.value);
    const r = radios.find((x) => x.checked);
    return r ? Number(r.value) : null;
  };
  const clearError = () => {
    err.hidden = true;
    err.textContent = '';
    other.removeAttribute('aria-invalid');
  };
  const sync = () => {
    const a = amount();
    btn.textContent = a === null ? 'Give' : `Give ${formatAmount(a)}`;
  };

  radios.forEach((r) =>
    r.addEventListener('change', () => {
      other.value = '';
      clearError();
      sync();
    }),
  );
  other.addEventListener('input', () => {
    if (other.value.trim() !== '') {
      radios.forEach((r) => (r.checked = false));
      form.querySelector('.seg')?.dispatchEvent(new Event('glide:sync')); // no amount is chosen: the highlight goes
    }
    clearError();
    sync();
  });

  // Give is a plain button inside a plain group, never a form: nothing here can submit or reload.
  const give = () => {
    const a = amount();
    if (a === null) {
      err.textContent = AMOUNT_ERROR;
      err.hidden = false;
      other.setAttribute('aria-invalid', 'true');
      other.focus();
      return;
    }
    const url = form.dataset.processor;
    if (url) {
      window.location.href = url;
      return;
    }
    const opener = root.activeElement as HTMLElement | null;
    if (typeof notice.showModal === 'function') notice.showModal();
    else notice.setAttribute('open', '');
    notice.addEventListener('close', () => opener?.focus(), { once: true });
  };
  btn.addEventListener('click', give);
  other.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      give();
    }
  });

  const dismiss = () => (typeof notice.close === 'function' ? notice.close() : notice.removeAttribute('open'));
  close?.addEventListener('click', dismiss);
  // A click on the backdrop (the dialog element itself) closes it.
  notice.addEventListener('click', (ev) => {
    if (ev.target === notice) dismiss();
  });
  sync();
}
