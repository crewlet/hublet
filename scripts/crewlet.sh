#!/bin/sh
# The engine's `crewlet` command in a container that can read this folder and change nothing.
#
# It comes from the engine's main branch and isn't pinned: the package format still moves with it, and no release
# has this command yet. CREWLET_PULL=missing keeps the image that is already here. Whoever publishes signs in with
# the two variables, and without them the container has none.
exec docker run --rm --pull="${CREWLET_PULL:-always}" --user "$(id -u):$(id -g)" \
  --cap-drop=ALL --security-opt=no-new-privileges --read-only --tmpfs /tmp \
  --env CREWLET_REGISTRY_USER --env CREWLET_REGISTRY_TOKEN \
  --volume "$PWD:$PWD:ro" --workdir "$PWD" ghcr.io/crewlet/crewlet:main "$@"
