# Expo

Each agent has its own **robot user** at [Expo](https://expo.dev), with the role you choose and its own access token. An agent uses the EAS CLI in its sandbox, where it runs commands. It can read builds, submissions and updates. If its role allows, it can also start builds and publish updates. Expo shows which robot did what.

Expo only creates robots on its website, so you create each one there and paste its token. Crewlet checks who the token belongs to before using it, and again at every sync, its regular check of Expo. This doesn't change anything at Expo.

**Nobody has tried this version with a real account yet.** So far, we've only tested it against a simulated Expo. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

You need the **account name**, as in `expo.dev/accounts/<name>`. It's the account or organization that owns your projects.

## Turn on an agent

1. On the account's **Settings > Access tokens** page, click **Add robot**. Name it `crewlet-` plus the agent's handle (its short name in Crewlet), for example `crewlet-ada`. Give it the role you chose for the agent.
2. Click **Create token** in the robot's row. Expo shows the token once.
3. In Crewlet, paste it for the agent and click **Test**.

| Level | Role at Expo | What Expo says it allows |
|---|---|---|
| Viewer | Viewer | View all projects |
| Runner | Runner | View all projects and perform low-risk actions on them |
| Developer | Developer | Create builds, publish updates to unprotected channels and manage credentials |
| Release Manager | Release Manager | Everything a Developer can do, plus publish to protected channels |

Crewlet refuses a token if:

- it belongs to a person
- its robot has no role on this account, or belongs to another agent
- its role is Admin, Owner or one you created yourself

**Before you give an agent the Developer role,** protect the channels it shouldn't publish to and the signing credentials it shouldn't use. Both are under Expo's [protected resources](https://docs.expo.dev/eas/protected-resources/).

**Builds and updates that an agent starts count toward your account's plan.** Runner and every role above it can start them.

Later on:

- **You want another role.** Crewlet can't change a robot's role. Choose it for the agent, then give the robot the same one with **Edit robot** at Expo.
- **You want a new token.** Create one in the same robot's row and paste it. Then delete the old one there, because it keeps working until you do.
- **You turn the agent off.** Crewlet deletes its copy of the agent's token right away. The robot stays at Expo until you delete it there.

## What an agent can do

The sandbox has the token as `EXPO_TOKEN`, so the EAS CLI works without a login:

```sh
npx eas-cli@27.2.0 build:list
npx eas-cli@27.2.0 build:view <build-id>
npx eas-cli@27.2.0 submit --platform ios --latest
```

A command works on the project in the working directory. Someone has to link that project once with `eas init`, which writes `extra.eas.projectId` into its app config.

| The CLI says | Do this |
|---|---|
| `EAS project not configured` | Run `eas init` in the project and commit what it writes |
| A permission error on a build, an update or a submission | Choose a higher level for the agent, and give its robot the same role at Expo |
| A permission error on a protected channel | Publish it yourself, or make one agent Release Manager |

## Your projects in Atlas

This part is optional. Atlas is Crewlet's map of your systems. To show your projects there, create one more robot with the role **Viewer** and paste its token under **Atlas robot token**. Atlas then shows each project with its repository, and whether its latest Android and iOS builds passed. Agents can also be told when a build is done, with the check **The latest build of a project on one platform**.

Crewlet reads a project's name and repository, and a build's platform, status, versions and time. It never asks for a credential, an environment variable, a log or an artifact.

Crewlet refuses a person's token and any role other than Viewer. The same robot can't be used for Atlas and for an agent.

## Links to Expo

Crewlet's assistant, **Ask Crewlet**, can take you straight to your account at Expo: its projects, its access tokens, and each project's builds and channels.

Links to a single project need the Atlas robot, because that's where the projects come from. If a project's name in the address has an `_` or a `.`, or more than 40 characters, you won't get a link to it.

## What it can't do

- **No events.** A finished build doesn't trigger an agent. An agent can wait for one with the check above.
- **Expo's MCP server** isn't included, because it signs in as a person and not as a robot. If you want it for the whole company, add it under **Tools > MCP servers**.
