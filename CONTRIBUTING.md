# Contributing

**To list your integration, [send the form](https://github.com/crewlet/hublet/issues/new?template=integration.yml).** It opens the pull request for you. This page is for everything else.

The engine's [contributing guide](https://github.com/crewlet/crewlet/blob/main/CONTRIBUTING.md) holds here too: commit subjects and pull request titles are `type(scope): summary`, and every commit is signed off (`git commit -s`), which certifies the [DCO](DCO) over it. The scope is `integrations`, `scripts` or `site`.

One pull request changes one listing, the scripts or the website.

## What is here

| Folder | What it is for |
|---|---|
| [`integrations/`](integrations) | The list: one file for each package, in a folder for each GitHub account |
| [`scripts/`](scripts) | The checks, and what the workflows run |
| [`site/`](site) | The website |
| [`.github/`](.github) | The forms and the workflows |

Crewlet's own integrations are made in [crewlet/integrations](https://github.com/crewlet/integrations), and they're listed here like everyone else's.

## How a change gets to the Hub

| What happens | What starts | Who decides |
|---|---|---|
| An author pushes a version tag | [`publish`](.github/actions/publish), an action in their own workflow, checks the integration and publishes it in their account | The author |
| Someone sends the form | `submission` reads the package, then opens a pull request | One of us |
| An author publishes a version | `new versions` finds it, usually within a few hours, checks it the same way as `ci`, and adds it to `main` | The checks |
| A pull request opens or changes | `ci` reads each new version the way Crewlet does, and builds the website. If a workflow opened it, one of us starts that with **Approve workflows to run** | The checks |
| A listing or the website changes on `main` | `deploy` builds the website and puts it online | Nobody |
| A listing changes on `main` | `catalog` reads the versions that are new, then signs the list and publishes it | Nobody |

Crewlet reads the signed list from `ghcr.io/crewlet/hublet/catalog`, about once an hour, and offers what's on it in its dashboard. The key that signs it is the secret `STORE_SIGNING_KEY` of the environment `store`, which only `main` can use. Both names are from when the list was called the store.

The list is short: what each integration is called, what it's for, and the version to install. Everything else about an integration is in two files under its own name, such as `ghcr.io/crewlet/hublet/catalog:slack`. One is its logo. The other has its README, its license, all its versions and what it asks for. Crewlet downloads them when someone looks at that integration. They aren't signed, but the list has their digests, so Crewlet refuses a file that was changed. `catalog` uploads only the files that changed, and the list last.

`catalog` opens packages in one job and signs in another. The job with the key opens no package, and signs only the packages, versions and digests that `main` lists. What it can't check are the words: the title, the summary, the category, the logo, the README, the license and what an integration asks for. They're as the other job wrote them, and Crewlet reads them from the package itself before a company installs it.

Versions that `catalog` has published before aren't read again, unless the newest one is gone or was taken off, and an older one takes its place. About once a week, and when you start `catalog` by hand, everything is read again.

`new versions` is due every 15 minutes, but GitHub often skips a scheduled run. To start it at once, choose **Run workflow** on its page under **Actions**.

It writes to `main` as a GitHub App. The app is installed only here, can only write contents, and trusts only that workflow on `main`, so it has no key that could be stolen. It adds at most ten versions of an integration in a day. A version that fails a check is left out with a warning in the run, and the next run tries it again, unless a newer one is listed by then.

If a listed version can't be downloaded anymore, the next list leaves it out, with a warning in the run. If it was the integration's newest one, the website sooner or later leaves the whole integration out, so take that version off. If one of Crewlet's own can't be downloaded, no new list comes out and the run fails. Crewlet keeps the list it has until a run passes.

Authors run the `publish` action from `main`, so a change to it reaches all of them as soon as it's merged. The engine's own checks (`make listed-modules` in [crewlet/crewlet](https://github.com/crewlet/crewlet)) run `scripts/store.mjs` from `main` too.

## Listings

One file for each package, `integrations/<GitHub account>/<name>.yaml`. The name is the one in the package's `module.yaml`, and each name can be listed only once.

```yaml
package: ghcr.io/acme/crewlet-translate
repository: acme/crewlet-translate
ids: { owner: 1234567, repository: 7654321 }
versions:
  1.0.0:
    published: 2027-01-12
    digest: sha256:4f1c…
    changes:
      - You can now translate whole documents
blocked:
  1.1.0: It sends every text twice
```

| Field | What it holds |
|---|---|
| `package` | The package's address on `ghcr.io`, without a version: the repository's name, then the folder's own name if there is one |
| `repository`, `folder` | Where its source is. `folder` only if that isn't the top of the repository |
| `ids` | GitHub's numbers for the account and the repository. They stay the same after a rename, and they're different if somebody else takes the name |
| `versions` | Every version offered. `digest` was printed when it was published. It never changes |
| `changes` | What the version changed, in a few short lines. You can leave it out. A version that was added automatically has none until you write it |
| `blocked` | Versions that don't go on the Hub, each with the reason. Leave it out if there are none |

Everything else the Hub shows is read from the package.

**To take a version off,** move it from `versions` to `blocked`. If you only delete the newest one, `new versions` adds it again. The author's next version is still added. If an integration does harm, delete its file instead, which takes off all of it.

Check all listings with `npm ci` and `npm run check`. That needs Node 24 and Docker, and downloads every version. `npm run check -- --since origin/main` checks only what you changed.

## Website

```sh
npm ci
cd site
npm ci
npm run data
npm run dev
```

`npm run data` reads the listed packages and writes what the pages show. `npm run build` does that too, then builds every page into `dist/` and checks the links between them.

- Components, icons and tokens come from Crewlet's [design kit](https://github.com/crewlet/uilet). If something is missing there, add it there first.
- `site/wording/` has plainer words for texts in Crewlet's own packages. A text that isn't in there is shown as the package has it.
