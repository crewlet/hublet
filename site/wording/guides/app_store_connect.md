# App Store Connect

Each agent has its own **team key** for [App Store Connect](https://appstoreconnect.apple.com) and works on the apps you give it: listings, reviews and replies to them, TestFlight, custom product pages, in-app events, purchases and subscriptions, prices, and the team's devices, certificates and profiles. Apple records what an agent submits under its key, and you can revoke just that key.

A team key can reach every app in the team. So Crewlet limits each call to the agent's own apps, and **an admin approves what customers will see** before it's sent.

**Nobody has tried this version with a real team yet.** So far, we've only tested it against Apple's documentation. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

## Connect

1. The Account Holder requests access to the API once, under [Users and Access > Integrations](https://appstoreconnect.apple.com/access/integrations/api).
2. Enter the **issuer ID**. It's above the team keys on that page.
3. If an agent will read sales, enter the **vendor number** too. It's on **Payments and Financial Reports**.

There's no key for the whole company. You create one for each agent when you turn it on. The first one shows whether the issuer ID is right.

## Turn on an agent

Apple only lets the Account Holder or an Admin create a key, on its website:

1. Under **Team Keys**, click **Generate API Key**. Name it `crewlet-` plus the agent's handle (its short name in Crewlet), for example `crewlet-ada`. Give it the role below. Never choose Admin.
2. Click **Download API Key** in its row. Apple only lets you download it once.
3. In Crewlet, choose the file for the agent or paste everything in it, enter the key ID, and click **Test**.

Until the first agent is on, the list of your apps is empty. Enter the first app by its Apple ID, which is the number in the address of its App Store Connect page.

| Level | The key's role | What the agent can do |
|---|---|---|
| Read | Marketing, or **Sales** to read sales | Read everything in its apps |
| Operate | App Manager, or **Customer Support** to answer reviews | Also change what only your team sees, and ask an admin to change what customers or external testers see |
| Administer | App Manager | Also ask an admin for changes to the team's account and for permanent deletes |

**Test** only reads. Apple has no call that shows a key's role, so Crewlet makes six test reads. Apple publishes which roles each one needs, and that shows which role the key has. Crewlet refuses a key from an Admin, from another team, or with a role that doesn't fit the level, and tells you what to do.

An agent only works on **team-wide resources** (users, beta testers, devices, certificates, reports for the whole team) if you turn that on for it.

Later on:

- **You want another role or a new key.** Apple can't change a key's role. Create a new key, enter it in Crewlet, and **revoke the old one** at Apple.
- **You turn the agent off.** Crewlet deletes its copy of the key right away. The key keeps working at Apple until you revoke it there.

Crewlet can't check whether an old key was revoked at Apple. Look under **Team Keys**.

Crewlet signs in with a key for a few minutes at a time, so your server's clock has to be right. If Apple refuses a key and your clock differs from Apple's, the agent's row on the **Agents** tab tells you.

## What an agent can do

| Tool | What it does |
|---|---|
| `operations` | Finds an operation in Apple's API: what it does, who approves it and which role it needs |
| `read` | Reads anything in the agent's apps. A sales report only shows the rows for its apps |
| `change` | Changes something in its apps. A draft's text or an internal test changes right away. Anything others can see needs an admin's approval first |
| `administer` | Asks an admin for changes to the team's account and for permanent deletes |
| `reviews` | Reads an app's reviews, but never the reviewer's name |
| `reply_to_reviews` | Asks an admin to post 1 to 10 replies, each shown next to its review |
| `sales` | Reads a day's units and proceeds, separately for each currency |

**Whether a change needs approval depends on what it changes.** The text of a version in Prepare for Submission is a draft. The same text in the live version is what customers see. If Apple doesn't say which it is, Crewlet asks an admin.

The admin sees every value as it is now and as it will be. For a few things, such as age ratings and subscription prices, Apple doesn't show the current value separately, and the request says so.

If a call mentions anything from another app, wherever that is in the call, Crewlet refuses it before it's sent.

Some things can only be done by the Account Holder or an Admin. Agents can't do those, because no agent has a key like that.

## Limits

- **Apple limits how many calls a key can make in an hour.** An agent stops reading when a tenth is left, which is kept for changes. If Crewlet runs on several servers, each one only counts its own calls, so agents may read a little more than that.
- A reply can have up to 5,970 characters, and Apple publishes it within a day.
- A sales report is ready at about 8 a.m. Pacific time the day after.
