#!/usr/bin/env bash
# What a job has to look at after the commits since $1, as its outputs: `sdk` is
# true or false, `touched` lists the modules those commits change, as JSON, and `modules`
# the ones to check.
#
# A change to the checks themselves, or no $1, checks everything. It touches no module.
set -euo pipefail

# Git quotes a path with special characters, unless it ends each with a zero.
lines() { tr '\n\0' ' \n'; }

# Nothing but folders with a module's name, so that no change hides from the lines below.
wrong=$(git ls-files -s -z -- modules | lines | awk -F'\t' '$1 !~ /^100/ || $2 !~ /^modules\/[a-z][a-z0-9_]*\// { print $2 }')
if [ -n "$wrong" ]; then
  echo "::error::modules/ may only hold folders with a module's name, and no links."
  echo "$wrong"
  exit 1
fi

files=
if [ -n "${1:-}" ]; then
  files=$(git diff --name-only --no-renames -z "$1" HEAD | lines)
fi

# The modules among the files on standard input. One that is gone has nothing to check.
modules() {
  sed -n 's|^modules/\([^/]*\)/.*|\1|p' | sort -u | while read -r name; do
    if [ -d "modules/$name" ]; then echo "$name"; fi
  done | jq -Rnc '[inputs]'
}

touched=$(modules <<<"$files")
if [ -z "${1:-}" ] || grep -qE '^(\.github/workflows/ci\.yml|\.golangci\.yml|scripts/(changed|crewlet|lint)\.sh)$' <<<"$files"; then
  files=$(git ls-files -z | lines)
fi

under() { if grep -q "^$1/" <<<"$files"; then echo true; else echo false; fi; }

{
  echo "sdk=$(under sdk)"
  echo "touched=$touched"
  echo "modules=$(modules <<<"$files")"
} | tee -a "${GITHUB_OUTPUT:-/dev/null}"
