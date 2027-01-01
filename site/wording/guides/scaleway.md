# Scaleway

Each agent has its own **IAM application** in your Organization at [Scaleway](https://www.scaleway.com), with one policy that sets its level in the projects you choose, and one API key. An agent uses the `scw` CLI, which you install in its sandbox (where it runs commands). It can read servers, storage, networks, DNS and databases. If its level allows, it can also change them.

Crewlet creates each application, policy and key, renews the key before it ends, and deletes all three when you turn the agent off. You create one API key that lets Crewlet do this.

**Nobody has tried this version with a real Organization yet.** So far, we've only tested it against Scaleway's documentation. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

1. In the Scaleway console, open [IAM > Applications](https://console.scaleway.com/iam/applications) and create an application called `crewlet-provisioner`. An application keeps working when the person who created it leaves.
2. Open [Policies](https://console.scaleway.com/iam/policies) and create a policy for it, with one rule whose scope is the **Organization** and these permission sets:

   | Permission set | What it's for |
   |---|---|
   | IAMApplicationManager | Create and delete the agents' applications and keys |
   | IAMPolicyManager | Write each agent's policy |
   | ProjectReadOnly | List the projects you can give to an agent |

3. To [see more in Atlas](#your-projects-in-atlas), add a rule for all current and future projects with any of the read-only sets listed there.
4. Open [API keys](https://console.scaleway.com/iam/api-keys) and generate a key for the application, with an expiration date. Scaleway shows the secret key once.
5. Paste the **Organization ID**, the **access key** and the **secret key**, and click **Test**.

**This key has admin powers.** Anyone who can write policies can give any application anything, and Scaleway has no condition that would limit this to your agents. So:

- **Give it an expiration date, and replace it before then.** You can't change a key's expiration date later. Once it ends, you can't turn on, change or renew an agent until you paste a new one.
- **Limit it to Crewlet's address** if that's a fixed one. Add the condition `request.ip == "203.0.113.7"` to each rule of its policy, with your address. A condition on the resource doesn't work, and the test refuses it.

The test refuses a key that belongs to a user or another Organization, or that's missing a set it needs. It also tells you if the key has more than it needs.

## Turn on an agent

Choose its level and at least one project. Crewlet does everything else.

| Level | What it can do in its projects |
|---|---|
| Read | Read servers, disks, bucket settings and object names, Load Balancers, networks, IP addresses, DNS zones, databases, Redis clusters, registries and Cockpit |
| Operate | Everything in Read, plus start and stop servers, change security groups, flexible IPs, private NICs and placement groups, and manage Load Balancers, private networks, VPCs, gateways, IP addresses and Grafana dashboards |
| Administer | Everything in Operate, plus create, change and delete servers, disks, databases, Redis clusters, Kubernetes clusters and registry images |

Every level also reads the Organization's projects, quotas and audit trail.

- **Read can read a server's user data.** Keep secrets out of cloud-init scripts.
- **What Administer opens keeps working after the key ends.** That goes for a server's SSH keys and startup scripts, a copied disk, a database user, a cluster's kubeconfig and a public image. When you take the level away, check for these and change or delete them.
- **A key's default project** is the agent's first project by ID.

Later on:

- **You choose another level or other projects.** Crewlet changes the policy. The key stays.
- **The key ends.** Each one lasts 90 days. Crewlet creates the next one before that and then deletes the old one. It also does this when you click **Rotate**. If your Organization doesn't let a key last 90 days, the agent's row on the **Agents** tab tells you. Raise the limit under **Organization > Security**.
- **You turn the agent off.** Its keys, policy and application are deleted. If you turn it back on, it gets new ones.
- **Someone changes something at Scaleway.** Crewlet changes edited rules back. If someone deleted an agent's policy, the agent is off until you turn it on again in Crewlet. If someone added a policy or a key to its application, that stays, and the integration's page names it.
- **You disconnect Scaleway.** The agents' applications are deleted. `crewlet-provisioner` is yours: delete it at Scaleway.

A new Organization can have 100 applications, 100 keys and 50 policies. Each agent uses one of each. Scaleway raises a [quota](https://console.scaleway.com/organization/quotas) when you ask.

### Extra permissions

You can also give an agent a single permission set on top of its level, for a limited time or for good, in its own projects or in others. For example, give it `KubernetesFullAccess` for four hours. When Scaleway refuses something, an agent can ask you for the set it's missing.

**You can never give an agent** a set for IAM, billing, managing the Organization or its projects, secrets, encryption keys, SSH keys, objects in a bucket, a bucket's policy, changes to DNS, all of Cockpit, a cluster's `system:masters`, or all products at once.

**You can only give `ObjectStorageBucketsWrite` for up to 4 hours.** It's the smallest set that can change who can list a bucket, but it can do much more than that. In every bucket of its projects, it can let anyone read the list or write objects, and it can set rules that delete objects. It can't read an object. Scaleway's audit trail doesn't cover Object Storage, so there's no record of what was done with it. If a bucket has a bucket policy, only the users and applications in that policy can use it, whatever permissions the agent has.

## What an agent can do

The sandbox has the agent's key as `SCW_ACCESS_KEY` and `SCW_SECRET_KEY`, with `SCW_DEFAULT_ORGANIZATION_ID` and `SCW_DEFAULT_PROJECT_ID`. `scw` reads all of them by itself. To work in another project, add `project-id=` to a command. Install `scw` with a setup step:

```yaml
providers:
  sandbox:
    setup:
      - name: scw
        files:
          .profile: |
            export PATH="$HOME/.local/bin:$PATH"
        commands:
          - |
            set -eu
            version=2.69.0; arch=$(dpkg --print-architecture)
            file="scaleway-cli_${version}_linux_${arch}"
            from="https://github.com/scaleway/scaleway-cli/releases/download/v${version}"
            cd "$(mktemp -d)"
            curl -fsSL --retry 5 -o "$file" "$from/$file"
            curl -fsSL --retry 5 -o sums.txt "$from/SHA256SUMS"
            grep " ${file}\$" sums.txt | sha256sum -c -
            mkdir -p "$HOME/.local/bin" && install -m 0755 "$file" "$HOME/.local/bin/scw"
```

`scw` works in Paris (`fr-par`, `fr-par-1`) unless a command says otherwise, or the sandbox has `SCW_DEFAULT_REGION` and `SCW_DEFAULT_ZONE`.

| If you see | Do this |
|---|---|
| `insufficient permissions`, or 403 `permissions_denied` | Choose a higher level for the agent, add the project, or give it the set |
| `AccessDenied` from Object Storage | The same. If the bucket has a bucket policy, only a person can change that |
| `authentication is denied`, or 401 | Its key was deleted at Scaleway. Crewlet creates another one at the next sync, its regular check of Scaleway |
| `scw: command not found` | Add the setup step above |

## Your projects in Atlas

Atlas is Crewlet's map of your systems. It shows each project as an account. If the policy of `crewlet-provisioner` has more read-only sets, in a rule for all current and future projects, Atlas also shows what's in them:

| Permission set | What Atlas shows |
|---|---|
| `InstancesReadOnly` | Each Instance as a server: its name, zone and addresses |
| `KubernetesReadOnly` | Each cluster as a server: its name and region |
| `LoadBalancersReadOnly` | Each Load Balancer as a server: its name, zone and addresses |
| `RelationalDatabasesReadOnly` | Each managed database: its name, region, engine and version |
| `RedisReadOnly` | Each Redis cluster: its name, zone and version |
| `ObjectStorageBucketsRead` | Each bucket in Paris, Amsterdam and Warsaw: its name and region, but no objects |
| `DomainsDNSReadOnly` | Each DNS zone, and where its A, AAAA and CNAME records point |
| `ContainersReadOnly` | Each Serverless Container, by its name |
| `FunctionsReadOnly` | Each Serverless Function, by its name |

If a set is missing, Atlas leaves that part out and tells you which one it needs.

Crewlet never reads an environment variable, a user, a password, a kubeconfig, user data or any DNS record other than A, AAAA and CNAME. But each of these sets lets the key read more than Atlas needs, such as a server's user data or a container's plain environment variables. Leave out what you don't want this key to reach.

## Links to Scaleway

Crewlet's assistant, **Ask Crewlet**, can take you straight to the console, to the Organization's settings, projects, quotas and security, and to IAM's applications, policies and API keys.

## What it can't do

- **No events.** An alert at Scaleway doesn't trigger an agent. An agent reads Cockpit when you ask it to.
- **No objects, secrets or changes to DNS.** No level and no extra permission allows them.
