import { SearchGlyph } from '@crewlethq/icons/glyphs';
import { Button, ButtonLink } from '@crewlethq/ui/Button';
import { href, useLocation } from '../../app/router';
import { useTitle } from '../../app/title';
import { IntegrationTile } from '../../components/Integration';
import { apps, moduleOf, type App } from '../../data/hub';
import { openSearch } from '../../search/state';
import './lost.css';

/** The integration an address names all the same: by its own name, by its package's, or with a version or a page it does not have. */
const named = (path: string): App | undefined => {
  for (const part of path.toLowerCase().split('/').filter(Boolean)) {
    const app = apps.find((a) => a.id.split('/')[1] === part.replaceAll('_', '-')) ?? apps.find((a) => moduleOf(a).name === part);
    if (app) return app;
  }
  return undefined;
};

/** No page has this address: the page says which, shows the integration it names if there is one, and leads to the search and to the list. */
export function Lost() {
  const { path } = useLocation(), app = named(path);
  useTitle('Page not found');
  return (
    <div className="col lo" data-lost>
      <h1 className="t-title">Page not found</h1>
      <p className="t-mono lo-at">{path}</p>
      {app && <div className="lo-app"><p className="t-body">Did you mean this one?</p><IntegrationTile app={app} /></div>}
      <div className="lo-ways">
        <Button variant="secondary" size="medium" leadingIcon={<SearchGlyph size={14} />} onClick={() => openSearch()}>Search</Button>
        <ButtonLink variant="secondary" size="medium" href={href('/browse')}>All integrations</ButtonLink>
      </div>
    </div>
  );
}
