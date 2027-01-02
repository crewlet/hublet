# Crewlet Hub

Find integrations for your [Crewlet](https://github.com/crewlet/crewlet) agents on **[hub.crewlet.com](https://hub.crewlet.com)**. Crewlet makes and maintains the ones listed there.

You can also write your own, publish it from your own repository, and share its address.

## What is here

| Folder | What it is for |
|---|---|
| [`modules/`](modules) | The source of Crewlet's own integrations, one folder each |
| [`sdk/`](sdk) | What an integration's program is built on, by us and by anyone else: the protocol, a Go library and a test kit |
| [`integrations/`](integrations) | The list of what the Hub offers |
| [`site/`](site) | The website |

## Publish your own integration

All you need is a GitHub account. The [publishing guide](https://hub.crewlet.com/publish) explains every step.

### 1. Write it

An integration is a folder in a public GitHub repository, with these files:

| File | What goes in it |
|---|---|
| `module.yaml` | What the app needs, which events trigger agents, and what agents can do |
| `README.md` | What agents can do, how to set it up, and what it can't do |
| `LICENSE` | Any license you like |
| `logo.svg` | One logo, up to 256 KiB, that loads nothing from elsewhere |

The [publishing guide](https://hub.crewlet.com/publish#write) has a complete `module.yaml` to start from. You only need to write a program for things that file can't describe, and the [SDK](sdk) is there for that.

To check it on your own computer before you publish, run this in the folder. It needs [Docker](https://docs.docker.com/get-started/get-docker/).

```sh
docker run --rm --pull=always -u "$(id -u):$(id -g)" -v "$PWD:/module" -w /module \
  ghcr.io/crewlet/crewlet:main module pack .
```

You get one packed file, or a list of everything to fix.

### 2. Publish it

Commit this file to your repository as `.github/workflows/publish.yml`:

```yaml
name: publish

on:
  push:
    tags: ["v*"]

jobs:
  publish:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v7
      - uses: crewlet/hublet/.github/actions/publish@main
```

Then push a tag with the same version as in `module.yaml`:

```sh
git tag v1.0.0
git push origin v1.0.0
```

GitHub checks your integration and publishes it in your account. If something is wrong with it, the **Actions** tab of your repository shows what to fix.

- **If `module.yaml` is in a folder,** name the folder at the end of the file:

  ```yaml
        - uses: crewlet/hublet/.github/actions/publish@main
          with:
            folder: integrations/translate
  ```

- **If the repository has several integrations,** give each its own file and its own tags, such as `translate-v*`.
- **If it has a program,** build `module.wasm` in a step before the last one.

### 3. Share its address

The address is your repository's name on `ghcr.io`, then the version:

```
ghcr.io/acme/crewlet-translate:1.0.0
```

If `module.yaml` is in a folder, that folder's name comes after the repository's, as in `ghcr.io/acme/crewlet-tools/translate:1.0.0`. Use small letters, even if your account's name has capitals.

To install it, open **Integrations › Add integration › Add one from an address or a file** in Crewlet's dashboard, and paste the address. Crewlet shows what the integration asks for first.

If Crewlet can't find the package, it may be private. Open it on GitHub and choose **Package settings > Change visibility > Public**.

A published version can't change. To fix something in it, raise `version` in `module.yaml` and push a new tag.

## Something else

| You want to | Go to |
|---|---|
| Report an integration on the Hub | [Report form](https://github.com/crewlet/hublet/issues/new?template=report.yml) |
| Report a vulnerability | [Private form](https://github.com/crewlet/hublet/security/advisories/new) |
| Get help with a listed integration | Its page on the [Hub](https://hub.crewlet.com/browse), then **Report a problem** |
| Change an integration, the SDK or the website | [Contributing](CONTRIBUTING.md) |

## License

[Elastic License 2.0](LICENSE), like the engine. The SDK has the [Apache License 2.0](sdk/LICENSE), so an integration you build on it can have any license you choose.
