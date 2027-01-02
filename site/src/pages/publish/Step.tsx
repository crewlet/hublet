import { useEffect, useId, useState, type ReactNode } from 'react';
import { Outline, scrollToHeading, useActiveHeading } from '@crewlethq/ui/Outline';
import { useLocation } from '../../app/router';

/** The parts of the page in their order, by the id each one has on it. All but the last are steps, and numbered. */
const PARTS = { write: 'Write the file', fill: 'Add the other files', pack: 'Pack it', try: 'Try it', publish: 'Publish it', share: 'Share it', program: 'Add a program' };
type Part = keyof typeof PARTS;
const IDS = Object.keys(PARTS) as Part[];
const numberOf = (id: Part): number | undefined => (id === 'program' ? undefined : IDS.indexOf(id) + 1);
const ITEMS = IDS.map((id) => ({ id, label: [numberOf(id), PARTS[id]].filter(Boolean).join('  '), level: 1 }));

/** Below the site's bars and a little more: where a part counts as reached. */
const REACHED = 140;

/** All parts at the left, in sight the whole way down, with the one being read marked. An address with a part's name after `#` opens there. */
export function Steps() {
  const here = useLocation().at, at = IDS.find((id) => id === here);
  const read = useActiveHeading(IDS, { offset: REACHED }), [gone, goTo] = useState<string | undefined>(at);
  useEffect(() => {
    if (!at) return;
    goTo(at);
    const frame = requestAnimationFrame(() => document.getElementById(at)?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(frame);
  }, [at]);
  // At the page's end several parts are in sight at once, so the one gone to stays marked until the window has come to rest and moves again.
  useEffect(() => {
    if (!gone) return;
    let rests = false, timer = 0;
    const wait = () => { clearTimeout(timer); timer = window.setTimeout(() => { rests = true; }, 150); };
    const moved = () => { if (rests) goTo(undefined); else wait(); };
    wait();
    window.addEventListener('scroll', moved, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener('scroll', moved); };
  }, [gone]);
  return <Outline className="pb-nav" label="Steps" items={ITEMS} activeId={gone ?? read} onSelect={(id) => { goTo(id); scrollToHeading(id); }} />;
}

interface Props {
  id: Part;
  /** The words. */
  say: ReactNode;
  /** What one writes or runs, under them. */
  children: ReactNode;
}

/** One part: its name, what it is, and under that what one writes or runs. */
export function Step({ id, say, children }: Props) {
  const own = useId(), n = numberOf(id);
  return (
    <section className="pb-step" id={id} aria-labelledby={own}>
      <div className="pb-say"><h2 id={own} className="t-section">{n && <><span className="pb-n">{n}</span>{' '}</>}{PARTS[id]}</h2>{say}</div>
      <div className="pb-do">{children}</div>
    </section>
  );
}
