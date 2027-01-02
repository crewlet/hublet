#!/bin/sh
# Checks the linter's settings, then runs golangci-lint v2.16.0 on the Go module in the folder $1, in a container that
# can read this repository and change nothing. The image is pinned by its digest. Nothing proposes a newer one, so look
# for it now and then.
exec docker run --rm --user "$(id -u):$(id -g)" --cap-drop=ALL --security-opt=no-new-privileges --read-only --volume /tmp \
  --env HOME=/tmp --env GOPATH=/tmp/go --env GOCACHE=/tmp/go-build --env GOLANGCI_LINT_CACHE=/tmp/golangci-lint --env GOWORK=off \
  --volume "$PWD:$PWD:ro" --workdir "$PWD/$1" \
  golangci/golangci-lint@sha256:8e228091f8898f4c47250baee41ec2a45efe3a4e8d34872a3d041b05ce86ff93 \
  sh -c 'golangci-lint config verify && golangci-lint run'
