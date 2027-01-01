import { CrewletIcon } from '@crewlethq/icons';
import { ArrowUpRightGlyph } from '@crewlethq/icons/glyphs';
import { ButtonLink } from '@crewlethq/ui/Button';
import { useTitle } from '../../app/title';
import { IntegrationGrid } from '../../components/Integration';
import { PageHead } from '../../components/PageHead';
import { apps, moduleOf, modules, type Publisher as By } from '../../data/hub';
import { LINKS } from '../../data/links';

const some = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`;

/** One publisher: its own places, and everything it publishes, by name. */
export function Publisher({ by }: { by: By }) {
  const own = by.id === 'crewlet', theirs = apps.filter((a) => moduleOf(a).publisher === by.id).sort((a, b) => a.title.localeCompare(b.title, 'en'));
  const lead = `${some(theirs.length, 'integration')} in ${some(modules.filter((m) => m.publisher === by.id).length, 'package')}`;
  const places = [...(own ? [['crewlet.com', LINKS.crewlet] as const] : []), ['GitHub', `https://github.com/${by.name}`] as const];
  useTitle(by.name, `${lead}, published by ${by.name}.`);
  return (
    <div className="col">
      <PageHead
        title={by.name} lead={lead}
        mark={own ? <span className="am" data-size={56} aria-hidden="true"><CrewletIcon width={34} height={34} /></span> : undefined}
        actions={places.map(([label, to]) => <ButtonLink key={label} variant="secondary" size="large" href={to} target="_blank" rel="noreferrer" trailingIcon={<ArrowUpRightGlyph size={14} />}>{label}</ButtonLink>)}
      />
      <IntegrationGrid of={theirs} label={`Integrations by ${by.name}`} />
    </div>
  );
}
