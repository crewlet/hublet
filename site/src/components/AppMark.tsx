import { VendorMark, type Vendor } from '@crewlethq/icons';
import type { App } from '../data/hub';
import './app-mark.css';

/** The kit's drawing of the app's logo, or else the package's own. That one is somebody else's file, so it is only ever an image. */
const Logo = ({ app, size, className }: { app: App; size: number; className?: string }) =>
  app.mark ? <VendorMark vendor={app.mark as Vendor} size={size} className={className} /> : <img src={app.logo} width={size} height={size} alt="" className={className} />;

/** An app's logo in its well: 40 in a card and in the hero, 56 in the head of its page. `bare` is the logo alone at 16, for a chip or a line of text. */
export function AppMark({ app, size = 40, bare }: { app: App; size?: 40 | 56; bare?: boolean }) {
  if (bare) return <Logo app={app} size={16} className="am-bare" />;
  return <span className="am" data-size={size} aria-hidden="true"><Logo app={app} size={size === 56 ? 30 : 24} /></span>;
}
