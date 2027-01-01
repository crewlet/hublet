# Datadog

When a monitor sends an alert, it triggers the agent the monitor is tagged with. Each agent has its own **service account** in [Datadog](https://www.datadoghq.com), with the Datadog role you choose.

**Nobody has tried this version with a real organization yet.** So far, we've only tested it against a simulated Datadog. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

You need two keys from the same organization, and the region it's in:

- An **API key**, from *Organization Settings > API Keys*.
- An **application key**, from *Organization Settings > Application Keys*. Crewlet acts as the user who created it. That user needs **User Access Manage** and **Service Account Write**, and a role that can manage integrations. The Datadog Admin Role has all of this.

**Test** only reads. It tells you which key or permission is missing.

Crewlet creates the webhook in Datadog, which sends your alerts to Crewlet, and keeps its address correct. If someone edits it there, Crewlet changes it back at the next sync, its regular check of Datadog.

## Send alerts to your agents

1. Add `@webhook-crewlet` to the message of each monitor whose alerts an agent should see. Without it, Datadog doesn't send anything.
2. Tag the monitor `crewlet:<agent>`, for example `crewlet:ada`. A monitor can have the tag more than once, and it triggers each agent you name.

If an alert isn't tagged with an agent, it goes to the **fallback agent**, which is told that the alert may belong to someone else. If you haven't chosen one, the alert is ignored.

An alert, its recovery and the next alert from the same monitor are one conversation.

You can change the webhook's name and the tag's name in the settings. If you change the **webhook name**, monitors that still use the old one keep working. The integration's page reminds you of the old webhook until you delete it in Datadog. Two companies that share one organization need two webhook names.

## Turn on an agent

Choose one of your organization's roles for the agent. Crewlet then creates its service account and an application key.

| What you do | What happens in Datadog |
|---|---|
| Turn an agent on | It gets a service account with that role, and a key |
| Choose another role | The account moves to it, and is never without a role |
| Turn it off | The account is disabled and its keys are deleted |
| Turn it back on | The same account is enabled, with a new key |
| Make a new key | The new key is saved first, then the old one is deleted |
| Remove it | The account stays, disabled, because Datadog never deletes a user |

If someone changes an agent's role in Datadog, Crewlet changes it back. If someone disables its account there, it stays off until a person turns it on again.

What a role allows is set in Datadog. **Datadog Admin Role** manages users, keys and billing.

## What an agent can do

An agent uses the tools of Datadog's MCP server, with its own key. An admin has to turn on **MCP Access** in Datadog's organization settings. The agent's role needs `mcp_read`, and `mcp_write` for tools that change something. Datadog doesn't have this server in the US1-FED region.

An agent can also wait for a monitor, with the check **The state of one of the organization's monitors**.

## Links to Datadog

Crewlet's assistant, **Ask Crewlet**, can take you straight to your own Datadog, in the region you chose: your monitors and the form for a new one, your API and application keys, your users and roles, and your webhooks.

## Atlas

Atlas is Crewlet's map of your systems. Once an hour, unless you set another interval, Crewlet reads what Datadog watches:

| What it reads | Permission | What Atlas shows |
|---|---|---|
| Monitors | `monitors_read` | Each monitor and its state, and what its `service:` and `host:` tags name |
| Service catalog | `apm_service_catalog_read` | Each service and the repositories it links to |
| Hosts | `hosts_read` | Each host and its environment |
| Synthetic tests | `synthetics_read` | The address and the host name each running test checks |

The user who created the application key needs these permissions. If one is missing, only that list is left out, and the integration's page tells you what to grant. A list with more than 20,000 entries is left out too.

Crewlet never keeps a monitor's query or message, a test's headers, body or variables, or anyone's name or address. The only tags it keeps are `service:`, `host:` and a host's `env:`.

## What it can't do

- **It can't prove that an event really comes from Datadog.** Datadog doesn't sign its events, so the webhook carries a long token instead, which Crewlet creates and checks.
- **It can't change monitors.** You add the webhook and the tag to a monitor yourself.
