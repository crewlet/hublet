import { ButtonLink } from '@crewlethq/ui/Button';
import { href } from '../../app/router';
import { IntegrationGrid } from '../../components/Integration';
import { apps, own } from '../../data/hub';

/** Eight of them, from as many kinds as there are places, and no logo twice. */
const EIGHT = own('slack', 'github', 'jira', 'datadog', 'aws', 'google-cloud', 'app-store-connect', 'google-ads');

/** Eight integrations, and the way to all of them. */
export function Featured() {
  return (
    <section className="col hl" id="integrations" aria-labelledby="integrations-title">
      <div className="hl-head">
        <h2 id="integrations-title" className="t-section">Integrations</h2>
        <ButtonLink variant="secondary" size="small" href={href('/browse')}>See all {apps.length}</ButtonLink>
      </div>
      <IntegrationGrid of={EIGHT} />
    </section>
  );
}
