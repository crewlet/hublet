# Contributing

**To list your integration, [send the form](https://github.com/crewlet/hublet/issues/new?template=integration.yml).** It opens the pull request for you. This page is for everything else.

The engine's [contributing guide](https://github.com/crewlet/crewlet/blob/main/CONTRIBUTING.md) holds here too: commit subjects and pull request titles are `type(scope): summary`, and every commit is signed off (`git commit -s`), which certifies the [DCO](DCO) over it. The scope is `integrations`, `scripts` or `site`.

One pull request changes one listing, the scripts or the website.

## Listings

One file for each package, `integrations/<GitHub account>/<name>.yaml`. The name is the one in the package's `module.yaml`.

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
| `package` | The package's address on `ghcr.io`, without a version |
| `repository`, `folder` | Where its source is. `folder` only if that isn't the top of the repository |
| `ids` | GitHub's numbers for the account and the repository. They stay the same after a rename, and they're different if somebody else takes the name |
| `versions` | Every version offered. `digest` is what `crewlet module push` printed. It never changes |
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
