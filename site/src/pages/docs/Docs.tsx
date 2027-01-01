import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { ArrowUpRightGlyph, ChevronLeftGlyph, ChevronRightGlyph } from '@crewlethq/icons/glyphs';
import { ButtonLink } from '@crewlethq/ui/Button';
import { Outline, useActiveHeading } from '@crewlethq/ui/Outline';
import { href, useLocation } from '../../app/router';
import { IntegrationChip } from '../../components/Integration';
import { Markdown } from '../../components/Markdown';
import { docParts, docRoute, headingsOf, readmeLink, type DocPart } from '../../data/docs';
import { moduleOf, type App } from '../../data/hub';
import { readmeAt } from '../../data/links';
import { DocSelect, DocTree } from './DocTree';
import { Reference } from './Reference';
import './docs.css';

/** Below the site's bars and a little more: where a heading counts as reached. */
const REACHED = 140;
/** How far down the window is once the documentation stands right under the site's bars. */
const startOf = (box: HTMLElement): number => box.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
/** Keeps the site tall enough to stay scrolled so far on a short page too (shell.css), or lets it be. */
const hold = (far?: number): void => { const { style } = document.documentElement; if (far) style.setProperty('--hold', `${far}px`); else style.removeProperty('--hold'); };

/**
 * One page of an integration's documentation: the tree of all of them at the left, the page, and the outline of a guide page at the right.
 * The tree stays where it is from page to page, so a reader who has scrolled past the head goes on from there and not from the top.
 */
export function Docs({ app, part }: { app: App; part: DocPart }) {
  const { path, at } = useLocation();
  const top = useRef<HTMLDivElement>(null), shown = useRef(path);
  // Before the shell takes the window to its top: how far down it was. A layout effect runs ahead of the shell's own.
  useLayoutEffect(() => {
    const box = top.current;
    if (!box) return;
    const start = startOf(box), past = shown.current !== path && window.scrollY > start - 1;
    shown.current = path;
    if (!at && !past) return;
    const frame = requestAnimationFrame(() => { const place = at && document.getElementById(at); if (place) place.scrollIntoView({ block: 'start' }); else if (past) { hold(start); window.scrollTo(0, start); } });
    return () => cancelAnimationFrame(frame);
  }, [path, at]);
  // Held while the reader is past the head, and let go at the very top, where nothing can jump.
  useEffect(() => {
    const mark = () => { const start = top.current && startOf(top.current); if (window.scrollY === 0) hold(); else if (start && window.scrollY > start - 1) hold(start); };
    window.addEventListener('scroll', mark, { passive: true });
    return () => { window.removeEventListener('scroll', mark); hold(); };
  }, []);
  const parts = docParts(app), index = parts.indexOf(part), before = parts[index - 1], after = parts[index + 1];
  const headings = useMemo(() => headingsOf(part), [part]), ids = useMemo(() => headings.map((h) => h.id), [headings]);
  const active = useActiveHeading(ids, { offset: REACHED });
  return (
    <div className="dp" ref={top}>
      <DocTree key={app.id} app={app} current={part} />
      <DocSelect app={app} current={part} />
      <article className={'dp-page' + (part.body === undefined ? ' dp-wide' : '')} aria-labelledby="dp-title">
        <header className="dp-head">
          <h2 id="dp-title" className={'t-section' + (part.tool ? ' dp-tool' : '')}>{part.title}</h2>
          {part.of && <IntegrationChip app={part.of} />}
        </header>
        {part.body !== undefined ? <Markdown source={part.body} resolve={readmeLink(app)} /> : <Reference app={app} part={part} />}
        <footer className="dp-foot">
          <nav className="dp-steps" aria-label="Previous and next page">
            {before && <Step app={app} to={before} back />}
            {after && <Step app={app} to={after} />}
          </nav>
          {part.body !== undefined && <ButtonLink variant="secondary" size="medium" href={readmeAt(moduleOf(app))} target="_blank" rel="noreferrer" trailingIcon={<ArrowUpRightGlyph size={14} />}>Edit this page</ButtonLink>}
        </footer>
      </article>
      {headings.length > 1 && <Outline className="dp-outline" label="On this page" items={headings} activeId={active} />}
    </div>
  );
}

function Step({ app, to, back }: { app: App; to: DocPart; back?: boolean }) {
  return (
    <ButtonLink className="dp-step" variant="secondary" size="medium" href={href(docRoute(app, to.slug))} rel={back ? 'prev' : 'next'} title={to.title} aria-label={`${back ? 'Previous' : 'Next'}: ${to.title}`} leadingIcon={back ? <ChevronLeftGlyph size={14} /> : undefined} trailingIcon={back ? undefined : <ChevronRightGlyph size={14} />}>
      <span className={'cut' + (to.tool ? ' t-mono' : '')}>{to.title}</span>
    </ButtonLink>
  );
}
