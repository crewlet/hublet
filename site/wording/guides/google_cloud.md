# Google Cloud

Each agent has its own **service account**, at the level and on the projects you choose, and signs in to it for an hour at a time. Cloud Audit Logs show which agent made each call. An agent uses `gcloud`, which you install in its sandbox (where it runs commands), and Google's own MCP servers, which give it more tools. With these it can read your infrastructure and, if its level allows, change it.

**No account key is created or downloaded.** The accounts are in a Google Cloud project that's only for Crewlet. That project trusts this connection because of a key that never leaves Crewlet (Workload Identity Federation).

**Nobody has tried this version with a real account yet.** So far, we've only tested it against Google's documentation. If something works differently for you, please [let us know](https://github.com/crewlet/integrations/issues).

Your agents can also work in Google's [other products](#other-google-products): AdMob, AdSense, Google Ads, Google Analytics, Google Play and Search Console. They all build on the same setup.

## Connect

You need to be able to create a project, and to be an Owner of the projects your agents will work in.

1. Enter an **Identity project ID** for a new project, such as `crewlet-acme-4821`. The script creates the project. Keep it only for Crewlet, because anyone who manages its accounts could act as any of them.
2. Under **Projects to set up**, list the projects agents can work in. Under **Extra roles agents can ask for**, list any single roles you may want to give on top of a level.
3. To [see what the projects run in Atlas](#your-projects-in-atlas), turn on **Show more in Atlas** first.
4. Copy the script with its **Copy** button, paste it into [Cloud Shell](https://shell.cloud.google.com/) and press Enter. It takes a minute or two.
5. Paste its last line into **Provider** and click **Test**.

If it says **Crewlet setup stopped**, the rest of that line tells you why and what to do. The script stops before it changes anything if the identity project already runs something or has service accounts that Crewlet didn't create.

**Run the script again** whenever it changes: when you add a project or a role, when you change the Atlas setting, or after an update of this integration that says so. It brings everything it created up to date and doesn't touch what's yours.

### What the script creates

| | Where | What it's for |
|---|---|---|
| `crewlet-provisioner` | the identity project | The one account Crewlet acts as. It creates the agents' accounts and gives them roles. It can also turn on an API there, for Google's other products |
| The pool `crewlet` with the provider `crewlet-engine` | the identity project | Trusts what this connection signs |
| Four conditions on the **Project IAM Admin** role of `crewlet-provisioner` | each project | What Crewlet can give and take away there: the roles of the three levels, and those under **Extra roles agents can ask for** |
| The role `crewletOperator` | each project | Restart and scale, and nothing else |
| `crewlet-atlas` and the role `crewletAtlasReader` | the identity project and each project | Lists what a project runs, if you turned that on |

**The conditions limit what Crewlet can do.** If it tried to give any other role on your projects, Google would refuse. To change its own lines in a project's allow policy, Crewlet has to read the whole policy, so it sees who else has access.

**Test** signs in and checks all of this without changing anything. If Google doesn't let Crewlet in, it tells you why and what to do: the provider isn't there or is off, it belongs to another project or has another key, the account or the project is gone, or an API is off. If a project isn't set up exactly right, you can't choose it for an agent, and the test tells you what's missing.

### Someone else's project

If a project's Owner has no access to the identity project, they can set up their own project with the script below. Put your identity project in `PROV`, their project after `for P in`, and the roles agents can ask for there in `GRANTS`, which can be empty:

```sh
(
set -uo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
DIR="$(mktemp -d)"
trap 'rm -rf "$DIR"' EXIT
stop() { echo "Crewlet setup stopped: $*" >&2; exit 1; }
fail() { stop "could not $*"; }
# Google can take a minute or two to know a new service account, so a grant that names one is
# tried for up to three.
grant() {
  local OUT
  for _ in $(seq 18); do
    OUT="$("$@" 2>&1)" && return 0
    case "$OUT" in *"does not exist"*) sleep 10 ;; *) break ;; esac
  done
  echo "$OUT" >&2
  return 1
}
# custom makes a project's own role, or brings it back to what it should allow.
custom() {
  if gcloud iam roles describe "$2" --project="$1" >/dev/null 2>&1; then
    gcloud iam roles update "$2" --project="$1" --permissions="$5" --format=none
  else
    gcloud iam roles create "$2" --project="$1" --title="$3" --description="$4" --stage=GA --permissions="$5" --format=none
  fi
}

PROV=crewlet-provisioner@crewlet-acme-4821.iam.gserviceaccount.com

# only lets the provisioner change who has these roles on a project, and no other role. What an
# earlier run said under the same title goes, and with no roles there is none.
only() {
  local P="$1" TITLE="$2" ABOUT="$3" ROLES="$4" IS="" OLD
  local ADMIN=(--member="serviceAccount:$PROV" --role=roles/resourcemanager.projectIamAdmin --condition-from-file="$DIR/condition.yaml" --format=none)
  condition() { printf 'title: %s\ndescription: %s\nexpression: "%s"\n' "$TITLE" "$ABOUT" "$1" > "$DIR/condition.yaml"; }
  if [ -n "$ROLES" ]; then
    IS="api.getAttribute('iam.googleapis.com/modifiedGrantsByRole', []).hasOnly([$ROLES])"
    condition "$IS"
    grant gcloud projects add-iam-policy-binding "$P" "${ADMIN[@]}" || return 1
  fi
  gcloud projects get-iam-policy "$P" --flatten=bindings --filter="bindings.condition.title=\"$TITLE\"" \
    --format='value(bindings.condition.expression)' > "$DIR/conditions" || return 1
  while IFS= read -r OLD <&3; do
    if [ -n "$OLD" ] && [ "$OLD" != "$IS" ]; then
      condition "$OLD"
      gcloud projects remove-iam-policy-binding "$P" "${ADMIN[@]}" || return 1
    fi
  done 3< "$DIR/conditions"
}
# prepare lets agents be given a project: what each level adds is a list of its own that Crewlet
# may change there, and so are the roles that agents may ask for.
prepare() {
  gcloud services enable cloudresourcemanager.googleapis.com --project="$1" --format=none &&
    custom "$1" crewletOperator "Crewlet Operator" \
      "Restart and scale only, for Crewlet agents at the Operator level. Do not add permissions." "$OPERATOR" &&
    only "$1" "Crewlet Viewer roles only" "Crewlet may grant or revoke only the roles of the Viewer level." \
      "'roles/browser', 'roles/cloudsql.viewer', 'roles/compute.viewer', 'roles/container.viewer', 'roles/dns.reader', 'roles/logging.viewer', 'roles/mcp.toolUser', 'roles/monitoring.viewer', 'roles/run.viewer', 'roles/storage.bucketViewer'" &&
    only "$1" "Crewlet Operator roles only" "Crewlet may grant or revoke only the roles that the Operator level adds." \
      "'roles/monitoring.editor', 'roles/run.jobsExecutor', 'roles/storage.objectUser', 'projects/$1/roles/crewletOperator'" &&
    only "$1" "Crewlet Administer roles only" "Crewlet may grant or revoke only the roles that the Administer level adds." \
      "'roles/cloudsql.admin', 'roles/compute.instanceAdmin.v1', 'roles/compute.networkAdmin', 'roles/compute.securityAdmin', 'roles/container.clusterAdmin', 'roles/dns.admin', 'roles/storage.admin'" &&
    only "$1" "Crewlet grants list" "Crewlet may grant or revoke only these roles, one agent at a time, on request." "$GRANTS" &&
    for ROLE in roles/serviceusage.serviceUsageViewer roles/iam.roleViewer; do
      grant gcloud projects add-iam-policy-binding "$1" --member="serviceAccount:$PROV" \
        --role="$ROLE" --condition=None --format=none || return 1
    done
}
OPERATOR=cloudsql.instances.restart,compute.instanceGroupManagers.update,compute.instances.reset,compute.instances.resume,compute.instances.start,compute.instances.stop,compute.instances.suspend,container.deployments.updateScale,container.pods.delete,container.pods.evict,container.replicaSets.updateScale,container.statefulSets.updateScale
GRANTS="'roles/pubsub.editor'"
for P in acme-prod; do
  prepare "$P" && echo "Agents may use $P" >&2 ||
    echo "$P could not be prepared (Google says why above): an Owner of $P can run this again" >&2
done
)
```

## Turn on an agent

Choose its level and its projects. Crewlet does everything else.

| Level | Google's roles, on each of its projects |
|---|---|
| Viewer | Browser, Cloud SQL Viewer, Compute Viewer, Kubernetes Engine Viewer, DNS Reader, Logs Viewer, MCP Tool User, Monitoring Viewer, Cloud Run Viewer, Storage Bucket Viewer |
| Operator | Everything in Viewer, plus Monitoring Editor, Cloud Run Jobs Executor, Storage Object User and Crewlet Operator |
| Administer | Everything in Operator, plus Cloud SQL Admin, Compute Instance Admin (v1), Compute Network Admin, Compute Security Admin, Kubernetes Engine Cluster Admin, DNS Administrator, Storage Admin |

- **Cloud Run Viewer can read a service's environment variables.** Keep secrets in Secret Manager.
- **Operator can read and write every object** in the project's buckets. Keep Terraform's state and exported keys out of the projects your agents work in.
- **What Administer leaves behind keeps working after its token ends**: SSH keys and startup scripts, database users and certificates, and the policies of buckets and DNS zones. Check for them when you take the level away.
- **No agent can do any of this**, whatever its level: act as another account or create a key, give access to a project, read a secret, or touch billing. Inside a Kubernetes cluster, the most a level allows is deleting pods and scaling, because anything else an agent writes there could run as any account with a role in the cluster. If an agent needs more, give its account a role in the cluster yourself.
- **Google changes its roles from time to time.** Crewlet checks what each role allows. If the roles of a level allow more than they should, you can't choose that level.

The account is called `ca-` plus the start of the agent's handle (its short name in Crewlet) and a short code, for example `ca-ada-fdee43`. Its description says `Made by Crewlet for its agent` and gives the full handle. Crewlet recognizes it by its unique ID, and never assumes an account is an agent's because of its name.

Later on:

- **You choose another level or other projects.** Google takes up to 10 minutes to apply a role, but usually one or two.
- **You turn the agent off.** Its account is disabled first, which stops the agent right away, and then it loses its roles. The account stays, so the audit logs keep showing its name. If someone disabled the account at Google, Crewlet doesn't enable it again unless you ask.
- **You remove the agent.** The account is deleted.
- **Someone changes a role at Google.** Crewlet corrects any role it's allowed to give. It can't take away any other role, so the agent's row on the **Agents** tab names it.
- **You disconnect Google Cloud.** The agents' accounts are deleted. What the script created is yours: delete the identity project, and the bindings of `crewlet-provisioner` on each other project.

A project can have 100 service accounts unless you ask Google for more, and each agent uses one. An agent in Google's other products uses one more.

### Extra roles

You can also give an agent a single role on top of its level, for a limited time or for good. For example, give it `roles/pubsub.editor` for four hours. When Google refuses something, an agent can ask an admin for the role it's missing. You can only give a role on a project if it was listed under **Extra roles agents can ask for** when the script last ran.

**You can never give an agent** a role that creates credentials, acts as someone else, gives access or reads secrets. If a project's list has a role like that, you can't choose the project for an agent until the role is gone.

## What an agent can do

`gcloud` in its sandbox is signed in as the agent, with its first project as the default, so a command doesn't need an option: `gcloud run services list`. It gets the next token by itself before the last one ends.

The agent can also use these MCP servers from Google, with the same account. You can switch each one on or off for all agents in the connection's settings:

| | What it's about |
|---|---|
| Cloud Monitoring | Metrics, alerting policies, dashboards and uptime checks |
| Cloud Logging | Log entries, log buckets and sinks |
| Compute Engine | VMs, disks, networks, firewall rules and load balancers |
| Kubernetes Engine | Clusters and node pools, and the workloads they run |
| Cloud Run | Services, revisions and jobs |
| Cloud SQL | Instances, databases and backups |
| Cloud Storage | Buckets and the objects in them |
| Resource Manager | Projects and folders, and their allow policies |

The sandbox needs the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install). Install it with a setup step, or in the sandbox's image.

| If you see | Do this |
|---|---|
| `403 PERMISSION_DENIED` and the name of a permission | Choose a higher level for the agent, or give it the role that has the permission |
| `SERVICE_DISABLED` | The API is off in the project. Turn it on there |
| `do not belong to a permitted customer` | Your organization doesn't allow accounts from outside. Add the identity project's organization to `iam.allowedPolicyMemberDomains` |
| `gcloud: command not found` | Install it in the sandbox |

## Your projects in Atlas

Atlas is Crewlet's map of your systems. It shows every project that Crewlet's provisioner can read, and what each one is used for, based on the APIs that are on there. If you turn on **Show more in Atlas** and run the script again, it also lists what each project runs. A separate account looks that up in Cloud Asset Inventory, and can't do anything else:

| At Google | What Atlas shows |
|---|---|
| Compute Engine instance | A server: its name, region and addresses |
| Cloud SQL, Memorystore for Redis, AlloyDB, Spanner | A database: its name, its region and, except for Cloud SQL, its engine |
| Cloud Run service or function | Something that runs on the project: its name |
| Cloud Storage bucket | A bucket: its name and location |
| Pub/Sub topic | A queue: its name |

It doesn't ask for any configuration, labels, descriptions, environment variables or data. To undo this, turn it off and delete `crewlet-atlas` in the identity project.

## Waiting for an API

An agent can wait until an API is on, or off, in one of the projects (`api_enabled`).

## Other Google products

Each of these is a separate product on the same page. Connect Google Cloud first, then the product. Its agents don't need any access to your Google Cloud projects.

**In AdMob and AdSense, one person signs in for the company**, because Google doesn't let service accounts in there. [AdMob's section](#admob) explains how. The rest of this part is about the other products.

An agent signs in to all of these with one Google account. It's called `cg-` plus the start of its handle (its short name in Crewlet) and a short code, for example `cg-ada-fdee43`. The account is in the identity project, and its description says `Made by Crewlet for its agent` and the agent's handle. It isn't the account the agent has for Google Cloud. Crewlet creates it when you turn the agent on for the first of these products. The account is disabled once the agent is off in all of them, and deleted once the agent is removed from all of them. There's no key here either: Crewlet signs in as this account for an hour at a time, with the smallest access each call needs.

**A person adds the account at Google**, because none of these products lets an app do that with the access Crewlet has. The **Agents** tab tells you which account to add, where, and with which role. Crewlet checks again by itself. In [Google Analytics](#google-analytics) and [Google Play](#google-play), an admin can sign in once instead, and Crewlet adds the account.

Crewlet turns on the products' APIs in the identity project, and creates one more account there, `crewlet-reader`, whose description says `Made by Crewlet to read for the company.` If you add this one too, the form lists what you can choose from. Without it, you type that in yourself.

### AdMob

**Every agent works as the person who signed in.** Before a call goes out, Crewlet checks every ID in it, and limits each agent to its own publisher accounts.

1. **Connect Google Cloud first**, including the setup script, because Crewlet turns on the AdMob API in the identity project.
2. In the identity project, open [Google Auth Platform](https://console.cloud.google.com/auth/clients) and create an OAuth client of the type **Web application**. The redirect URI it needs is in Crewlet, on the form for Google Cloud, above the Client ID. The client has to be in this project, because Google counts Crewlet's calls toward the client's project.
3. Make the app **Internal** if the person who signs in is in your Google Workspace. Otherwise, publish it, because Google ends the sign-in of an app in **Testing** after seven days.
4. In Crewlet, enter the client's ID and secret on the page for Google Cloud, and save the form for AdMob.
5. **Sign in with Google** as an Administrator or a Manager of your AdMob account. Every level above Read needs one more permission, so sign in again when you first give an agent one of those levels.

List your publisher accounts in the form. You can't give agents any others.

| Level | What the agent can do |
|---|---|
| Read | Read apps, ad units, mediation and the three reports: network, mediation and campaigns |
| Operate | Everything in Read, plus add apps and ad units, map them to other networks, and change mediation groups and experiments |
| Administer | Everything in Operate, plus ask an admin to link an app to its store, remove a mediation line, or end an experiment and keep the tested change (the treatment) |

- **You can't undo those last three**, so an admin is asked first. Everything else happens right away. Nothing in AdMob spends money, but turning a line off or changing its eCPM changes what you earn.
- **Ten of the nineteen methods only work for some companies, which Google chooses**: all the ones that change something, and the ones that list mediation groups and mappings. Ask your account manager at Google for them. If an agent is refused one, it's told about this.
- **Keys for other networks**: When an ad unit is mapped to another network, Crewlet removes the values for that from every answer. An admin only sees what the values are called, but the request itself contains them.
- **Reports** count days in the account's time zone, and include the currency and any warnings from Google. Earnings are estimates.

### AdSense

AdSense works the same way as AdMob. You connect Google Cloud first, one person signs in for the company, and both use the same OAuth client with the same redirect URI. But each of the two has its own sign-in. For AdSense, the person is an **Administrator** or a **Standard user** of your AdSense account. Crewlet turns on the AdSense Management API in the identity project.

| Level | What the agent can do |
|---|---|
| Read | Read sites, ad clients, ad units, channels, alerts, policy issues, payments, ad code and every report |
| Operate | Everything in Read, plus create, rename and archive ad units, and manage custom channels. It asks an admin before visitors see an ad unit's new size or type, and before Google reviews a platform's site |
| Administer | Everything in Operate, plus ask an admin to delete a custom channel. For a platform, it can also ask an admin to open and close its accounts, add and remove their sites, and move a site to another group |

- **Google only lets some companies make changes**, mostly platforms, which are companies that show ads on their users' sites. The same goes for its whole Platform API. Ask your account manager at Google for it. If an agent is refused a change, it's told about this.
- **On a platform**, an agent that has the platform's own account can reach the accounts under it. If it asks to move a site, the admin sees what both groups are paid.
- **One method isn't included**: the one that tells Google who signed up on your platform. It needs a person's email and address, which your own server has.
- **An archived ad unit still shows ads** on any page that has its code. AdSense only hides it from its lists.
- **Reports** count days in the account's time zone, and go back three years. Earnings are estimates.

### Google Ads

Connect Google Cloud first, then Google Ads. An agent's level decides what it can do, and which access its account needs in Google Ads.

| Level | Access in Google Ads | What the agent can do |
|---|---|---|
| Read | Read-only | Run every query and report, including forecasts and keyword ideas |
| Operate | Standard | Everything in Read, plus pause and lower things right away, and ask an admin before anything costs more or customers see it |
| Administer | Standard, or Admin to change users, links and billing | Everything in Operate, plus ask an admin to remove things and to change who has access |

- **Crewlet compares a change with what's there now.** It reads that first. A pause, a lower bid or budget and a new negative keyword apply right away. A higher budget or bid, a wider target and anything that gets turned on can cost more, so an admin is asked, and sees what's there now and what it would become. If Google doesn't show a value, Crewlet assumes it's the highest it can be.
- **Your spending limits apply to everything that can cost more.** You set them for each ad account under **Spending limits**: how much one change can add to the daily total, and how high that total can get. A day follows the ad account's time zone. A budget that two campaigns share counts once. If a campaign has a total budget, Crewlet divides what's left of it by the whole days on which it still shows ads, based on its start, its end and its schedule. So a shorter campaign means more per day, and an admin is asked. The ads keep spending while the admin reads the request, so Crewlet uses the most that the change could add by then. In an ad account without limits, agents can't do anything that costs more.
- **An agent can only reach its own ad accounts**, even if someone added its account to a manager account with more of them. Everything a call mentions has to be in the ad account it works in.
- **Crewlet finds a manager account by itself.** Add the agent's account to the manager account once, and it reaches the ad accounts below. Crewlet finds out which manager account to go through, and remembers it for an hour. You never have to enter a manager account's number.
- **You can't undo a removal at Google**, and the request says so. One call can't both remove something and cost more. The agent makes two calls instead, so your limits apply to the second one.
- **You don't need a developer token.** Google counts the calls of your identity project, with the access you apply for there: 2,880 operations a day with Explorer and 15,000 with Basic.
- **An agent can't upload a video.** Crewlet also refuses a call that only tests a change, because it looks at every change first anyway.

### Google Analytics

Connect Google Cloud first, then Google Analytics. An agent's level decides what it can do, and which role its account needs in Google Analytics.

| Level | Role in Google Analytics | What the agent can do |
|---|---|---|
| Read | Viewer | Run every report and read every setting |
| Marketer | Marketer | Everything in Read, plus change audiences, key events, annotations, attribution and event create rules |
| Operate | Editor | Everything in Marketer, plus change properties, data streams and custom definitions |
| Administer | Editor, or Administrator to change access | Everything in Operate, plus ask an admin about access, links to other products, how long data is kept, and anything that can't be undone |

**Sign in with Google** on this product's form as an Administrator, and Crewlet does the manual part for you. It adds an agent's account to its properties, with the role in the table. When you change the level, it changes the role. When the agent no longer has the property or is turned off, it removes the account. Before you sign in, enter the ID and secret of an OAuth client in Crewlet, on the page for Google Cloud. [AdMob's section](#admob) explains how to create one, in steps 2 and 3. One client with one redirect URI works for all of these products. This sign-in can only manage users, and Crewlet never uses it for an agent's calls.

- **You still give the Marketer role yourself**, because Google's API can't. The same goes for anything Google doesn't let the person who signed in do. The agent's row then shows Google's own message.
- **Hidden metrics stay hidden.** If you set Google's **No Cost Metrics** or **No Revenue Metrics** for an agent's account, Crewlet keeps it whenever it changes the role.
- **If an account has a role for the whole Analytics account**, Crewlet doesn't change it or take it away, because it covers more than the agent's properties.
- **Without that sign-in**, Google doesn't show which role an account has. Crewlet sees which properties an agent can reach, and applies the agent's level itself. If you choose another level, Crewlet tells you what to change at Google, and doesn't wait for it.
- **An agent can only reach its own properties**, even if someone added its account to more. That includes everything a call mentions, such as an audience or a property in a roll-up. An agent can only read an account if it has all of the account's properties.
- **Secrets stay at Google.** Crewlet removes the Measurement Protocol secret of a data stream from every answer. An agent can create one, but can't send events with it.
- **Reports** include the property's time zone and currency, whether Google held back rows or used a sample, and what's left of Google's quota for the property.

### Google Play

Connect Google Cloud first, then Google Play. An agent's level decides what it can do, and which permissions its account needs in Play Console.

| Level | Permissions in Play Console | What the agent can do |
|---|---|---|
| Read | View app information | Read reviews, listings, tracks, vitals and the monthly reports of its apps |
| Operate | Also Reply to reviews, Manage store presence, Release to testing tracks, Manage testing tracks and Release to production | Everything in Read, plus halt a rollout, create drafts and change who tests. It asks an admin before customers or testers see anything: a release, a reply, a listing, a price |
| Administer | Also View financial data and Manage orders and subscriptions, or Admin to change users | Everything in Operate, plus ask an admin about refunds, buyers' subscriptions, deleted products, taxes, signing keys and users |

**Enter your developer account and sign in with Google** on this product's form, as the account's owner or an admin, and Crewlet does the manual part for you. It invites an agent's account for its apps, with the permissions in the table. When you change the level, it changes them. When the agent no longer has the app or is turned off, it takes them away. Before you sign in, enter the ID and secret of an OAuth client in Crewlet, on the page for Google Cloud. [AdMob's section](#admob) explains how to create one, in steps 2 and 3. One client with one redirect URI works for all of these products. Google doesn't have a smaller sign-in for managing users, so this one could do anything that person can do at Google Play. Crewlet only uses it to find the agents' accounts among the users and to change those.

- **A permission that isn't in any level stays**, such as **Manage policy declarations**. So does **Admin** at Administer, which you give yourself. Crewlet also doesn't change permissions that apply to all apps in the developer account.
- **Access that has expired stays expired**, because someone chose that date. The agent's row on the **Agents** tab tells you.
- **Without that sign-in**, Google doesn't show what an account can do. Crewlet sees which apps an agent can reach, and applies the agent's level itself.
- **A change is one edit.** Crewlet opens the edit, makes up to ten changes in it and commits it. That sends them to Google's review, if there is one. If Google refuses any of them, the edit is thrown away and nothing has changed.
- **What Google is reviewing stays in review.** Until that's over, Google doesn't accept any other change to the app, not even to halt a rollout. The agent can withdraw the review and send everything again, but an admin is always asked first.
- **Crewlet reads what's there now in one edit, and makes the change in the next.** If someone changes something in the short time between the two, Crewlet doesn't see it, and the agent's track, listing or product replaces it.
- **Crewlet only sends the new release**, as in Google's examples, and everyone who doesn't get it yet keeps the last completed one. Google doesn't say whether a draft, a halted release or another rollout on the same track stays. If there is one, the admin sees which.
- **Google keeps one edit for each user of an app.** If an agent reads an app while one of its own changes is being sent, that can end the change. Nothing has changed then, and the agent is told.
- **An agent can only reach its own apps**, even if someone invited its account to more. To manage users, it needs all of the apps, and the developer account has to be in the form.
- **A refund doesn't count toward any spending limit.** The admin sees what the buyer paid.
- **If one call changes several products or prices**, Crewlet doesn't read the current ones first. An admin is asked, and only sees the new values.
- **Files**: a build can have up to 64 MiB, and a picture up to 15 MiB. Upload a larger bundle with Google's own tools, and the agent can release it.
- **Reports** are in one of Google's buckets. Enter it in the form, and `crewlet-reader` reads it. Sales and earnings cover the whole developer account, so an agent needs Administer and all of your apps to see them. If a report is larger than 8 MiB, Crewlet refuses it and says how large it is.
- **Two methods aren't included**, `generatedapks.download` and `systemapks.variants.download`, because a tool can't hand over a file.
- **We won't know three things until someone tries this with a real account.** How does Google say that an edit has ended? If a person has saved something in Play Console but hasn't sent it for review yet, does a commit send that too? And does Google accept a new user with no permissions, just for the moment before its first app is added?

### Search Console

Connect Google Cloud first, then Search Console. An agent's level decides what it can do, and which permission its account needs in Search Console.

| Level | Permission in Search Console | What the agent can do |
|---|---|---|
| Read | Restricted user | Read search performance, sitemaps and how Google has indexed a page |
| Operate | Full user | Everything in Read, plus submit and remove sitemaps. As an owner, it can also tell Google about new pages |
| Administer | Owner | Everything in Operate, plus ask an admin to verify a property, change who owns it, or remove it |

- **Telling Google about a page** is only for pages with a job posting or a live stream. That's Google's rule for its Indexing API. The agent is told about it, but Crewlet doesn't open the page to check.
- **An agent can become an owner** of a property it can verify. It gets a token, puts it on the site or in its DNS, and an admin approves the last step.

### What needs approval

If a change can be undone and doesn't cost more, it happens right away and is recorded. For everything else, an admin is asked, and sees what's there now and what it would become. That goes for anything that spends money, that customers read, that changes who has access, that links another product, that changes how long data is kept, or that deletes or archives something. `operations` tells the agent which is which, for every method of these APIs.

**Google's own MCP servers for Google Ads and Google Analytics** (`google-ads-mcp`, `analytics-mcp` and `google-analytics-mcp`) reach the same accounts and don't ask anyone. So you can't use them together with these products.

## What it can't do

- **No events.** An alert doesn't trigger an agent. An agent reads Cloud Monitoring when you ask it to.
- **No deploying with a service account.** To deploy a revision or a VM that runs as a service account, an agent needs the role Service Account User on that account. Crewlet never gives this role. You can give it to the agent's account yourself, only for that one service account.
- **No billing.** No level can read costs or budgets.
