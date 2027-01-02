# Contributing

The engine's [contributing guide](https://github.com/crewlet/crewlet/blob/main/CONTRIBUTING.md) holds here too: commit subjects and pull request titles are `type(scope): summary`, and every commit is signed off (`git commit -s`), which certifies the [DCO](DCO) over it. The scope is the module's folder name (`feat(datadog): …`), `sdk`, `integrations`, `scripts` or `site`.

One pull request changes one module, the SDK, one listing, the scripts or the website.

## What is here

| Folder | What it is for |
|---|---|
| [`modules/`](modules) | Crewlet's own integrations, one folder each |
| [`sdk/`](sdk) | The SDK that integrations are built on |
| [`integrations/`](integrations) | The list: one file for each package, in a folder for each GitHub account |
| [`scripts/`](scripts) | The checks, and what the workflows run |
| [`site/`](site) | The website |
| [`.github/`](.github) | The workflows, and the action that publishes an integration |

## Integrations

An integration is a module: a folder with a `module.yaml`, and a program where it needs one. [Writing an integration](https://github.com/crewlet/crewlet/blob/main/docs/guides/writing-an-integration.md) explains how to make one, and [the reference](https://github.com/crewlet/crewlet/blob/main/docs/reference/module-format.md) has every key.

- A module stands alone: it has its own folder and version, and no code from another module.
- It's built on a released version of the SDK, never on the copy in `sdk/`. A change to the SDK reaches our modules the way it reaches everyone's.
- If a module can't do something with the SDK, fix that in the SDK or the engine, never around them in the module.
- Tests replay recorded answers. They never call a vendor, and no recording holds a real key, host or name.
- Raise `version` in `module.yaml` with every change to what the package holds: the definition, the program, the README, the logo or the license.

To build and check one on your computer, with Go and Docker:

```sh
cd modules/<name>
go test ./...
GOOS=wasip1 GOARCH=wasm go build -trimpath -buildvcs=false -ldflags="-s -w" -o module.wasm .
cd ../..
mkdir -p packed
CREWLET_OUT=packed scripts/crewlet.sh module pack "$PWD/modules/<name>"
```

## How a change gets to the Hub

| What happens | What starts | Who decides |
|---|---|---|
| An integration has a new version | A pull request adds it to its listing | Whoever wants it on the Hub |
| A pull request opens or changes | `ci` tests and packs each module it changes, reads each new version the way Crewlet does, and builds the website | The checks, then one of us |
| A listing or the website changes on `main` | `deploy` builds the website and puts it online | Nobody |
| A listing changes on `main` | `catalog` reads the versions that are new, then signs the list and publishes it | Nobody |

Crewlet reads the signed list from `ghcr.io/crewlet/hublet/catalog`, about once an hour, and offers what's on it in its dashboard. The key that signs it is the secret `STORE_SIGNING_KEY` of the environment `store`, which only `main` can use. Both names are from when the list was called the store.

The list is short: what each integration is called, what it's for, and the version to install. Everything else about an integration is in two files under its own name, such as `ghcr.io/crewlet/hublet/catalog:slack`. One is its logo. The other has its README, its license, all its versions and what it asks for. Crewlet downloads them when someone looks at that integration. They aren't signed, but the list has their digests, so Crewlet refuses a file that was changed. `catalog` uploads only the files that changed, and the list last.

`catalog` opens packages in one job and signs in another. The job with the key opens no package, and signs only the packages, versions and digests that `main` lists. What it can't check are the words: the title, the summary, the category, the logo, the README, the license and what an integration asks for. They're as the other job wrote them, and Crewlet reads them from the package itself before a company installs it.

Versions that `catalog` has published before aren't read again, unless the newest one is gone or was taken off, and an older one takes its place. About once a week, and when you start `catalog` by hand, everything is read again.

If a listed version can't be downloaded anymore, no new list comes out and the run fails. Crewlet keeps the list it has until a run passes.

Authors run the `publish` action from `main`, so a change to it reaches all of them as soon as it's merged. The engine's own checks (`make listed-modules` in [crewlet/crewlet](https://github.com/crewlet/crewlet)) run `scripts/store.mjs` from `main` too.

## Listings

One file for each package, `integrations/<GitHub account>/<name>.yaml`. The name is the one in the package's `module.yaml`.

```yaml
package: ghcr.io/acme/crewlet-translate
repository: acme/crewlet-translate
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
| `versions` | Every version offered. `digest` was printed when it was published. It never changes |
| `changes` | What the version changed, in a few short lines. You can leave it out. |

Everything else the Hub shows is read from the package. Each name can be listed only once.

**To take a version off,** delete it from `versions`, and say why in the pull request. To take off a whole integration, delete its file.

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
