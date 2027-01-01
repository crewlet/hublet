# DigitalOcean

Each agent has its own **personal access token** in your team at [DigitalOcean](https://www.digitalocean.com), with the scopes for the level you choose. An agent uses `doctl`, which you install in its sandbox (where it runs commands), and DigitalOcean's own MCP server, which gives it more tools. It can read Droplets, volumes, networking, DNS, databases, Kubernetes clusters, apps and monitoring. If its level allows, it can also create, change and delete them.

DigitalOcean only lets a person create a token, so you create each one and paste it. Crewlet checks what the token can do before saving it, and again at every sync, its regular check of DigitalOcean. When you turn the agent off or give it another token, Crewlet revokes the old one at DigitalOcean.

**Nobody has tried this version with a real team yet.** So far, we've only tested it against a simulated DigitalOcean. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

You need the name of your **team**, as the control panel's team menu shows it. If two of your teams have the same name, use the **Team ID** from **Settings > Team**. The first agent's token confirms that it's the right team.

## Turn on an agent

1. In the control panel's team menu, switch to the team. Open **API > Tokens > Generate New Token**.
2. Name it `crewlet-` plus the agent's handle (its short name in Crewlet), for example `crewlet-ada`. Choose the longest expiration your policy allows. When it ends, the agent's row on the **Agents** tab asks for a new one.
3. Choose **Custom Scopes**, and select the scopes that the form lists for the agent's level.
4. Click **Generate Token**. If DigitalOcean shows **Required scopes**, choose **Add scopes and continue**. It shows the token once.
5. In Crewlet, paste it for the agent and click **Test**.

| Level | What it can do |
|---|---|
| Read | Read Droplets, volumes, snapshots, networking, DNS, databases, Kubernetes clusters, apps, monitoring and projects |
| Operate | Everything in Read, plus create, change and delete all of those except projects |
| Administer | Everything in Operate, plus download cluster credentials, read database passwords, and open consoles on Droplets and apps |

**What Administer opens keeps working after the token ends.** That includes a cluster's credentials, a database password and an open console. When you take the level away, change the credentials and passwords, and check for open consoles.

Crewlet refuses a token if:

- it was created in another team
- it's missing a scope for its level, or has one from a higher level
- another agent already has it
- it has **Full Access** or **Read Only**, whatever the level
- it has a scope for billing, stored secrets, the container registry, Spaces keys, SSH keys, inference tokens, or the team's members and roles

Later on:

- **You want another level, or a new token.** You can't change a token's scopes, so create another one and paste it. Crewlet then revokes the old one.
- **You turn the agent off.** The agent loses its token right away, and Crewlet revokes it at DigitalOcean. If DigitalOcean can't be reached, Crewlet keeps trying until it's done.
- **You disconnect DigitalOcean.** Crewlet revokes every agent's token. If DigitalOcean can't be reached then, delete them there. Their names start with `crewlet-`.

### How we check a token's scopes

A token can't read its own scopes. So the integration sends about forty requests that can't change anything. For each scope that reads, it asks for a list with one row. For each scope that changes something, it sends a request that DigitalOcean always refuses, such as deleting Droplet 0. A token without the scope gets a `403`, and one with it gets a `404` or a `422`. These are the only requests of this kind that Crewlet sends, and `module.yaml` lists every one of them.

DigitalOcean has no such request for a few scopes (`spaces:read`, `spaces:update`, `droplet:admin`, `team_membership:read`, `role_management:read`). For the other scopes that change something, Crewlet checks one of each kind. So select what the form lists, and nothing else.

## What an agent can do

**The MCP server.** Each agent has DigitalOcean's own, `mcp.digitalocean.com`, signed in with the agent's token. It finds and uses the tools of every DigitalOcean product.

**doctl.** The sandbox has the token as `DIGITALOCEAN_ACCESS_TOKEN`, so `doctl` works without `doctl auth init`. Install `doctl` with a setup step:

```yaml
providers:
  sandbox:
    setup:
      - name: doctl
        files:
          .profile: |
            export PATH="$HOME/.local/bin:$PATH"
        commands:
          - |
            set -eu
            version=2.1.0; arch=$(dpkg --print-architecture)
            file="doctl-${version}-linux-${arch}.tar.gz"
            from="https://github.com/digitalocean/doctl/releases/download/v${version}"
            cd "$(mktemp -d)"
            curl -fsSL --retry 5 -o "$file" "$from/$file"
            curl -fsSL --retry 5 -o sums.txt "$from/doctl-${version}-checksums.sha256"
            grep " ${file}\$" sums.txt | sha256sum -c -
            tar -xzf "$file" doctl
            mkdir -p "$HOME/.local/bin" && mv doctl "$HOME/.local/bin/doctl"
```

| If you see | Do this |
|---|---|
| `Unable to authenticate you`, or 401 | The token has ended. Paste a new one in the agent's row |
| `You are not authorized to perform this operation`, or 403 | Choose a higher level for the agent, and paste a token for it |
| `doctl: command not found` | Add the setup step above |

## Your team in Atlas

This part is optional. Atlas is Crewlet's map of your systems. To show your team there, create one more token called `crewlet-atlas`, with **Custom Scopes** and these eight, and paste it under **Atlas token**:

| Scope | What Atlas shows |
|---|---|
| `account:read` | The team. Crewlet refuses the token without it |
| `droplet:read` | Each Droplet as a server: its name, region and addresses |
| `kubernetes:read` | Each cluster as a server: its name and region |
| `database:read` | Each managed database, and Kafka as a queue: its name, engine, version and region |
| `load_balancer:read` | Each load balancer as a server: its name, region and addresses |
| `domain:read` | Each domain, and where its A, AAAA and CNAME records point |
| `app:read` | Each app as a service: its addresses, the repositories it's built from and the databases it keeps its data in |
| `project:read` | Each Spaces bucket, by its name |

Crewlet never reads a password, a connection string, an environment variable or any DNS record other than A, AAAA and CNAME. If a scope is missing, Atlas leaves that part out and tells you which scope it needs.

**Crewlet refuses a token that can change something**, or one that can read billing or a secret. Atlas then doesn't read anything until you paste another one.

## Links to DigitalOcean

Crewlet's assistant, **Ask Crewlet**, can take you straight to the control panel, its projects, the team, the tokens and your account's security page.

## What it can't do

- **No events.** An alert at DigitalOcean doesn't trigger an agent. An agent reads alerts and metrics when you ask it to.
- **No objects in Spaces.** They need a Spaces key, which no level can create. An agent can manage the buckets, but not what's in them.
- **DigitalOcean shows the person, not the agent.** A token acts as the person who created it, in the team's audit history too. Crewlet's own history shows which agent did what.
