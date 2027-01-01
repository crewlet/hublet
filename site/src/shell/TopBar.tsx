import { VendorMark } from '@crewlethq/icons';
import { ArrowUpRightGlyph, SearchGlyph } from '@crewlethq/icons/glyphs';
import { IconButton, IconButtonLink } from '@crewlethq/ui/IconButton';
import { Kbd } from '@crewlethq/ui/Kbd';
import { SearchTrigger } from '@crewlethq/ui/SearchTrigger';
import { href, useLocation } from '../app/router';
import { HubMark } from '../components/HubMark';
import { LINKS } from '../data/links';
import { openSearch } from '../search/state';

const PLACES = [{ to: '/browse', label: 'Integrations' }, { to: '/publish', label: 'Publish' }];

/** The site's bar: the Hub's mark and name, the places, the search and GitHub. No sign-in: there are no accounts. */
export function TopBar() {
  const { path } = useLocation();
  return (
    <header className="tb">
      <div className="col tb-in">
        <a className="tb-brand u-press" href={href('/')} aria-label="Crewlet Hub, home"><HubMark /><span>Hub</span></a>
        <nav className="tb-nav" aria-label="Site">
          {PLACES.map((p) => <a key={p.to} className="tb-link" href={href(p.to)} aria-current={path === p.to || (p.to === '/browse' && path.split('/').length > 2) ? 'page' : undefined}>{p.label}</a>)}
          <a className="tb-link tb-out" href={LINKS.docs} target="_blank" rel="noreferrer">Docs<ArrowUpRightGlyph size={14} aria-hidden="true" /></a>
        </nav>
        <div className="tb-end">
          <SearchTrigger className="tb-search" variant="toolbar" label="Search" shortcut={<Kbd>/</Kbd>} keyshortcuts="/" onClick={() => openSearch()} />
          <IconButton className="tb-search-small" label="Search" variant="ghost" icon={<SearchGlyph size={17} />} onClick={() => openSearch()} />
          <IconButtonLink label="GitHub" href={LINKS.github} target="_blank" rel="noreferrer" variant="ghost" icon={<VendorMark vendor="github" size={17} />} />
        </div>
      </div>
    </header>
  );
}
