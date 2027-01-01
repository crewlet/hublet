#!/usr/bin/env bash
# What .github/actions/publish runs in an author's repository: publishes the integration in $FOLDER.
#
# Nobody is asked for the package's address. It follows from the repository and the folder, by the same rule as
# packageOf in lib/registry.mjs, which is how the form finds the package.
set -euo pipefail

fail() { echo "::error::$1"; exit 1; }

here=$(cd "$(dirname "$0")" && pwd)
folder=${FOLDER:-}
while [[ $folder == ./* || $folder == /* ]]; do folder=${folder#.}; folder=${folder#/}; done
while [[ $folder == */ ]]; do folder=${folder%/}; done
[ "$folder" != . ] || folder=

cd "$GITHUB_WORKSPACE/$folder" 2> /dev/null || fail "There is no folder \"$folder\" in this repository."
[ -f module.yaml ] || fail "There is no module.yaml in ${folder:-the top folder of this repository}. Say where it is with \"folder\"."

address=ghcr.io/$(tr '[:upper:]' '[:lower:]' <<< "$GITHUB_REPOSITORY${folder:+/${folder##*/}}")
if [ "${GITHUB_REF_TYPE:-}" = tag ]; then
  # v1.0.0, or translate-v1.0.0 where a repository has several integrations.
  version=$(sed -nE 's/^(.*-)?v?([0-9]+\.[0-9]+\.[0-9]+(-.+)?)$/\2/p' <<< "$GITHUB_REF_NAME")
  [ -n "$version" ] || fail "The tag $GITHUB_REF_NAME has no version. Use three numbers, such as v1.0.0."
  written=$(sed -nE "s/^version:[[:space:]]*[\"']?([^\"'#[:space:]]+).*/\1/p" module.yaml)
  [ "${written:-$version}" = "$version" ] || fail "The tag says $version and module.yaml says $written. Both have to be the same."
  address+=:$version
fi

set -- module push . "$address"
[ "${CHECK:-}" != true ] || set -- "$@" -check
"$here/crewlet.sh" "$@"
