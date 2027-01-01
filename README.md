# Crewlet Hub

The list of integrations for [Crewlet](https://github.com/crewlet/crewlet), and the website that shows it: [hub.crewlet.com](https://hub.crewlet.com).

## List your integration

1. **Publish it.** [Publish an integration](https://hub.crewlet.com/publish) goes from an empty folder to a public package on `ghcr.io`.
2. **[Send the form](https://github.com/crewlet/hublet/issues/new?template=integration.yml)** with the package's address. Send it once for each integration.
3. **Wait for the answer.** A check reads your package and answers in the issue within a few minutes. If something is wrong, fix it and edit the issue.
4. **One of us looks at it** and merges the pull request. Then it's on the Hub.

You don't have to tell us about new versions. We look for them every hour.

Read the [rules](RULES.md) first. The package stays in your GitHub account, and so does the source.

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
| Somebody sends the form | `submission` reads the package, then opens a pull request | One of us |
| An author publishes a version | `new versions` finds it within an hour and opens a pull request | One of us |
| A pull request opens or changes | `ci` reads each new version the way Crewlet does, and builds the website. If a workflow opened it, one of us starts that with **Approve workflows to run** | The checks |
| A listing or the website changes on `main` | `deploy` builds the website and puts it online | Nobody |

Crewlet's engine doesn't read this list yet. It offers what is in [crewlet/integrations](https://github.com/crewlet/integrations/tree/main/store). You can install everything else by its address.

## License

[Elastic License 2.0](LICENSE), like the engine. Each listed integration has a license of its own.
