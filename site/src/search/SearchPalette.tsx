import { useMemo } from 'react';
import { CrewletIcon } from '@crewlethq/icons';
import { ButtonLink } from '@crewlethq/ui/Button';
import { CommandPalette, type CommandPaletteGroup } from '@crewlethq/ui/CommandPalette';
import { href, navigate } from '../app/router';
import { AppMark } from '../components/AppMark';
import { find, type Hit } from './find';
import { closeSearch, setQuery, useSearch } from './state';
import './search.css';

const row = (h: Hit) => ({ id: h.id, icon: h.app ? <AppMark app={h.app} bare /> : <CrewletIcon width={16} height={16} />, label: h.mono ? <span className="t-mono">{h.label}</span> : h.label, hint: h.hint, onSelect: () => navigate(h.to) });

/** The one search, over integrations, documentation pages, tools and the Hub's own pages. Empty, it lists the integrations; with no match it says so and offers the two ways on. */
export function SearchPalette() {
  const { open, query } = useSearch();
  const groups = useMemo<CommandPaletteGroup[]>(() => {
    const f = find(query), typed = query.trim().toLowerCase(), hub = { id: 'hub', label: 'Hub', items: f.hub.map(row) };
    // Whoever types the name of one of the Hub's own pages means that page, so Enter opens it.
    const named = typed.length > 3 && f.hub.some((h) => h.label.toLowerCase().startsWith(typed));
    return [...(named ? [hub] : []), { id: 'integrations', label: 'Integrations', items: f.integrations.map(row) }, { id: 'pages', label: 'Documentation', items: f.pages.map(row) }, { id: 'tools', label: 'Tools', items: f.tools.map(row) }, ...(named ? [] : [hub])].filter((g) => g.items.length);
  }, [query]);
  const none = !groups.length;
  return (
    <CommandPalette
      open={open} onClose={closeSearch} label="Search the hub" query={query} onQueryChange={setQuery} groups={groups}
      placeholder="Search integrations, tools and documentation" emptyMessage="No results. Check the spelling, or browse all integrations."
      footer={none ? <span className="sp-ways"><ButtonLink variant="secondary" size="small" href={href('/browse')} onClick={closeSearch}>Browse all</ButtonLink><ButtonLink variant="secondary" size="small" href={href('/publish')} onClick={closeSearch}>Publish your own</ButtonLink></span> : undefined}
    />
  );
}
