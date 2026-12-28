# Reaction counter

Counts how often a typed team combo causes elemental reactions. It plays the
combo a few times in [gcsim](https://github.com/genshinsim/gcsim) and reports
the reactions and who owns them. META works out the damage with its own
formulas.

The result is `apps/frontend/assets/gcsim/reactions.wasm.gz`. `src/combos/simConfig.ts`
writes the combo in gcsim's language, `src/combos/reactions.ts` runs it.

**Use gcsim v2.47.2 only.** It is the last release under the MIT licence. Later
versions are under the AGPL.

## Build it again

```sh
git clone --branch v2.47.2 --depth 1 https://github.com/genshinsim/gcsim && cd gcsim
mkdir cmd/reactions && cp <here>/*.go cmd/reactions/
git apply <here>/stellar-swirl.patch
GOOS=js GOARCH=wasm go build -trimpath -gcflags=all=-l -ldflags="-s -w" -o reactions.wasm ./cmd/reactions
gzip -9 -n reactions.wasm
```

`wasm_exec.js` has to come from the same Go version (`$(go env GOROOT)/lib/wasm`,
1.27 now). To make the file smaller, `pkg/simulation/imports*.go` only import
the characters and the weapons in `simConfig.ts`, and no artifacts. After a new
build raise `simVersion` in `src/combos/reactions.ts`.

`go build ./cmd/reactions` makes a command line version:
`reactions <rotations> <runs> < config`.

## What differs from gcsim

- Cooldowns and stamina never stop a move, because the player typed it, and
  everyone stays healthy (`count.go`).
- Each Stellar Swirl adds one stack to the vortex. v2.47.2 adds more by mistake
  (`stellar-swirl.patch`).
