# Crewlet Hub

Find integrations for your [Crewlet](https://github.com/crewlet/crewlet) agents on **[hub.crewlet.com](https://hub.crewlet.com)**, or publish your own.

**[Submit your integration](https://github.com/crewlet/hublet/issues/new?template=integration.yml)** · [Publishing guide](https://hub.crewlet.com/publish) · [Rules](RULES.md)

Your source and your package stay in your own GitHub account. This repository only says where each package is.

## Submit your integration

You need a GitHub account and [Docker](https://docs.docker.com/get-started/get-docker/). If your package is published already, go to [step 4](#4-send-the-form).

### 1. Write it

An integration is a folder in a public GitHub repository, with these files:

| File | What goes in it |
|---|---|
| `module.yaml` | What the app needs, which events trigger agents, and what agents can do |
| `README.md` | What agents can do, how to set it up, and what it can't do |
| `LICENSE` | Any license you like |
| `logo.svg` | One logo, up to 256 KiB, that loads nothing from elsewhere |

The [publishing guide](https://hub.crewlet.com/publish#write) has a complete `module.yaml` to start from. You only need to write a program for things that file can't describe.

### 2. Check it

Run this in the folder:

```sh
docker run --rm --pull=always -u "$(id -u):$(id -g)" -v "$PWD:/module" -w /module \
  ghcr.io/crewlet/crewlet:main module pack .
```

You get one packed file, or a list of everything to fix.

### 3. Publish it

Create a [classic token](https://github.com/settings/tokens/new?scopes=write:packages) with the `write:packages` scope. GitHub doesn't accept fine-grained tokens for packages. Then run this in the folder, with your own names instead of `acme`:

```sh
export CREWLET_REGISTRY_USER=acme
export CREWLET_REGISTRY_TOKEN=your-token

docker run --rm -e CREWLET_REGISTRY_USER -e CREWLET_REGISTRY_TOKEN -v "$PWD:/module" -w /module \
  ghcr.io/crewlet/crewlet:main module push . ghcr.io/acme/crewlet-translate
```

GitHub keeps a new package private. Open it on GitHub and choose **Package settings > Change visibility > Public**. You can't make it private again after that.

### 4. Send the form

**[Open the form](https://github.com/crewlet/hublet/issues/new?template=integration.yml)** and fill in:

| Field | Example |
|---|---|
| Package address, without a version | `ghcr.io/acme/crewlet-translate` |
| Source repository, in the same GitHub account | `acme/crewlet-translate` |
| Folder, only if `module.yaml` isn't at the top of the repository | `integrations/translate` |

Send it once for each integration, and read the [rules](RULES.md) first.

If the package belongs to an organization, [make your membership public](https://docs.github.com/en/account-and-profile/how-tos/organization-membership/publicizing-or-hiding-organization-membership), so we can see that you're part of it.

### 5. Wait for the answer

1. An automatic check reads your package and answers in the issue within a few minutes.
2. If everything is fine, it opens a pull request for you.
3. One of us compares it with the [rules](RULES.md) and merges it. A few minutes later, your integration is on the Hub.

## If the check finds a problem

The answer in the issue says what's wrong. Fix it, then edit the issue, and the check runs again.

| What's wrong | What to do |
|---|---|
| The package can't be read | Make it public, and publish it with `module push` as in [step 3](#3-publish-it) |
| There is no public repository | Make the source repository public, and check its name in the form |
| The package and the repository belong to different accounts | Move one of them, so both are in the same GitHub account |
| There is no finished version | Use three numbers for `version` in `module.yaml`, such as `1.0.0` |
| The name isn't allowed | Use small letters, digits and single underscores for `name` in `module.yaml`, and 40 characters at most |
| The logo isn't allowed | Remove scripts from `logo.svg`, and anything it loads from elsewhere |
| Crewlet can't use the package yet | Fix what the answer lists |

A published version can't change. If you have to fix something in the package, raise `version` and publish it again.

## After it's listed

- **New versions:** publish them the same way. We look for them every hour, so you don't have to send anything.
- **Title, logo and text:** they come from your package. To change them, publish a new version.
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
