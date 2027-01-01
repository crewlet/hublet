import type { ReactNode } from 'react';
import './label.css';

/**
 * The label: what an integration says of itself, as questions in a fixed order, each a term at the left and its answer at the right, ruled apart.
 * It is the site's own figure. Under 760 a term stands over its answer.
 */
export function Label({ children, name }: { children: ReactNode; name: string }) {
  return <dl className="lb" aria-label={name}>{children}</dl>;
}

/** One question. `id` lets links land on it. Give no row for a fact the data lacks. */
export function LabelRow({ term, id, children }: { term: string; id?: string; children: ReactNode }) {
  return <div className="lb-row" id={id}><dt>{term}</dt><dd>{children}</dd></div>;
}
