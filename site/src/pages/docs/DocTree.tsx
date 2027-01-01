import { useEffect, useRef, useState } from 'react';
import { SearchGlyph } from '@crewlethq/icons/glyphs';
import { Input } from '@crewlethq/ui/Input';
import { Select } from '@crewlethq/ui/Select';
import { href, navigate } from '../../app/router';
import { docParts, docRoute, type DocPart } from '../../data/docs';
import type { App } from '../../data/hub';
import './doc-tree.css';

/** From this many entries on, the tree has a field that narrows it. */
const LONG = 12;
const groupsOf = (parts: DocPart[]): string[] => [...new Set(parts.map((p) => p.group))];

/** Every page of the documentation, by group, as links. The tools stand under Tools in the code face. It scrolls by itself, with the current page in sight. */
export function DocTree({ app, current }: { app: App; current: DocPart }) {
  const all = docParts(app), [words, setWords] = useState(''), list = useRef<HTMLDivElement>(null);
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
  const parts = all.filter((p) => { const t = `${p.title} ${p.title.replaceAll('_', ' ')}`.toLowerCase(); return wanted.every((w) => t.includes(w)); });
  // Only the tree's own box moves, never the window.
  useEffect(() => {
    const box = list.current, link = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !link) return;
    const b = box.getBoundingClientRect(), l = link.getBoundingClientRect();
    if (l.top < b.top || l.bottom > b.bottom) box.scrollTop += l.top - b.top - box.clientHeight / 3;
  }, [current]);
  return (
    <nav className="dt" aria-label="Documentation">
      {all.length > LONG && <Input type="search" leading={<SearchGlyph size={16} />} aria-label="Filter the pages" placeholder="Filter" value={words} onChange={(e) => setWords(e.target.value)} onClear={words ? () => setWords('') : undefined} autoComplete="off" spellCheck={false} />}
      <div className="dt-list" ref={list}>
        {groupsOf(parts).map((group) => (
          <section key={group} aria-label={group}>
            <h3 className="t-label">{group}</h3>
            <ul>
              {parts.filter((p) => p.group === group).map((p) => (
                <li key={p.slug}><a className={'dt-link u-press-row' + (p.tool ? ' dt-tool t-mono' : '')} href={href(docRoute(app, p.slug))} aria-current={p === current ? 'page' : undefined}>{p.title}</a></li>
              ))}
            </ul>
          </section>
        ))}
        {parts.length === 0 && <p className="t-small dt-none" role="status">No pages found</p>}
      </div>
    </nav>
  );
}

/** The same pages as one field above the page, where there is no room for a tree. */
export function DocSelect({ app, current }: { app: App; current: DocPart }) {
  return (
    <div className="dt-select">
      <Select ariaLabel="Page" size="md" width="full" value={current.slug} onChange={(slug) => navigate(docRoute(app, String(slug)))}
        options={docParts(app).map((p) => ({ value: p.slug, group: p.group, text: p.title, label: p.tool ? <span className="t-mono">{p.title}</span> : p.title }))} />
    </div>
  );
}
