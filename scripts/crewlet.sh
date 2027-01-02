#!/bin/sh
# The engine's `crewlet` command in a container that can read this folder and change nothing.
#
# It comes from the engine's main branch and isn't pinned: the package format still moves with it, and no release
# has this command yet. CREWLET_PULL=missing keeps the image that is already here. Whoever publishes signs in with
# the two registry variables, and the third is the key that a list is signed with. What isn't set, the container doesn't have.
#
# /tmp is a volume of the container's own, gone when it ends: it holds every program compiled, too much for memory.
exec docker run --rm --pull="${CREWLET_PULL:-always}" --user "$(id -u):$(id -g)" \
  --cap-drop=ALL --security-opt=no-new-privileges --read-only --volume /tmp \
  --env CREWLET_REGISTRY_USER --env CREWLET_REGISTRY_TOKEN --env CREWLET_CATALOG_SIGNING_KEY \
  --volume "$PWD:$PWD:ro" --workdir "$PWD" ghcr.io/crewlet/crewlet:main "$@"
