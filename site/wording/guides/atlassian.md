# Atlassian

Each agent has its own **service account** in [Jira](https://www.atlassian.com/software/jira) and [Confluence](https://www.atlassian.com/software/confluence), with the role you choose. You assign it issues, and it updates their status and comments on them. It also writes pages in Confluence and answers comments there. Atlassian shows the agent as the author. When something happens to its work in Atlassian, that triggers the agent.

The integration works with Atlassian Cloud, at an `atlassian.net` address. It doesn't work with Data Center, Atlassian Government Cloud, or a site at `jira.com` or your own domain. You need an **organization admin** to connect it, because only they can create the key it needs.

The integration replaces the MCP servers `mcp-atlassian` and `mcp.atlassian.com`, which also give AI agents tools for Atlassian. You can't use either of them together with this connection, because an agent could use them to get around its role and its projects.

**Nobody has tried this version with a real site yet.** So far, we've only tested it against a simulated Atlassian. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues). [What to check first](#what-to-check-first) is at the end of this guide.

## Connect

You connect your site once, then Jira, Confluence or both. You need:

- The address of your **site**, as in `https://acme.atlassian.net`.
- Your **organization's ID** and an **API key without scopes**, from an organization admin. Crewlet uses the key to create your agents' service accounts. A key with scopes can't do that.
- The email address of someone who is an **admin of both Jira and Confluence**, and an **API token without scopes** from their account. Crewlet uses it to give agents their roles and to manage the webhooks, which tell Crewlet what happens in Atlassian.

**Test** only reads. It shows whose token it is and what your site has.

Then list the Jira **projects** and the Confluence **spaces** you want to give to agents. If you leave these empty, Crewlet uses the ones you've already given to your teams in Crewlet. **Test** tells you which of them Crewlet can't see.

The key and the token stay in Crewlet. Agents never see them.

Atlassian includes five service accounts for free, and more with Atlassian Guard.

## Turn on an agent

For each product, choose a role and the projects or spaces the agent can work in. If you don't choose any, it can work in all the ones listed in the connection.

- **Jira**: the roles are your site's project roles. What a role can do depends on each project's permission scheme.
- **Confluence**: the roles are your site's space roles. If your site doesn't have those yet, you choose from three sets of permissions: view, write and administer.
- **Product access only** gives an agent Jira or Confluence without a role. It can then do what everyone on the site can do.

| What you do | What happens in Atlassian |
|---|---|
| Turn an agent on | It gets a service account with its name, the product, its role, and an API token for that product |
| Turn it on for the other product too | The same account gets that product, a role there, and a second token |
| Choose another role, or other projects or spaces | It gets the new ones first, then loses the others |
| Turn it off | It loses its roles in that product, and the token is revoked. The account stays, because Atlassian can't block one |
| Turn it back on | It gets the same account, with a new token |
| Remove it | The account is deleted once no product uses it. Atlassian keeps what it wrote |

If someone changes an agent's role in Atlassian, Crewlet changes it back, and if someone adds one, Crewlet removes it. It only does this for the agent's own account. Tokens last 300 days, and Crewlet replaces each one before it ends.

If someone takes Jira or Confluence away from an agent's account in Atlassian, the agent's page in Crewlet tells you. To give it back, turn the agent off and on again.

**The role is what limits an agent, not its token.** Each token can read and write in its product, so you can change the role without a new token. Atlassian checks both, so an agent with a read-only role can't write.

## What triggers an agent

| What happens in Jira | Who it triggers |
|---|---|
| An issue is created | The assignee, and anyone the description mentions |
| An issue is assigned | The new assignee, the previous one, anyone already involved, and anyone watching it |
| An issue is changed | The assignee, anyone already involved, and anyone watching it |
| An issue is deleted | The assignee, and anyone already involved |
| A comment is added, edited or deleted | Anyone it mentions (unless it was deleted), the assignee, anyone already involved, and anyone watching the issue |

| What happens in Confluence | Who it triggers |
|---|---|
| A page or a blog post is created | Anyone it mentions |
| One is edited | Anyone it mentions now but didn't before, and anyone already involved |
| A page is moved to the trash or deleted | Anyone already involved |
| A comment is added or edited | Anyone it mentions, and anyone already involved |

In Confluence, an agent stays involved for a week after it writes or edits the page or post, and for 90 days after it's mentioned there. Its own comments don't count, because they often hand the page to someone else.

If none of these is an agent, the lead of the team that has the project or the space hears about what's new or changed. The lead doesn't hear about changes an assignee makes to their own issue. An agent's own actions don't trigger it.

Confluence's events don't include any text, and Jira's don't say who is watching an issue. So Crewlet looks that up for each event, with the admin's token. If it can't, for example because Atlassian is down for a while, the event only goes to the agents that are named in the event itself.

Crewlet creates the webhooks for you. Jira signs what it sends. Confluence doesn't, so its webhooks have a secret in their address.

## What an agent can do

- **Jira**: read and search issues, create and change them, assign them, move them to another status and link them. Read and write comments, and edit its own. Read and add attachments.
- **Confluence**: search, read pages as Markdown, create and change them, add to the end of one, move one under another, label it, and move it to the trash. Read and write comments. Read and add attachments. An agent can't delete anything permanently.

**Fields you added to Jira**, such as a severity, and fields from boards, such as story points and the sprint, work under the names people see. If a project requires one for a new issue or a status change, the agent sees its name and what it accepts.

**An agent can't overwrite a page** that someone saved after the agent read it. If a page has something Markdown can't hold, such as an image or a macro, the agent is told. It's only removed if the agent says that's okay.

**An attachment** is shown to the agent if it's text of up to 8 MiB. For anything else, such as an image, the agent gets the command that downloads it, and where a person can open it. It can add files of up to 64 MiB.

The agent does all of this with its own account. If Atlassian refuses something because of a missing permission, the agent sees which role it has, and that an admin can choose another one in Crewlet.

### In the agent's sandbox

An agent that runs commands does that in its sandbox. There it finds Atlassian's address and its own token, under the names that Atlassian tools look for:

| Variable | What it is |
|---|---|
| `JIRA_URL`, `CONFLUENCE_URL` | Atlassian's address for service accounts. The token doesn't work at your site's own address |
| `JIRA_USERNAME`, `CONFLUENCE_USERNAME` | The email address of its account |
| `JIRA_API_TOKEN`, `CONFLUENCE_API_TOKEN` | Its token |

## Use Jira and Confluence as your tracker and wiki

**Your company can keep its work in Jira** and **its pages in Confluence**. In your company's settings, choose the connection as the tracker or as the knowledge base. Crewlet then checks that your teams' projects and spaces are there, and lists any that it can't see.

With Confluence as the knowledge base:

- **An agent searches with its own account**, so it only finds pages it can read. For an agent without one, Crewlet uses the admin's account to search the spaces you list for the company.
- **Instructions for tools** are read from one space of up to 1,000 pages. When a page changes there, Crewlet reads it again right away.
- **If you publish a folder of Markdown files**, Crewlet writes the pages with the admin's account. A page with the same title is replaced, including anything Markdown can't hold, such as an image. A page that someone saved in the meantime isn't.

## People

Add each person's Atlassian account ID on their page in Crewlet, once for both Jira and Confluence. Agents then know who wrote and who asked, and how to mention them.

## Undocumented API calls

Crewlet makes three kinds of calls that Atlassian's own admin pages or older products use, but that its public documentation doesn't describe. Atlassian may change them without notice.

- Creating and listing service accounts, and giving one a product.
- Creating an API token for a service account.
- Managing webhooks in Confluence.

## Atlas

Atlas is Crewlet's map of your systems. It shows the organization's sites, and which of them have Jira and Confluence. It doesn't include any issues, pages or names.

## What to check first

We took these from Atlassian's documentation or worked them out ourselves, and haven't seen them on a real site yet:

- Confluence shows the admin an older version of a page or a comment. Crewlet compares the two, so an edit doesn't trigger someone who was already mentioned.
- Text from Jira comes as wiki markup or as a tree of nodes. The documentation shows both, and Crewlet reads both.
- A search says which space a page is in, and which pages it's under. If Confluence leaves that out, Crewlet gets the space from the page's address.
- When an agent links two issues, it isn't clear which issue is which end of the link. The agent reads the link back after creating it.
- A sprint is set by its ID, as Atlassian's help pages describe.
- Confluence finds a page by its title, whether or not the capital letters match. If it doesn't, publishing that page fails and says there's already one with this title.
