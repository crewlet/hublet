# Meta Ads

Agents work on your Facebook and Instagram ads through [Meta's Marketing API](https://developers.facebook.com/docs/marketing-apis/): campaigns, ad sets, ads and creatives, audiences, insights, and the Pages, datasets, catalogs and lead forms your ads use.

**Agents share your company's one system user, or each one has its own.** Crewlet limits each agent to its own ad accounts and its level. **An admin approves anything that can cost more or that customers see**, and nothing goes over the limits you set for each ad account. Agents never see a token.

> Nobody has tried this version with a real account yet. So far, we've only tested it against Meta's API documentation, v27.0.

## Connect

1. In [Meta for Developers](https://developers.facebook.com/apps/), create a **Business** app in your business portfolio, or open the one you have, and add the **Marketing API**. Under **App settings > Advanced**, turn on **Require App Secret**. Then a leaked token can't be used on its own. Crewlet checks this and tells you if it's off.
2. In [Business Settings](https://business.facebook.com/settings/system-users), under **System users**, add an **Employee** system user, never an Admin one. Assign it the ad accounts that agents will work on, with **Manage campaigns**, or with **View performance** if they only read. Assign it the Pages, datasets, catalogs and apps your ads use.
3. Generate its tokens for your app, and let each one **never expire**:

   | Token | Permissions |
   |---|---|
   | Read | `ads_read`, and only other permissions that read: `pages_show_list`, `pages_read_engagement`, `pages_read_user_content`, `instagram_basic`, `leads_retrieval`, `read_insights`, `read_audience_network_insights` |
   | Operate, if agents change something | `ads_management`, `pages_read_engagement` and `pages_show_list`, plus what your agents' work needs, such as `pages_manage_ads` and `catalog_management`. Never `business_management` |
   | Admin, for changes to the business | `business_management` too |

4. Enter the app's ID, its secret and the tokens.
5. Under **Spending**, set two limits for each ad account: how much one change can add to the daily total, and how high that total can get. Until you've set both, agents can't do anything there that costs more.

For each call, Crewlet uses the token with the fewest permissions that still covers it. It never uses the admin token to read. It refuses a token that can do more than it's meant for, or that belongs to another app or another user.

**Crewlet can't renew a token you paste.** It tells you when one ends, and you paste a new one.

## Turn on an agent

Choose the agent's **ad accounts** and its level:

| Level | What the agent can do |
|---|---|
| Read | Read everything in its ad accounts, and their insights |
| Operate | Also make changes right away if they can't cost more and customers don't see them, and ask an admin for the rest |
| Administer | Also ask an admin for ad account changes, production events, and archives and deletes, which can't be undone |

The business portfolio, Pages, datasets, catalogs, apps and billing don't belong to an ad account. An agent can only work on them directly if you turn on **Business-wide resources**. It can then reach everything the system user is assigned.

Under **Account**, you choose who Meta sees:

| Account | What it means |
|---|---|
| The company's | There's nothing to set up. Meta records every change under the one system user, and Crewlet's own history shows which agent made it |
| Its own | Crewlet creates an Employee system user for the agent, called `crewlet-` plus its handle (its short name in Crewlet), for example `crewlet-ada`. Meta records each of its changes under that user |

### Separate system users

Crewlet creates them with the token of an **Admin** system user, and doesn't use that token for anything else:

1. In Business Settings, under **System users**, add an **Admin** system user, or open the one you have, and generate a token for your app with `business_management` and `ads_management`.
2. Paste it in the connection's settings as **Admin system user token**, with the **Business portfolio ID** from **Business Settings > Business info**.

An agent like this has its ad accounts and nothing else, with the tasks for its level:

| Level | Tasks | What its token has |
|---|---|---|
| Read | View performance | `ads_read`, plus the permissions in your tokens that only read |
| Operate | Manage campaigns, View performance | `ads_management` and `ads_read`, plus everything else in your tokens except `business_management` |
| Administer | Manage ad account and the two above | All of that, plus `business_management` |

- **Its token lasts 60 days**, and Crewlet creates another one before it ends. The old one is revoked first, so the agent's calls are refused for a moment.
- **If your tokens get another permission later**, the agent gets it with its next token. To create that right away, click **New token** on the Agents tab.
- **You assign Pages, datasets and catalogs** to its system user yourself, in Business Settings.
- **If you turn the agent off, or switch it back to the company's system user**, it loses its ad accounts and its token. Meta doesn't delete system users, so this one stays there and is used again when you turn the agent back on.
- **Meta only lets a portfolio have a few system users.** If it won't create any more, the agent's row on the **Agents** tab tells you, and the agent can use the company's system user.

## What an agent can do

| Tool | What it does |
|---|---|
| `operations` | Finds an operation in the API: which tool runs it, who approves it and what it needs at Meta |
| `read` | Reads anything in the agent's ad accounts |
| `accounts`, `list` | Lists the ad accounts, and the campaigns, ad sets and ads in one |
| `insights` | Shows what an ad account, campaigns, ad sets or ads cost and brought in |
| `pause` | Pauses up to 50 things right away, without asking anyone |
| `enable` | Asks an admin to turn on up to 50 things |
| `set_budget`, `set_bid` | Sets a budget, a bid or a bid strategy. A lower one applies right away |
| `change_targeting` | Asks an admin to change an ad set's countries, ages and where it shows |
| `create_ad` | Creates an ad from a creative, or from an image and new text |
| `create_app_campaign` | Creates a campaign for app installs with its ad set and ads, all paused |
| `change` | Makes any other change |
| `administer` | Asks an admin for account changes, production events, archives and deletes |

**Whether a change needs approval depends on what it changes.** A pause, a lower budget or bid, a new name and anything created as paused apply right away. So do a creative on a paused ad, an audience that no active ad uses, and a rule that only pauses. An earlier end date only applies right away if the budget is daily, because a lifetime budget would then be spent in fewer days. An admin is asked about anything that starts or raises something, anything customers see, and every field we aren't sure is safe.

The admin sees every value as it is now and as it will be, every text that customers will read, and the daily total before and after.

**The daily total** is the sum of the daily budgets of all campaigns that are active and haven't ended, or of their active ad sets if the budget is set there. For a lifetime budget, Crewlet divides what's left of it by the days that are left. It counts from today, or from the start date if that's later, to the end date, and only the days of the week when the ad sets show ads. Only whole days count, so 47 hours are one day, and the figure doesn't change while an admin reads it. If a campaign and its ad sets have different dates, the shorter time counts. Turning on an ad, a higher bid and different targeting don't add to it, but an admin is asked anyway. Meta may spend more than a daily budget on some days.

**Each call stays in one ad account.** Crewlet first checks everything the call mentions, and refuses the call if any of it is in another ad account. It can only mention a Page, an app or a dataset that the ad account can use. Crewlet also removes everything from Meta's answer that isn't about the agent's ad accounts.

**Several requests can be one change.** A campaign, its ad set and its ads are approved once and created one after the other. If Meta refuses one, the ones before it stay there, paused, and the agent is told which.

## Limits

- **No budgets set together with something else.** Crewlet refuses these three, because no one could tell what they add to the daily total: an ad with a new ad set in it, a campaign update with budgets for several ad sets, and a budget schedule in an ad set. There's a separate call for each of these.
- **An automated rule** that raises something runs at Meta by itself once an admin has approved it. Your limits don't apply to what it does later.
- **Insights** for ads, with a breakdown or for more than 31 days are created as a report at Meta. If that takes long, the agent gets the report's number and asks again. The figures for the last 28 days can still change.
- **Meta limits how many calls you can make in an hour.** Agents stop reading when a tenth is left, which is kept for changes. If Crewlet runs on several servers, each one uses the last number it got from Meta. A new app has Limited access, with about 300 changes an hour for each ad account and 40 more for each active ad. Meta gives Full access on the app's page after 500 calls in 15 days with fewer than 15% errors.
- **Four budget changes an hour** for each ad set. Meta refuses a fifth, and the agent is told why.
- Amounts are in the ad account's currency. Meta counts eleven of them in whole units: CLP, COP, CRC, HUF, IDR, ISK, JPY, KRW, PYG, TWD and VND.
- Not included: what Meta only grants to individual companies (marketing messages, Managed Partner Ads, reach and frequency buying, child businesses), organic publishing, and batches that can't be limited to one ad account.
- **Meta's own Ads MCP server** (`mcp.facebook.com/ads`) reaches the same ad accounts, but skips your limits. So you can't use it together with this connection.
