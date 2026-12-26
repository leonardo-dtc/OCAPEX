/** How long the button says "Copied". */
export const SAID = 2000;

/**
 * The "Copy number" buttons, for readers on a computer, where a text-message link often opens
 * nothing. A button shows only where the browser can copy, and the number stands beside it as text
 * either way. After a click it says "Copied" for a moment, or "Couldn't copy" if the browser refused.
 */
export function initCopyNumbers(root: Document): void {
  const win = root.defaultView ?? window;
  const clipboard = win.navigator.clipboard;
  if (!clipboard?.writeText) return;

  root.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach((btn) => {
    const status = btn.parentElement?.querySelector('[role="status"]');
    let timer = 0;
    btn.hidden = false;
    btn.addEventListener('click', async () => {
      let state = 'done';
      try {
        await clipboard.writeText(btn.dataset.copy ?? '');
      } catch {
        state = 'failed';
      }
      btn.dataset.state = state;
      if (status) status.textContent = state === 'done' ? 'Number copied' : 'The number could not be copied';
      win.clearTimeout(timer);
      timer = win.setTimeout(() => {
        delete btn.dataset.state;
        if (status) status.textContent = '';
      }, SAID);
    });
  });
}
