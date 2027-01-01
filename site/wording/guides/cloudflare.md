# Cloudflare

Each agent has its own **account API token** at [Cloudflare](https://www.cloudflare.com), at the level you choose. Crewlet creates, renews and deletes these tokens with one token that you create once. The agent's sandbox, where it runs commands, has Cloudflare's own MCP server. This server gives the agent its tools, and is already signed in with the agent's token.

**Nobody has tried this version with a real account yet.** So far, we've only tested it against a simulated Cloudflare. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

You need the **account ID** from your account's [overview page](https://dash.cloudflare.com), and one **provisioner token**: an account API token that can create other tokens. The form lists every permission it needs. You can leave out the ones for a level you never give. That level is then shown as unavailable, with what to add.

The token needs every permission you want to give to agents, because Crewlet can't give them anything the token doesn't have. List your **zones** to limit agents to them. Otherwise they can reach every zone in the account.

**Test** tells you how many zones the token reaches, when it ends, which level it can't give, and what else Atlas could show.

## Access levels

| Level | What it allows in Cloudflare |
|---|---|
| Read | Read zones and their settings, DNS records, cache, transform, firewall and WAF rules, IP lists, certificates and analytics |
| Operate | Everything in Read, plus purge the cache and edit cache rules |
| Configure | Everything in Operate, plus edit transform and compression rules and every zone setting, including the SSL mode and the security level |
| Secure | Everything in Configure, plus edit WAF rules and the account's IP lists |

If an agent allows traffic with **Secure**, that traffic stays allowed after its token ends, so check its rules when you take that level away.

No level can change a DNS record, a certificate or an origin rule. If an agent has to, give it that one permission on top of its level, such as **DNS: Edit**, only for the zones that need it and for as long as it takes. An agent can also ask you for it.

You can't give any agent the permissions that create tokens, manage the account's members, reach its billing or decide who signs in through Cloudflare Access.

## An agent's token

- It's called `crewlet-<agent>`. If a token with that name already exists and Crewlet didn't create it, Crewlet never touches it.
- It ends after 90 days. Crewlet renews it two weeks before that.
- If someone changes it at Cloudflare, Crewlet changes it back to what you chose. If someone disables it there, it stays off until you decide.
- If you turn the agent off, its token is disabled, then deleted. If you turn it back on, it gets a new one.
- If a token ended because Crewlet was stopped for a long time, Crewlet replaces it. The old one no longer works, but it stays in Cloudflare's list until you delete it.
- An account can have up to 500 of these tokens.

## Atlas

Atlas is Crewlet's map of your systems. It shows your zones, the names in them that point somewhere, whether each one goes through Cloudflare, and their certificates with the dates they end. Atlas can also show Workers, Pages projects, Tunnels and R2 buckets. For each of these, the provisioner token needs one more read permission. Everything else works without those.

Crewlet only asks for A, AAAA and CNAME records, so it never reads a key in a TXT record. For a Pages project, it only uses the name. Cloudflare sends the project's variables in the same answer, and the integration throws them away unread.

An agent can wait for two things: **a zone's status**, and **whether a DNS record is there** and what it points to. For a TXT record, it only learns whether it's there.

## Troubleshooting

| What you see | What to do |
|---|---|
| Cloudflare didn't accept the company's token (the provisioner token) | It's disabled, it has ended, or it belongs to another account. Create a new one and replace it in Crewlet |
| The company's token is missing a permission | Add it to the token at Cloudflare. Its value stays the same |
| Cloudflare doesn't offer a permission to this account | The account doesn't have the product the permission belongs to. Choose another level |
| A zone isn't found | Correct its name, or give the token access to it |
| The agent gets `403 "request is not authorized"` | It's missing one permission. Give it that one on top of its level |
| The agent's MCP server refuses every call | Check whether someone put an IP address filter on its token. The server refuses a token that has a filter |
