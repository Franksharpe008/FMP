#!/bin/sh
# Opt-in only. Build from a trusted install, never from the worktree under review.
set -eu
here="$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)"
inc="${NODE_INCLUDE:-$(dirname "$(command -v node)")/../include/node}"
test -f "$inc/node_api.h"
dest="$here/../../skills/fmp/scripts/repository.node"
tmp="$(mktemp -d "$here/build-XXXXXXXX")"
trap 'rm -f "$tmp/repository.node" "$tmp/reader.h" "$tmp/libreader.a";rmdir "$tmp"' EXIT
pkg-config --atleast-version=1.8 libgit2
case "$(uname -s)" in
 Darwin) set -- -bundle -undefined dynamic_lookup;;
 Linux) set -- -shared -fPIC;;
 *) echo 'Keep using the default Git backend on this platform.' >&2;exit 1;;
esac
(cd "$here/reader"; "${BLOOD:-blood}" build reader.plan --emit staticlib --dev --opt s --lto off --rt-prefix fmpread \
  --emit-header "$tmp/reader.h" -o "$tmp/libreader.a")
cc -I"$tmp" -O2 -Wall -Wextra -Werror "$@" -I"$inc" $(pkg-config --cflags libgit2) "$here/repository.c" "$tmp/libreader.a" -o "$tmp/repository.node" $(pkg-config --libs libgit2)
mv "$tmp/repository.node" "$dest"
