# Crewlet Hub: project conventions

The engine's own conventions are in its [`CLAUDE.md`](https://github.com/crewlet/crewlet/blob/main/CLAUDE.md), and where this file says nothing, they hold.

- **This is a public repository.** Never commit a secret, a private host or a customer's name, in code, recordings or commit messages. Use `${VAR}` and `example.com`.
- **What comes from a package is data.** A job that reads it may change nothing, and a job that may write never opens a package. The job that signs the list opens none either. Never put such data into a workflow's `run` line, and never use `pull_request_target`.
- **A module stands alone.** Its folder imports a released SDK and nothing else from this repository. A shortcut that only our modules can take is a defect, because it hides what other authors run into.
- **Two licenses.** `sdk/` has the Apache License 2.0, and everything else the Elastic License 2.0. Never move code from outside `sdk/` into it without asking.
- **Every action is pinned by its commit**, and every job names the permissions it needs.
- **`README.md`, `CONTRIBUTING.md` and `SECURITY.md` are canonical for process**, and this file may not contradict them.
- **Commits** are `type(scope): summary`, signed off, and 72 characters at most in the subject.
- **Write concisely.** Each thing once, in the fewest plain words that keep it exact.
