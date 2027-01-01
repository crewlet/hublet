import type { ReactNode } from 'react';
import './page-head.css';

interface Props {
  title: string;
  /** The page's one sentence. */
  lead?: ReactNode;
  /** The well with a mark at the left, 56 high, for a page about somebody. */
  mark?: ReactNode;
  /** Buttons at the right, equally high and 8 apart. */
  actions?: ReactNode;
}

/** The head of an ordinary page: its name, at most one sentence, its buttons at the right. An integration's pages have IntegrationFrame instead. */
export function PageHead({ title, lead, mark, actions }: Props) {
  return (
    <header className="ph">
      {mark}
      <div className="ph-id"><h1 className="t-title">{title}</h1>{lead && <p className="t-lead measure">{lead}</p>}</div>
      {actions && <div className="ph-acts">{actions}</div>}
    </header>
  );
}
