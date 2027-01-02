# Crewlet Hub

Find integrations for your [Crewlet](https://github.com/crewlet/crewlet) agents on **[hub.crewlet.com](https://hub.crewlet.com)**, or publish your own.

**[Submit your integration](https://github.com/crewlet/hublet/issues/new?template=integration.yml)** · [Publishing guide](https://hub.crewlet.com/publish) · [Rules](RULES.md)

Your integration stays in your own GitHub account. This repository only says where it is.

## Submit your integration

All you need is a GitHub account.

### 1. Write it

An integration is a folder in a public GitHub repository, with these files:

| File | What goes in it |
|---|---|
| `module.yaml` | What the app needs, which events trigger agents, and what agents can do |
| `README.md` | What agents can do, how to set it up, and what it can't do |
| `LICENSE` | Any license you like |
| `logo.svg` | One logo, up to 256 KiB, that loads nothing from elsewhere |

The [publishing guide](https://hub.crewlet.com/publish#write) has a complete `module.yaml` to start from. You only need to write a program for things that file can't describe.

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

### 3. Send the form

**[Open the form](https://github.com/crewlet/hublet/issues/new?template=integration.yml)** and fill in your repository, such as `acme/crewlet-translate`. Add the folder if `module.yaml` is in one.

Send it once for each integration, and read the [rules](RULES.md) first.

If the repository belongs to an organization, [make your membership public](https://docs.github.com/en/account-and-profile/how-tos/organization-membership/publicizing-or-hiding-organization-membership), so we can see that you're part of it.

### 4. Wait for the answer

1. An automatic check reads your integration and answers in the issue within a few minutes.
2. If everything is fine, it opens a pull request for you.
3. One of us compares it with the [rules](RULES.md) and merges it. A few minutes later, your integration is on the Hub. Within about an hour, Crewlet offers it in its dashboard too.

## If the check finds a problem

The answer in the issue says what's wrong. Fix it, then edit the issue, and the check runs again.

| What's wrong | What to do |
|---|---|
| There is no public repository | Make the repository public, and check its name in the form |
| There is no public package | Look at the **Actions** tab to see if [step 2](#2-publish-it) worked, and check the folder in the form. If the package is private, open it on GitHub and choose **Package settings > Change visibility > Public** |
| There is no finished version | Use three numbers for the version, such as `1.0.0` |
| The name isn't allowed | Use small letters, digits and single underscores for `name` in `module.yaml`, and 40 characters at most |
| The name is taken | Choose another `name` in `module.yaml`. Each name can be listed only once |
| The logo isn't allowed | Remove scripts from `logo.svg`, and anything it loads from elsewhere |
| Crewlet can't use the package yet | Fix what the answer lists |

A published version can't change. To fix something in it, raise `version` in `module.yaml` and push a new tag.

## After it's listed

- **New versions:** push a new tag. We look for new versions all day and add them automatically, usually within a few hours, so you don't have to send anything. If yours isn't on the Hub after a day, [tell us](https://github.com/crewlet/hublet/issues/new?template=report.yml).
- **Title, logo and text:** they come from your integration. To change them, publish a new version.
- **If you rename the repository or move the folder:** [tell us](https://github.com/crewlet/hublet/issues/new?template=report.yml). The next version gets another address, and we only look at the old one.
- **If you stop looking after it:** [tell us](https://github.com/crewlet/hublet/issues/new?template=report.yml), so its page can say so or go away.

## Something else

| You want to | Go to |
|---|---|
| Report an integration that breaks the rules | [Report form](https://github.com/crewlet/hublet/issues/new?template=report.yml) |
| Report a vulnerability | [Private form](https://github.com/crewlet/hublet/security/advisories/new) |
| Get help with a listed integration | Its page on the [Hub](https://hub.crewlet.com/browse), then **Report a problem** |
| Change the website or the checks | [Contributing](CONTRIBUTING.md) |

## License

[Elastic License 2.0](LICENSE), like the engine. Each listed integration has a license of its own.
