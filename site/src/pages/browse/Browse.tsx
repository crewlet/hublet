import { useState } from 'react';
import { ListFilterGlyph, SearchGlyph } from '@crewlethq/icons/glyphs';
import { Button } from '@crewlethq/ui/Button';
import { Checkbox, CheckboxGroup } from '@crewlethq/ui/Checkbox';
import { Input } from '@crewlethq/ui/Input';
import { replace, useLocation } from '../../app/router';
import { useTitle } from '../../app/title';
import { IntegrationGrid } from '../../components/Integration';
import { apps } from '../../data/hub';
import { filtersOf, GROUPS, matching, type Group } from './filters';
import './browse.css';

/** Every integration, with the search and the filters at the left. All of them live in the address, so a narrowed list can be sent to somebody. */
export function Browse() {
  useTitle('Integrations');
  const { query } = useLocation(), [open, setOpen] = useState(false), now = filtersOf(query), shown = matching(now);
  const chosen = GROUPS.reduce((n, g) => n + (now.on[g.id]?.length ?? 0), 0), narrowed = chosen > 0 || !!now.words;
  const put = (change: Record<string, string>) => {
    const q = new URLSearchParams(query);
    for (const [name, value] of Object.entries(change)) if (value) q.set(name, value); else q.delete(name);
    replace(q.size ? `/browse?${q.toString().replaceAll('%2C', ',')}` : '/browse');
  };
  const clear = () => put({ q: '', ...Object.fromEntries(GROUPS.map((g) => [g.id, ''])) });
  const choices = (g: Group) => {
    const on = now.on[g.id] ?? [], of = matching(now, g.id).map(g.of);
    return g.options.map((o) => {
      const is = on.includes(o.value), n = of.filter((v) => v === o.value).length;
      return <Checkbox key={o.value} checked={is} disabled={!n && !is} onCheckedChange={() => put({ [g.id]: g.options.map((x) => x.value).filter((v) => on.includes(v) !== (v === o.value)).join(',') })} label={<><span>{o.label}</span><span className="br-n u-num" aria-hidden="true">{n}</span></>} />;
    });
  };
  return (
    <div className="col br">
      <header className="br-head">
        <h1 className="t-title">Integrations</h1>
        <p className="br-count u-num" role="status">{narrowed ? `${shown.length} of ${apps.length}` : apps.length}</p>
        {narrowed && shown.length > 0 && <Button variant="secondary" size="small" onClick={clear}>Clear filters</Button>}
      </header>
      <aside className="br-side" role="search" aria-label="Integrations">
        <Input containerClassName="br-search" type="search" leading={<SearchGlyph size={16} />} aria-label="Search integrations" placeholder="Search integrations" value={now.words} onChange={(e) => put({ q: e.target.value })} onClear={now.words ? () => put({ q: '' }) : undefined} autoComplete="off" spellCheck={false} />
        <Button className="br-more" variant="secondary" size="medium" leadingIcon={<ListFilterGlyph size={16} />} aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>{chosen ? `Filters · ${chosen}` : 'Filters'}</Button>
        <div id="filters" className="br-groups" data-open={open || undefined}>{GROUPS.map((g) => <CheckboxGroup key={g.id} className="br-group" legend={g.label}>{choices(g)}</CheckboxGroup>)}</div>
      </aside>
      <div className="br-list">
        {shown.length
          ? <IntegrationGrid of={shown} label="Integrations" />
          : <div className="br-none"><h2 className="t-sub">No integrations found</h2><Button variant="secondary" size="medium" onClick={clear}>Show all</Button></div>}
      </div>
    </div>
  );
}
