import { useSyncExternalStore } from 'react';

/** Where the reader is, and the part of the page that the address names. A route path is a pattern of literal parts and `:params`. */
export interface Location { path: string; query: URLSearchParams; at: string }

/** The href of a route, for `<a href>`. */
export const href = (path: string): string => encodeURI(path);

const whereOf = (path: string, query = '', at = ''): Location => ({ path: path.replace(/\/+$/, '') || '/', query: new URLSearchParams(query), at });
/** An address with a broken escape is taken as it stands. */
const plain = (text: string): string => { try { return decodeURIComponent(text); } catch { return text; } };
const ON_PAGE = typeof window !== 'undefined';
const read = (): Location => whereOf(plain(window.location.pathname), window.location.search, plain(window.location.hash.slice(1)));

let current: Location = ON_PAGE ? read() : whereOf('/');
/** A page is built for its path alone, so the first drawing in a browser leaves the rest out too. */
const built = whereOf(current.path);
/** Whether the reader came by the browser's own Back or Forward, which put the window where it was. */
let returned = false;
export const cameBack = (): boolean => returned;
const subs = new Set<() => void>();
const moved = (back = false): void => { returned = back; current = read(); subs.forEach((f) => f()); };

/** While the pages are built: the one that is drawn next. */
export const goTo = (path: string): void => { current = whereOf(path); };

export const useLocation = (): Location =>
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current, () => (ON_PAGE ? built : current));

export const navigate = (path: string): void => { window.history.pushState(null, '', href(path)); moved(); };
/** Changes the address without a step to go back from. */
export const replace = (path: string): void => { window.history.replaceState(null, '', href(path)); moved(); };

/** A plain click on a link to one of the site's own pages stays in the page. */
const follow = (event: MouseEvent): void => {
  const link = event.target instanceof Element ? event.target.closest('a') : null;
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.target || link.hasAttribute('download') || link.origin !== window.location.origin) return;
  // A part of this same page is the browser's own business.
  if (link.hash && link.pathname === window.location.pathname && link.search === window.location.search) return;
  event.preventDefault();
  if (link.href !== window.location.href) window.history.pushState(null, '', link.href);
  moved();
};
if (ON_PAGE) {
  window.addEventListener('popstate', () => moved(true));
  document.addEventListener('click', follow);
}

/** Match a path against a pattern; returns the params or null. */
export const match = (pattern: string, path: string): Record<string, string> | null => {
  const a = pattern.split('/').filter(Boolean), b = path.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    const p = a[i] as string, v = b[i] as string;
    if (p.startsWith(':')) params[p.slice(1)] = v;
    else if (p !== v) return null;
  }
  return params;
};
