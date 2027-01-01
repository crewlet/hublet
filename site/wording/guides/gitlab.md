# GitLab

Each agent has its own **service account** in [GitLab](https://about.gitlab.com), with the role you choose. You assign it issues, and it reviews merge requests and opens its own. GitLab shows the agent as the author. When something happens to its work in GitLab, that triggers the agent.

The integration works with GitLab.com, and with GitLab 19.1 or later if you host it yourself.

**Nobody has tried this version with a real group yet.** So far, we've only tested it against GitLab's documentation. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

You need:

- The path of your **top-level group**, as in `gitlab.com/acme`. Your agents' accounts belong to it.
- A **personal access token** with the `api` scope, from an owner of that group. If GitLab offers more than one kind, choose **Legacy token**. On GitLab.com, the owner has to verify their identity before GitLab lets them create service accounts.

**Test** only reads. It shows whose token it is, what that person isn't allowed to do, and which of the projects you listed Crewlet can't see.

The token stays in Crewlet. Agents never see it. It ends on the day you chose in GitLab, and the integration's page reminds you before then.

### Self-hosted GitLab

Enter its address. With an **administrator's** token, Crewlet can also block the account of an agent you turn off, and the accounts can belong to the whole instance instead of the group.

## Turn on an agent

Choose a role and the projects the agent can work in. If you don't choose any projects, it gets the whole group. The roles are GitLab's own and any that your group or instance created. **Developer** can push branches and open merge requests. Maintainer and Owner manage the project.

| What you do | What happens in GitLab |
|---|---|
| Turn an agent on | It gets a service account called `crewlet-<agent>`, membership in the group or its projects, and an access token |
| Choose another role | Its membership changes. If the role needs different permissions, a new token replaces the old one |
| Choose other projects | It joins the new ones first, then leaves the others |
| Turn it off | With an administrator's token, the account is blocked. Otherwise it leaves the group and its projects. Its tokens are revoked |
| Turn it back on | It gets the same account, with a new token |
| Remove it | The account is deleted. GitLab keeps what it wrote under the name Ghost User |

With a role below Developer, an agent can only read. It can't comment. If someone changes an agent's membership in GitLab, Crewlet changes it back. Crewlet replaces each token before it ends.

If someone else already has an account with an agent's name, Crewlet never takes it over. Choose another **Username prefix** in the settings instead.

## What triggers an agent

| What happens | Who it triggers |
|---|---|
| An issue is opened or changed | New assignees, and anyone its description newly mentions |
| A merge request is opened or changed | New reviewers and assignees, and anyone its description newly mentions |
| A comment is added or edited | Anyone it mentions, the assignees, the author, and anyone already involved |
| An issue is closed or reopened. A merge request is approved, merged, closed or reopened | The assignees, the author, and anyone already involved |
| A pipeline fails | The agent that started it |

An agent's own actions don't trigger it, except when its own pipeline fails. If an agent is working on several things at once, the failure goes to the piece of work in which it made the commit. A merged results pipeline runs on a commit that GitLab creates, so its failure goes to the agent that pushed, but not to a specific piece of work. Confidential issues aren't sent.

Crewlet creates the webhook for you. It tells Crewlet what happens in GitLab, and has its own key that GitLab signs with. The webhook goes on the group if your plan has group webhooks (Premium). Otherwise it goes on each project, up to 100 of them, and a new project gets one at the next sync, Crewlet's regular check of GitLab.

If GitLab stops sending because deliveries failed, Crewlet turns the webhook back on and tells you, because GitLab doesn't keep what happened in that time. If Crewlet was down, GitLab sends what it couldn't deliver once Crewlet is back, up to a week later.

## What an agent can do

An agent reads and writes issues, merge requests, comments and approvals, and reads pipelines and their logs, all with its own account. In its sandbox, where it runs commands, git is already signed in to your GitLab with the agent's token. It clones and pushes over HTTPS under its own name, wherever its role allows. `GITLAB_TOKEN` and `GITLAB_HOST` are set too, for GitLab's own `glab`.

## People

Add each person's GitLab username on their page in Crewlet. Agents then know who wrote and who asked, and how to mention them.

## Code

Crewlet reads GitLab to follow your company's rules about its code: tasks that wait for a merge request, who can merge what, and which checks have to pass first. It uses an agent's account for this, so it sees what that agent sees.

- **An approval counts for the commit it was given on.** GitLab keeps an approval when someone pushes again, unless the project is set to remove it. Crewlet ignores one that's older than the newest commit.
- **Checks.** The whole pipeline is the check `pipeline`, and each of its jobs is a check with the job's name. Crewlet ignores a status that an agent sets, even if it says that a failed job passed.
- **Crewlet merges as the agent**, at the commit that was approved. The agent needs a role that can merge into the branch. GitLab's own rules still apply, such as approvals and checks by other services.
- **A project outside your group** counts as your company's code if it's listed in the connection's settings.

## Atlas

Atlas is Crewlet's map of your systems. It shows the group, its projects, the latest pipeline result on each project's default branch, and the 20 environments closest to production with the address each one serves.

From each default branch, Crewlet also reads the files that say what a project deploys and depends on, such as `compose.yaml` and `package.json`, and keeps what they declare. It never keeps the files themselves, variables, descriptions or anyone's name.

## What it can't do

- **No tool merges.** An agent gets a merge request ready, and Crewlet merges it once your company's rule allows it.
- **No tool reads files.** An agent reads code in its own checkout.
