#!/bin/sh
# Opt-in only. Build from a trusted install, never from the worktree under review.
set -eu
here="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
inc="${NODE_INCLUDE:-$(dirname "$(command -v node)")/../include/node}"
test -f "$inc/node_api.h"
dest="$here/../../skills/fmp/scripts/repository.node"
tmp="$(mktemp -d "$here/build-XXXXXXXX")"
trap 'rm -f "$tmp/repository.node";rmdir "$tmp"' EXIT
pkg-config --atleast-version=1.8 libgit2
case "$(uname -s)" in
 Darwin) set -- -bundle -undefined dynamic_lookup;;
 Linux) set -- -shared -fPIC;;
 *) echo 'Keep using the default Git backend on this platform.' >&2;exit 1;;
esac
cc -O2 -Wall -Wextra -Werror "$@" -I"$inc" $(pkg-config --cflags libgit2) "$here/repository.c" -o "$tmp/repository.node" $(pkg-config --libs libgit2)
mv "$tmp/repository.node" "$dest"
