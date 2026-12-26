/**
 * Parts of the page outside a set of tabs that belong to one of its panels (data-with="<panel id>"):
 * the Junior Team of the chapter on show. They come and go with that panel. Without the script, or if
 * the tabs do not start, all of them show, each under its own name. Returns a cleanup function.
 */
export function followTabs(root: HTMLElement, parts: HTMLElement[]): () => void {
  const show = (id: string | null) => parts.forEach((p) => (p.hidden = p.dataset.with !== id));
  const onChange = (e: Event) => show((e as CustomEvent<{ id: string }>).detail.id);
  root.addEventListener('tabs:change', onChange);
  // The tabs may have started before this did.
  if (root.dataset.ready !== undefined) show(root.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute('aria-controls') ?? null);
  return () => {
    root.removeEventListener('tabs:change', onChange);
    parts.forEach((p) => (p.hidden = false));
  };
}
