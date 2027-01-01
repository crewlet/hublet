# Slack

Each agent has its own **Slack app** in your workspace. It follows the channels you invite it to, answers under its own name, and shows when it's working on a reply. You write to it the way you'd write to anyone else: in a channel, in a thread or in a direct message.

**Nobody has tried this version with a real workspace yet.** So far, we've only tested it against [Slack](https://slack.com)'s documentation. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues). [What to check first](#what-to-check-first) is at the end of this guide.

## Connect

Slack needs to reach Crewlet over HTTPS, both to send events and to bring you back after an approval.

You need an **app configuration token** for your workspace. Anyone who can create apps there can generate one:

1. Open [your apps](https://api.slack.com/apps) in Slack.
2. Under **Your App Configuration Tokens**, click **Generate Token** and choose the workspace.
3. Copy the **refresh token**, which starts with `xoxe-`, and paste it into Crewlet.

Each token works once and is then replaced by a new one, so don't use it anywhere else. Crewlet renews it for you. The token can create, change and delete apps, but it can't read anything in your workspace. Agents never see it.

## Turn on an agent

1. Crewlet creates the agent's app. Slack allows about one a minute, so a whole company takes a while.
2. Click **Approve in Slack** in the agent's row on the **Agents** tab, then **Allow** on Slack's page. Slack only lets a person do this. In some workspaces, an admin has to approve apps first.
3. Invite the agent to its channels with `/invite @ada`. It can't see anything in a channel it isn't in.

You don't need to copy anything. To let agents mention a person, add their **Slack member ID** on that person's page in Crewlet.

| What you do | What happens in Slack |
|---|---|
| Turn the agent off | Its token is revoked, and Slack removes it from its channels. The app stays |
| Turn it back on | You approve the app again and invite it again |
| Remove its access | The app is deleted. Everything it wrote stays |
| Change the app's permissions, events or addresses | Crewlet changes them back at the next sync, its regular check of Slack. The app's name, description, color and icon are yours to change |

A new version of this integration may need one more permission. The agent's row then asks you to approve the app again. Until you do, the agent keeps working with the permissions it has.

## What triggers an agent

- Someone sends it a direct message, or writes in a group message it's in.
- Someone mentions it, in any channel.
- Someone posts a new message in a channel it's in. The agent is told to answer only if it's asked or has something useful to add.
- Someone replies in a thread where it was mentioned or wrote something in the last 90 days.
- Someone notifies everyone in a channel it's in, with `@channel`, `@here` or `@everyone`.

Edits, deletions, reactions and Slack's own channel messages, such as who joined, don't trigger an agent. Neither do the agent's own messages. In a thread, the agent also sees what was said before.

## What an agent can do

| Tool | What it does |
|---|---|
| `send_message` | Write in a channel, in a thread or in a direct message, in Markdown |
| `add_reaction`, `remove_reaction` | Add an emoji to a message, or remove its own |
| `read_channel`, `read_thread` | Read what was said, up to 200 messages at a time |
| `read_file` | Read a shared text file, such as a log or a table, up to 4 MB |
| `find_channels` | Find channels by name or topic, or list the ones it's in |
| `find_people` | Find people, agents and user groups, and how to mention each one |

## Slack links in Crewlet

Once you've approved an agent's app, Crewlet recognizes links to messages in your workspace and shows them with Slack's logo. Until then, you only see the address.

## Atlas

Atlas is Crewlet's map of your systems. It shows the workspace's ID, name and address, which Crewlet reads through one of your agents' apps. It doesn't list anyone in the workspace.

## What it can't do

- **It can't take over an existing app**, such as one you made by hand. Delete that one in Slack.
- **It can't give an agent a new token on request.** Turn the agent off and on again instead.
- **It can't change user groups.** Agents can only find and mention them.
- **It can't search messages.** Slack doesn't offer search for an app's own token.
- **It can't read images or PDFs.**
- **When someone shares several files, the agent is only told about the first one.** Its tools show all of them.
- **It can't tell when Slack stops sending an app's events.** Slack does that when they've failed for an hour, and doesn't tell anyone. If Crewlet was offline for an hour or more, it lists the agents that haven't received anything since, and what to check.
- **An app can be left behind in Slack.** If the connection drops just as Slack creates an app, Crewlet never gets its ID and creates another one. Delete the one without an agent under [your apps](https://api.slack.com/apps).
- **An extra permission can stay on a token.** If someone adds a permission to an app in Slack and approves it there, Crewlet removes it from the app. It stays on the token until you turn the agent off and on.

## What to check first

Slack's documentation leaves these questions open:

- Does Slack check the address for events by itself when it creates an app? If an agent doesn't receive anything, open its app, go to **Event Subscriptions** and click **Retry** next to the address.
- Does a mention that an agent writes, such as `<@U024BE7LH>`, reach the person?
- Edits shouldn't trigger an agent. But does an edit that mentions an agent for the first time trigger it anyway?
- Does approving an app again add a new permission to its token?

Slack also plans to replace the call that shows an agent is working (`assistant.threads.setStatus`) with another one (`agents.sessions.setStatus`).
