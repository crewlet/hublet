import type { ReactNode } from 'react';
import { InfoGlyph, TriangleAlertGlyph } from '@crewlethq/icons/glyphs';
import './notice.css';

/**
 * A fact said calmly beside what it is about: a hairline, a glyph and the sentence. `heed` is the amber one, and amber means one thing:
 * this needs your attention before you go on. `action` is its one button.
 */
export function Notice({ children, heed, action }: { children: ReactNode; heed?: boolean; action?: ReactNode }) {
  return (
    <div className={'nt' + (heed ? ' nt-heed' : '')} role="note">
      {heed ? <TriangleAlertGlyph size={16} aria-hidden="true" /> : <InfoGlyph size={16} aria-hidden="true" />}
      <p>{children}</p>
      {action}
    </div>
  );
}
