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
| An author publishes a version | `new versions` finds it within an hour and opens a pull request | One of us |
| A pull request opens or changes | `ci` reads each new version the way Crewlet does, and builds the website. If a workflow opened it, one of us starts that with **Approve workflows to run** | The checks |
| A listing or the website changes on `main` | `deploy` builds the website and puts it online | Nobody |
| A listing changes on `main` | `store` reads every listed version, then signs the list and publishes it | Nobody |

Crewlet's engine doesn't read this list yet. It offers what is in [crewlet/integrations](https://github.com/crewlet/integrations/tree/main/store). You can install everything else by its address.

The signed list is at `ghcr.io/crewlet/hublet/store`. The key that signs it is in the environment `store`, which only `main` can use.

If a listed version can't be downloaded anymore, no new list comes out until you take that version off. The list that's out stays.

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
```

| Field | What it holds |
|---|---|
| `package` | The package's address on `ghcr.io`, without a version: the repository's name, then the folder's own name if there is one |
| `repository`, `folder` | Where its source is. `folder` only if that isn't the top of the repository |
| `ids` | GitHub's numbers for the account and the repository. They stay the same after a rename, and they're different if somebody else takes the name |
| `versions` | Every version offered. `digest` was printed when it was published. It never changes |
| `changes` | What the version changed, in a few short lines. You can leave it out |

Everything else the Hub shows is read from the package.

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
