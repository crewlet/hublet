# GitHub

Each agent has its own **GitHub App** in your organization. It reads, pushes, reviews and comments under its own name, with the permissions and repositories you choose. Assign it an issue, ask it for a review or mention it on [GitHub](https://github.com), and it gets to work.

**Nobody has tried this version with a real organization yet.** So far, we've only tested it against GitHub's documentation. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

Enter your **organization**, as in `github.com/acme`. Leave both addresses as they are unless you host GitHub yourself. If you do, enter your server's address, such as `https://github.example.com`, and its API's, `https://github.example.com/api/v3`. On github.com, the form's **Test** checks whether GitHub shows an organization with that name. GitHub hides some organizations from the public, and you can still connect those.

Then choose the **GitHub activity to send to agents**:

- **Repositories where an agent's app is installed.** Nothing else to set up. Each agent gets events from its own repositories.
- **Every repository in the organization, including new ones.** This needs a token from an organization owner: a classic one with the `admin:org_hook` scope, or a fine-grained one that can read and write the organization's webhooks. Crewlet uses it to manage one webhook, and agents never see it.

Crewlet creates the webhooks on GitHub, which tell it what happens there, and keeps their settings correct. If someone edits one, Crewlet changes it back at the next sync, its regular check of GitHub. If Crewlet was offline for a while, it asks GitHub to resend what it missed, up to three days back.

## Turn on an agent

1. Choose its permissions. If it shouldn't get every repository its app is installed on, choose its repositories too.
2. Click **Create app on GitHub**. GitHub opens a page with everything filled in. Someone who can manage the organization's apps confirms it.
3. Click **Install app on GitHub** and pick the repositories. An organization owner does this, or approves it.

GitHub then gives the app's key to Crewlet, once. You don't need to copy anything.

| Permission | What it allows |
|---|---|
| Contents | Read the code. With write: push, create branches and merge |
| Issues | Read issues. With write: open, change and comment on them |
| Pull requests | Read pull requests. With write: open, review and comment on them |
| Checks | Read the check results of a commit. With write: report one |
| Actions | Read workflow runs and their logs. With write: start, cancel and rerun them |
| Deployments | Read deployments. With write: create one |
| Workflows | Change the files in `.github/workflows` |

Every token lasts an hour and only covers these permissions and repositories, even if the app itself can do more.

| What you do | What happens on GitHub |
|---|---|
| Give a permission the app already has, or take one away | The agent's next token has it, or no longer has it |
| Give one the app doesn't have | You add it to the app, then an owner accepts it. The agent's row on the **Agents** tab tells you which one and links there. Until then, the agent keeps working with what it had |
| Give it a repository the app isn't installed on | You add it to the installation. The agent's row links there |
| Turn the agent off | The installation is suspended. The app and its key stay |
| Turn it back on | The installation is active again. If a person suspended it on GitHub, they have to reactivate it there |
| Remove its access | The app is uninstalled. Only a person can delete it, and the agent's row links there |

## What an agent can do

**In the agent's sandbox, where it runs commands, git and `gh` are already signed in as its app** for as long as it's working on something. `git clone https://github.com/acme/shop` and `gh pr create` work without a login. When the agent commits to a GitHub repository, GitHub shows its app as the author.

The token isn't in an environment variable, because it lasts an hour and the agent's work can take longer. If a tool needs it in one, get it from `gh` each time:

```sh
GITHUB_TOKEN=$(gh auth token) some-tool
```

**On github.com, agents also have the tools of [GitHub's own MCP server](https://github.com/github/github-mcp-server)**: repositories, issues, pull requests, users, and workflow runs with their logs. GitHub only runs that server for github.com. If you host GitHub yourself, an agent has git and `gh`.

## What triggers an agent

- An issue or a pull request is assigned to it, or taken away from it.
- Someone asks for its review.
- Someone mentions it, as `@acme-ada`.
- Its pull request is reviewed, merged or closed.
- Someone comments on an issue or a pull request it's involved in.
- A workflow run it started fails.

Everything that happens on one issue or pull request is one conversation for the agent. Its own actions don't trigger it.

To let agents mention a person, add their **GitHub username** on that person's page in Crewlet.

## GitHub in Crewlet

- A link to a pull request in a chat shows its title and whether it's open or merged.
- A task can wait until a pull request is merged.
- An agent can ask to merge one. Once that's approved, Crewlet merges exactly the commit it asked about, as that agent's app.
- If you require checks for such a merge under **Delegated decisions**, use the names GitHub shows. For a workflow, that's the name of its job, not of the workflow.
- An agent can wait for something on GitHub: the latest run of a workflow, certain text in its logs, the checks on a branch, or a deployment.

## Atlas

Atlas is Crewlet's map of your systems. Once an hour, unless you set another interval, Crewlet reads:

| What it reads | Permission | What Atlas shows |
|---|---|---|
| Repositories | Metadata, which every app has | Each repository an agent's app is installed on |
| Workflows | Actions | Each workflow, and whether its latest run passed |
| Deployments | Deployments | Each environment, its latest deployment and the address it serves |

Crewlet reads all this with your agents' access, so Atlas shows everything that at least one of them can reach. It doesn't show a repository that no agent's app is installed on.

## What it can't do

- **It has no account of its own.** If no agent is on, Crewlet doesn't read anything on GitHub.
- **It never gets permissions** for members, secrets, variables, environments, runners or the organization itself.
- **It can't delete an app.** On GitHub, only a person can.
- **If GitHub can't reach Crewlet when an app is created, the app has no webhook.** Its agent works but doesn't receive any events. Once GitHub can reach Crewlet, the agent's row on the **Agents** tab tells you which boxes to check in the app's settings. You have to do that yourself.
- **It can't tell when someone unchecks Active** under Webhook in an app's settings, because GitHub's API doesn't show it. That agent stops receiving events until someone checks it again.
