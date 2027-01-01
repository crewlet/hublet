# Crewlet Hub: project conventions

The engine's own conventions are in its [`CLAUDE.md`](https://github.com/crewlet/crewlet/blob/main/CLAUDE.md), and where this file says nothing, they hold.

- **This is a public repository.** Never commit a secret, a private host or a customer's name.
- **What comes from a form or a package is data.** A job that reads it may change nothing, and a job that may write never opens a package. The one exception is `store`'s `publish` job: the engine's command reads every version and signs the list in one go. Never put it into a workflow's `run` line, and never use `pull_request_target`.
- **Every action is pinned by its commit**, and every job names the permissions it needs.
- **`README.md`, `CONTRIBUTING.md`, `RULES.md` and `SECURITY.md` are canonical for process**, and this file may not contradict them.
- **Commits** are `type(scope): summary`, signed off, and 72 characters at most in the subject.
- **Write concisely.** Each thing once, in the fewest plain words that keep it exact.
