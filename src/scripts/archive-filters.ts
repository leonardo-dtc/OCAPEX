import { countText, matches, parseFilters, toSearch, type ArchiveFilters } from '../lib/filters';
import { shouldAnimate } from './motion';
import { syncSelect } from './select';

const FIELDS = ['chapter', 'year', 'type', 'partner', 'venue'] as const;
type Field = (typeof FIELDS)[number];

/**
 * The Archive's filters. Each row in #archive-groups is an .entry: a <details> when it has photos
 * or notes to open, a plain row when it has nothing more to show. Both carry the data-* the filters
 * read, and an old /archive.html#<event-id> link still finds, shows and opens its entry.
 */
export function initArchiveFilters(root: Document): void {
  const form = root.querySelector<HTMLElement>('[data-archive-filters]');
  const live = root.getElementById('archive-count');
  const none = root.getElementById('archive-none');
  const clear = form?.querySelector<HTMLButtonElement>('button[type="reset"]');
  const groupsRoot = root.getElementById('archive-groups');
  const selects = Object.fromEntries(
    FIELDS.map((f) => [f, root.getElementById(`filter-${f}`) as HTMLSelectElement | null]),
  ) as Record<Field, HTMLSelectElement | null>;
  const entries = groupsRoot ? Array.from(groupsRoot.querySelectorAll<HTMLElement>('.entry')) : [];
  const groups = groupsRoot ? Array.from(groupsRoot.querySelectorAll<HTMLElement>('.year-group')) : [];

  const known = {
    chapters: optionValues(selects.chapter), years: optionValues(selects.year), types: optionValues(selects.type),
    partners: optionValues(selects.partner), venues: optionValues(selects.venue),
  };

  function apply(f: ArchiveFilters): void {
    let shown = 0;
    let listed = 0;
    for (const el of entries) {
      const d = el.dataset;
      const ok = matches(
        { chapter: d.chapter ?? '', year: d.year ?? '', type: d.type ?? '', partner: d.partner ?? '', venue: d.venue ?? '' },
        f,
      );
      el.hidden = !ok;
      if (ok) listed += 1;
      // Mentorship sessions and performances still to be confirmed are listed, never counted.
      if (ok && d.counted !== 'false') shown += 1;
    }
    for (const g of groups) g.hidden = !g.querySelector('.entry:not([hidden])');
    if (live) live.textContent = countText(shown);
    if (none) none.hidden = listed > 0;
    clear?.setAttribute('aria-disabled', String(!Object.keys(f).length));
  }

  function current(): ArchiveFilters {
    const f: Record<string, string> = {};
    for (const k of FIELDS) if (selects[k]?.value) f[k] = selects[k]!.value;
    return f as ArchiveFilters;
  }

  function setSelects(f: ArchiveFilters): void {
    for (const k of FIELDS) {
      const s = selects[k];
      if (!s) continue;
      s.value = f[k] ?? '';
      syncSelect(s);
    }
  }

  function onChange(): void {
    const f = current();
    apply(f);
    history.replaceState(null, '', `${location.pathname}${toSearch(f)}${location.hash}`);
    // A short fade says the list has changed, even where it looks much the same.
    if (shouldAnimate(window)) groupsRoot?.animate?.([{ opacity: 0.35 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }

  function openHash(): void {
    let id: string;
    try {
      id = decodeURIComponent(location.hash.slice(1));
    } catch {
      return; // a malformed hash (e.g. a stray %) names no entry
    }
    if (!id) return;
    const target = root.getElementById(id);
    // Only rows of the list are filtered; anything else (the next concert at the top) is always shown.
    if (!target || !target.classList.contains('entry') || !groupsRoot?.contains(target)) return;
    // A deep link beats a filter that would hide its target.
    if (target.hidden) {
      setSelects({});
      apply({});
      history.replaceState(null, '', `${location.pathname}${location.hash}`);
    }
    if (target instanceof HTMLDetailsElement) target.open = true;
    target.scrollIntoView?.();
  }

  const initial = parseFilters(location.search, known);
  setSelects(initial);
  apply(initial);
  if (form) form.hidden = false;
  form?.addEventListener('change', onChange);
  form?.addEventListener('reset', () => {
    // The button that asked may leave with the message it was in: hand its focus to the first filter.
    const held = none?.contains(root.activeElement);
    setTimeout(() => {
      for (const s of Object.values(selects)) if (s) syncSelect(s);
      onChange();
      if (held) (selects.chapter?.closest('label')?.querySelector<HTMLElement>('button') ?? selects.chapter)?.focus();
    }, 0);
  });
  // Listen first, so a later valid hash still opens its entry whatever the first one did.
  window.addEventListener('hashchange', openHash);
  openHash();
}

function optionValues(sel: HTMLSelectElement | null): string[] {
  return sel ? Array.from(sel.options).map((o) => o.value).filter(Boolean) : [];
}
