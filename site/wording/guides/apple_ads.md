# Apple Ads

Agents work on your [Apple Ads](https://ads.apple.com) campaigns, for apps on the App Store and brands on Apple Maps: campaigns, ad groups, keywords and negative keywords, ads and creatives, budget orders, reports, recommendations and the change history.

Apple doesn't have accounts for agents. So **all agents share your company's one API user**, and Crewlet limits each one to its own ad accounts and its level. **An admin approves anything that can cost more or that customers see**, and nothing goes over the limits you set for each ad account.

> Nobody has tried this version with a real account yet. So far, we've only tested it against Apple's API documentation.

## Connect

1. In Apple Ads, an account administrator opens **Account Settings > User Management** and invites an **API user**, with a role on each ad account that agents will work on (see below).
2. Crewlet creates a key for your company and shows its **public key** in the form. Sign in to Apple Ads as the API user, open **Account Settings > API** and paste the whole key.
3. Apple then shows a **client ID**, a **team ID** and a **key ID**. Enter all three.
4. Enter the **organization ID** too if you want Crewlet to check that the user belongs to that organization.
5. Under **Spending**, set two limits for each ad account: how much one change can add to the daily total, and how high that total can get. Until you've set both, agents can't do anything there that costs more.

The private key never leaves Crewlet, and you don't have to create or copy one.

| Role at Apple | What agents can do with it |
|---|---|
| API Account Manager, Admin | Everything |
| Limited Access: API Read & Write | Everything except budget orders and ad account changes, for the campaigns that Apple lets the user see |
| API Account Read Only, Limited Access: API Read Only | Read |

If the role doesn't allow something, Crewlet refuses it and names the roles that do.

## Turn on an agent

You don't need to set up anything at Apple. Choose the agent's **ad accounts** and its level:

| Level | What the agent can do |
|---|---|
| Read | Read everything in its ad accounts, and their reports |
| Operate | Also make changes right away if they can't cost more and customers don't see them, and ask an admin for the rest |
| Administer | Also ask an admin for ad account changes, budget orders and permanent deletes |

Apple Ads records every change under the API user. Crewlet's own history shows which agent made it.

## What an agent can do

| Tool | What it does |
|---|---|
| `operations` | Finds an operation in Apple's API: which tool runs it, who approves it and which role it needs |
| `read` | Reads anything in one of the agent's ad accounts |
| `report` | Shows what campaigns, ad groups, keywords, search terms or ads cost and brought in |
| `pause` | Pauses up to 50 things right away, without asking anyone |
| `set_budget` | Sets a campaign's daily budget. A lower one applies right away |
| `set_bids` | Sets up to 50 bids. They apply right away if all of them are lower |
| `upload_image` | Adds an image to a brand on Apple Maps |
| `change` | Makes any other change |
| `administer` | Asks an admin for ad account changes, budget orders and deletes |

**Whether a change needs approval depends on what it changes.** A pause, a lower budget, bid or target CPA, a new name and a negative keyword apply right away. So does a change to a creative or a location group that isn't used anywhere. A creative in an ad is something customers see, so an admin is asked first. An admin is also asked about anything that starts or raises something, and about every field we aren't sure is safe. If one call changes several things, it only runs right away if each of them would.

The admin sees every value as it is now and as it will be, and the daily total before and after.

**The daily total** is the sum of the daily budgets of all campaigns that are enabled and haven't ended, including ones that aren't showing ads right now. A higher bid doesn't add to it, because the daily budget still applies, but an admin is asked anyway. On some days Apple spends more than a daily budget. In a month, it never spends more than 30.4 times that budget.

**Each call stays in one ad account.** Crewlet first checks everything the call mentions, and refuses the call if any of it is in another ad account. It also removes everything from Apple's answer that isn't about the agent's ad accounts. For an image, a product page and the name of a place, Apple doesn't say which ad account they're in. For those, only Apple's own check applies.

## Limits

- **One API user per connection.** For a second organization, create a second connection.
- **Your limits don't cover budget orders.** An order covers several weeks and isn't part of the daily total, so an admin checks each one.
- **Apple limits how many calls you can make in a period.** Agents stop reading when a tenth is left, which is kept for changes. If Crewlet runs on several servers, each one only counts its own calls, so agents may read a little more than that.
- The figures for the last three days can still go up, because Apple hears about some installs late. Apple leaves out search terms for which only a few people saw your ad.
- Your server's clock has to be right, because Crewlet signs in for ten minutes at a time.
- This integration doesn't use the Campaign Management API v5, which Apple turns off on 26 Jan 2027.
