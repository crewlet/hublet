import { Fragment } from 'react';
import { Copyable } from '@crewlethq/ui/Copyable';
import { CopyButton } from '../../components/CopyButton';
import { Notice } from '../../components/Notice';
import { addressOf, type Module } from '../../data/hub';
import './install.css';

/** Where the dashboard takes an address, step by step. */
const WAY = ['Company', 'Integrations', 'Add integration', 'Add one from an address or a file'];

/**
 * The page's one main thing: the package's address with the page's one filled button, then the two ways to use it. An engine knows only
 * Crewlet's own packages by their names, and only the newest version of each, so everything else is installed by its address.
 */
export function InstallBox({ module, version }: { module: Module; version: string }) {
  const address = addressOf(module, version), command = `crewlet module add ${version === module.version && module.publisher === 'crewlet' ? module.name : address}`;
  return (
    <section className="ib" id="install" aria-labelledby="ib-title">
      <h2 id="ib-title" className="t-sub">Install</h2>
      <div className="ib-address">
        <code className="ib-code" data-scrolls>{address.split('/').map((part, i) => <Fragment key={i}>{i > 0 && <>/<wbr /></>}{part}</Fragment>)}</code>
        <CopyButton variant="primary" size="large" text={address}>Copy address</CopyButton>
      </div>
      <dl className="ib-ways">
        <div><dt>In the dashboard</dt><dd><ol className="ib-way" aria-label="Where to paste it">{WAY.map((w) => <li key={w}>{w}</li>)}</ol></dd></div>
        <div><dt>In a terminal</dt><dd><Copyable variant="compact" value={command} ariaLabel="Copy the command" /></dd></div>
      </dl>
      <Notice>No Crewlet release can install integrations from the Hub yet. For now, use a build of Crewlet's main branch. The package format may still change.</Notice>
    </section>
  );
}
