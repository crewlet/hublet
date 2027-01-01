import { useSyncExternalStore } from 'react';

/** Whether the search palette is open, and with which words. Anything may open it: the `/` key, the top bar and a page that isn't there. */
interface Search { open: boolean; query: string }
let state: Search = { open: false, query: '' };
const subs = new Set<() => void>();
const set = (next: Search) => { state = next; subs.forEach((f) => f()); };

export const openSearch = (query = ''): void => set({ open: true, query });
export const closeSearch = (): void => { if (state.open) set({ open: false, query: '' }); };
export const setQuery = (query: string): void => set({ ...state, query });
export const useSearch = (): Search => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);
