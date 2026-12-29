#!/usr/bin/env bash
# Builds the reaction counter of the Experimental page, see README.md.
# Usage: build.sh <gcsim checkout with our changes>
#
# Writes to apps/frontend/assets/gcsim:
#   reactions.wasm.gz  the program
#   source.tar.gz      everything it was built from, as gcsim's license asks
#   LICENSE.txt        the licenses of all of it
set -euo pipefail
gcsim=$(realpath "$1")
here=$(dirname "$(realpath "$0")")
out=$(realpath "$here/../../../../apps/frontend/assets/gcsim")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export GOOS=js GOARCH=wasm
source="$work/gcsim-meta"
mkdir "$source"

# Only the parts that end up in the program
cd "$gcsim"
cp go.mod go.sum LICENSE LICENSE-MIT "$source/"
module=$(go list -m)
{ go list -deps ./cmd/reactions; GOOS=linux GOARCH=amd64 go list -deps ./cmd/reactions; } |
  grep "^$module" | sort -u | while read -r package; do
  dir=${package#"$module"/}
  mkdir -p "$source/$dir"
  find "$dir" -maxdepth 1 -type f ! -name '*_test.go' -exec cp {} "$source/$dir/" \;
done
cp "$here/SOURCE.md" "$source/README.md"

cd "$source"
GOFLAGS=-mod=mod go mod vendor
go build -mod=vendor -trimpath -buildvcs=false -gcflags=all=-l -ldflags="-s -w" \
  -o "$work/reactions.wasm" ./cmd/reactions
gzip -9 -n -c "$work/reactions.wasm" >"$out/reactions.wasm.gz"
cp "$(go env GOROOT)/lib/wasm/wasm_exec.js" "$out/"
cd "$work"
tar --sort=name --mtime=2026-01-01 --owner=0 --group=0 --numeric-owner -cf - gcsim-meta |
  gzip -9 -n >"$out/source.tar.gz"

{
  cat <<'TEXT'
reactions.wasm.gz is a changed version of gcsim, https://github.com/genshinsim/gcsim.
It counts elemental reactions for the Experimental page of META.

Copyright (c) 2021 The gcsim contributors
Copyright (c) 2026 META, for the changes

It is free software under the GNU Affero General Public License, version 3 or
later, and comes without any warranty. The license follows below. The complete
source code, with a note on what was changed, is in source.tar.gz next to this
file.

The rest of META is a separate program under its own license, see /LICENSE.txt.

TEXT
  cat "$source/LICENSE"
  printf '\n\n---- gcsim up to v2.47.2 ----\n\n'
  cat "$source/LICENSE-MIT"
  printf '\n\n---- Go, wasm_exec.js and the runtime inside reactions.wasm.gz ----\n\n'
  cat "$(go env GOROOT)/LICENSE"
  cd "$source/vendor"
  find . -name 'LICENSE*' | sort | while read -r file; do
    grep -q "^$(dirname "${file#./}")" modules.txt || grep -q "$(dirname "${file#./}")" modules.txt || continue
    printf '\n\n---- %s ----\n\n' "$(dirname "${file#./}")"
    cat "$file"
  done
} >"$out/LICENSE.txt"
ls -la "$out"
