import type { ReactNode } from 'react';
import { ArrowUpRightGlyph } from '@crewlethq/icons/glyphs';
import { ButtonLink } from '@crewlethq/ui/Button';
import { DescriptionList, type DescriptionListEntry } from '@crewlethq/ui/DescriptionList';
import { InlineCode } from '@crewlethq/ui/InlineCode';
import { useTitle } from '../../app/title';
import { Code, Command } from '../../components/Code';
import { PageHead } from '../../components/PageHead';
import { LINKS } from '../../data/links';
import { COMMANDS } from '../../data/publish';
import module from './samples/module.yaml?raw';
import workflow from './samples/publish.yml?raw';
import { Step, Steps } from './Step';
import './publish.css';

const Out = ({ to, children }: { to: string; children: ReactNode }) => <a href={to} target="_blank" rel="noreferrer">{children}</a>;
const Go = ({ to, children }: { to: string; children: string }) => <ButtonLink variant="secondary" size="large" href={to} target="_blank" rel="noreferrer" trailingIcon={<ArrowUpRightGlyph size={14} />}>{children}</ButtonLink>;

/** Names at the left, what each is at the right. */
const Parts = ({ name, items }: { name: string; items: DescriptionListEntry[] }) => <DescriptionList uniform termWidth="140px" className="pb-parts" aria-label={name} items={items} />;

const file = (name: string, is: string): DescriptionListEntry => [<span className="t-mono">{name}</span>, is];
const FILES = [
  file('module.yaml', 'The file above'),
  file('README.md', "What agents can do, how to set it up, what stays in the app if you disconnect, and what the module can't do"),
  file('LICENSE', 'Any license you like'),
  file('logo.svg', 'One logo, up to 256 KiB. It should be easy to recognize at 20 pixels, on light and dark backgrounds'),
  file('module.wasm', 'The compiled program, if your module has one'),
  file('products/', 'One file per product, if the app has several'),
];
const LANGUAGES: DescriptionListEntry[] = [
  ['Go', <><Out to={LINKS.sdkGo}>A library</Out> and <Out to={LINKS.sdkGoTest}>a test kit</Out></>],
  ['TypeScript', <><Out to={LINKS.sdkTypescript}>An example</Out>, built with esbuild and Javy</>],
  ['Python', <><Out to={LINKS.sdkPython}>An example</Out>, built with py2wasm</>],
];

/** From an empty folder to a package that others can install: six steps in the order one takes them, then what a program is for, and all of them listed at the left. */
export function Publish() {
  useTitle('Publish', 'Build an integration for Crewlet agents in your own repository, and share it with others.');
  return (
    <div className="col">
      <PageHead title="Publish an integration" lead="Build it in your own repository, then share its address so that anyone can install it." actions={<><Go to={LINKS.guide}>Guide</Go><Go to={LINKS.format}>Module format</Go></>} />
      <div className="pb">
        <Steps />
        <div className="pb-main">
          <Step id="write" say={<>
            <p>You write an integration as a module, which is a folder with a <InlineCode>module.yaml</InlineCode> file in it. The file says what the app needs, which events trigger agents, and what agents can do. Here's a complete one.</p>
            <ul>
              <li>Every tool here has <InlineCode>as: company</InlineCode>, so it uses the company's account. Without it, a tool signs in as the agent, and agents have no sign-in in this example.</li>
              <li><InlineCode>writes: false</InlineCode> tells Crewlet that this POST doesn't change anything.</li>
              <li>Put placeholders like <InlineCode>{'"{args.text}"'}</InlineCode> in quotes.</li>
            </ul>
          </>}>
            <Code whole code={module} language="yaml" filename="module.yaml" />
          </Step>
          <Step id="fill" say={<p>These files go into the package. Anything else in the folder is left out.</p>}>
            <Parts name="Files of a package" items={FILES} />
          </Step>
          <Step id="pack" say={<>
            <p>Packing checks the folder the same way Crewlet does. You get one packed file, or a list of everything to fix, with line numbers.</p>
            <p>If you don't have <Out to={LINKS.commands}>the command</Out> installed, run this image in the module's folder instead. It's built from the main branch.</p>
          </>}>
            <Command line={COMMANDS.pack} />
            <Command line={COMMANDS.image} />
          </Step>
          <Step id="try" say={<>
            <p>The first command shows what a tool would send, without sending it.</p>
            <p>Then add the packed file to a Crewlet company you only use for testing, connect a real account and try each tool.</p>
          </>}>
            <Command line={COMMANDS.try} />
            <Command line={COMMANDS.add} />
          </Step>
          <Step id="publish" say={<>
            <p>Commit this file to your repository on GitHub. When you push a version tag, <Out to={LINKS.action}>our action</Out> checks the integration and publishes it in your account. If something is wrong, the Actions tab of your repository shows what to fix.</p>
            <ul>
              <li>The tag and the <InlineCode>version</InlineCode> in <InlineCode>module.yaml</InlineCode> have to match.</li>
              <li>If <InlineCode>module.yaml</InlineCode> is in a folder, add <InlineCode>with:</InlineCode> and <InlineCode>folder: integrations/translate</InlineCode> to the last step.</li>
              <li>If your module has a program, build <InlineCode>module.wasm</InlineCode> in a step before the last one.</li>
            </ul>
            <p>You can't change a version once it's published. If you need to fix something, publish a new version.</p>
          </>}>
            <Code whole code={workflow} language="yaml" filename=".github/workflows/publish.yml" />
            <Command line={COMMANDS.tag} />
          </Step>
          <Step id="share" say={<>
            <p>Anyone can install your integration with its address: the name of your repository on <InlineCode>ghcr.io</InlineCode>, then the version. If <InlineCode>module.yaml</InlineCode> is in a folder, that folder's name comes after the repository's.</p>
            <p>In Crewlet, they open <b>Integrations › Add integration › Add one from an address or a file</b>, and paste it. Before they install it, Crewlet shows them what it asks for.</p>
            <p>It's yours to maintain. Put the address in your README, so people can find it.</p>
          </>}>
            <Command line={COMMANDS.address} />
          </Step>
          <Step id="program" say={<>
            <p>You only need a program for things the file can't describe, like a tool that makes several requests. It's a WebAssembly file, so you can use any language that compiles to it. <Out to={LINKS.protocol}>The protocol</Out> explains how Crewlet and your program talk to each other.</p>
            <p><Out to={LINKS.sdk}>The SDK</Out> uses the <Out to={LINKS.sdkLicence}>Apache License 2.0</Out>.</p>
          </>}>
            <Command line={COMMANDS.sdk} />
            <Parts name="Languages" items={LANGUAGES} />
          </Step>
        </div>
      </div>
    </div>
  );
}
