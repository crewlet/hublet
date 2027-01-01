import { useEffect, useRef, type ReactNode } from 'react';
import { cameBack, useLocation } from '../app/router';
import { SearchPalette } from '../search/SearchPalette';
import { openSearch } from '../search/state';
import { Foot } from './Foot';
import { TopBar } from './TopBar';
import './shell.css';

const typing = (el: Element | null): boolean => !!el && (el.matches('input, textarea, select, [contenteditable=""], [contenteditable="true"]') || !!el.closest('[role="dialog"]'));

/** The frame of every page: the bar, the page in the column's rhythm, the foot. A new page begins at its top; `/` opens the search from anywhere. */
export function Shell({ children }: { children: ReactNode }) {
  const { path } = useLocation(), first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!cameBack()) window.scrollTo(0, 0);
    // The link that was followed is gone with its page: the new page takes the focus, so the next Tab goes on inside it.
    if (!document.activeElement || document.activeElement === document.body) document.getElementById('page')?.focus({ preventScroll: true });
  }, [path]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || typing(document.activeElement)) return;
      e.preventDefault(); openSearch();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  return (
    <div className="site">
      <a className="skip" href="#page" onClick={(e) => { e.preventDefault(); document.getElementById('page')?.focus(); }}>Skip to main content</a>
      <TopBar />
      <main id="page" className="page" tabIndex={-1}>{children}</main>
      <Foot />
      <SearchPalette />
    </div>
  );
}
