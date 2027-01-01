import type { ReactNode } from 'react';
import { CrewletIcon, VendorMark, type Vendor } from '@crewlethq/icons';
import { CrewletCharacter, type CrewletCharacterId } from '@crewlethq/icons/characters';
import { ArrowUpRightGlyph, BadgeCheckGlyph, BookOpenGlyph, EllipsisGlyph, GlobeGlyph, KeyGlyph, PackageGlyph, PlugGlyph, ShieldCheckGlyph, SlidersVerticalGlyph, UsersGlyph } from '@crewlethq/icons/glyphs';
import { ButtonLink } from '@crewlethq/ui/Button';
import { InlineCode } from '@crewlethq/ui/InlineCode';
import { apps, own, type App } from '../../data/hub';
import { LINKS } from '../../data/links';
import './how.css';

const OFFERED = own('slack', 'github', 'jira', 'aws', 'datadog', 'gitlab', 'cloudflare'), CHOSEN = own('slack', 'github');
const AGENTS: { name: string; face: CrewletCharacterId }[] = [{ name: 'Engineer', face: 'hexlet' }, { name: 'Support', face: 'chatlet' }, { name: 'Product', face: 'prismlet' }, { name: 'Marketing', face: 'rocketlet' }, { name: 'Operations', face: 'coglet' }];
/** What every integration comes with, whatever its app. */
const PARTS = [{ name: 'Settings', mark: SlidersVerticalGlyph }, { name: 'Access', mark: ShieldCheckGlyph }, { name: 'Hosts', mark: GlobeGlyph }, { name: 'Guide', mark: BookOpenGlyph }];
/** What Crewlet does for all of them. */
const KEEPS = [{ name: 'Secrets', mark: KeyGlyph }, { name: 'Approvals', mark: BadgeCheckGlyph }];
/** What agents work with at the other end, in each app the company chose. */
const THERE: Record<string, string> = { Slack: 'Channels', GitHub: 'Repositories' };

/** The logos stand in one colour here, so violet is left for what is Crewlet's own. */
const Logo = ({ app }: { app: App }) => <VendorMark vendor={app.mark as Vendor} size={16} muted aria-hidden="true" />;
const Tile = ({ mark, name }: { mark: ReactNode; name: string }) => <div className="hw-tile">{mark}<span>{name}</span></div>;
const Group = ({ glyph, name, children }: { glyph: ReactNode; name: string; children: ReactNode }) => <div className="hw-group"><p className="hw-name">{glyph}{name}</p><div className="hw-tiles">{children}</div></div>;
/** One arrow between two boxes, along its own word. `back` points it the other way. */
const Way = ({ says, back, flat }: { says: string; back?: boolean; flat?: boolean }) => (
  <div className="hw-way" data-flat={flat || undefined} data-back={back || undefined}><i /><span>{says}</span></div>
);

/** How the parts fit: a picture at the left, and at the right the same words explained and the two ways on. */
export function HowItWorks() {
  return (
    <section className="col hw" id="how" aria-labelledby="how-title">
      <div className="hw-map" role="img" aria-label="You install integrations from Crewlet Hub into Crewlet. Each one includes its settings, access levels, hosts and guide. You choose which agents and integrations your company has. Crewlet stores the secrets, asks for approvals and sends requests to your apps, and your apps send events back.">
        <div className="hw-box hw-hub">
          <p className="hw-title">Crewlet Hub</p>
          <Group glyph={<PlugGlyph size={12} />} name="Integrations">
            {OFFERED.map((a) => <Tile key={a.id} mark={<Logo app={a} />} name={a.title} />)}
            <Tile mark={<EllipsisGlyph size={16} />} name={`${apps.length - OFFERED.length} more`} />
          </Group>
          <Group glyph={<PackageGlyph size={12} />} name="Each one includes">{PARTS.map(({ name, mark: Mark }) => <Tile key={name} mark={<Mark size={16} />} name={name} />)}</Group>
        </div>
        <div className="hw-install"><Way says="Install" flat /></div>
        <div className="hw-box hw-company">
          <p className="hw-title">Your company</p>
          <div className="hw-row">
            <Group glyph={<UsersGlyph size={12} />} name="Agents">{AGENTS.map((a) => <Tile key={a.name} mark={<CrewletCharacter character={a.face} detail="compact" width={18} height={18} className="hw-face" />} name={a.name} />)}</Group>
            <Group glyph={<PlugGlyph size={12} />} name="Integrations">{CHOSEN.map((a) => <Tile key={a.id} mark={<Logo app={a} />} name={a.title} />)}</Group>
          </div>
        </div>
        <div className="hw-settings"><Way says="Settings" /></div>
        <div className="hw-box hw-core">
          <p className="hw-title"><CrewletIcon width={18} height={18} />Crewlet</p>
          <div className="hw-tiles">{KEEPS.map(({ name, mark: Mark }) => <Tile key={name} mark={<Mark size={16} />} name={name} />)}</div>
        </div>
        <div className="hw-both"><Way says="Requests" /><Way says="Events" back /></div>
        <div className="hw-box hw-apps">
          <p className="hw-title">Your apps</p>
          <div className="hw-tiles">{CHOSEN.map((a) => <Tile key={a.id} mark={<Logo app={a} />} name={THERE[a.title] ?? a.title} />)}</div>
        </div>
      </div>

      <div className="hw-say">
        <h2 id="how-title">How Crewlet, agents and integrations fit together</h2>
        <p><strong>Crewlet</strong> runs your agents. It stores your keys and tokens, sends requests to your apps, and asks an admin first when something needs approval.</p>
        <p><strong>Agents</strong> are your AI coworkers. They do their work in your apps, and each one gets only the access you give it.</p>
        <p><strong>Integrations</strong> connect Crewlet to an app. Each one tells you what you need to set it up, what agents can do with it, and which hosts it connects to.</p>
        <p><strong>Your apps</strong> stay as they are. Agents work in them through Crewlet, and the apps let Crewlet know when something happens, like a new message or issue.</p>
        <p><strong>Crewlet Hub</strong> is where you find integrations. Add one from the dashboard, or run <InlineCode>crewlet module add slack</InlineCode>. You see what it needs before anything is installed.</p>
        <div className="hw-acts">
          <ButtonLink variant="primary" size="large" href={LINKS.overview} target="_blank" rel="noreferrer" trailingIcon={<ArrowUpRightGlyph size={14} />}>Learn how Crewlet works</ButtonLink>
          <ButtonLink variant="secondary" size="large" href={LINKS.engine} target="_blank" rel="noreferrer" trailingIcon={<ArrowUpRightGlyph size={14} />}>Get Crewlet</ButtonLink>
        </div>
      </div>
    </section>
  );
}
