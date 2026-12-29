# META's reaction counter

A changed version of [gcsim](https://github.com/genshinsim/gcsim), commit
`f9fe5f2da` (after v2.52.1), under the GNU Affero General Public License,
version 3 or later (see `LICENSE`). Only the packages the program uses are in
here.

Changed by META since 2026-12-29:

- `cmd/reactions` is new. It plays a rotation a few times and reports the
  reactions and the hits.
- `pkg/simulation/imports*.go` leave out artifacts, statistics and most weapons.
- `internal/characters/linnea/aimed.go`: Linnea can do aimed shots. Their frames
  are the ones most bows share, not measured ones.

Build it with Go 1.27:

```sh
GOOS=js GOARCH=wasm go build -mod=vendor -trimpath -buildvcs=false -gcflags=all=-l -ldflags="-s -w" -o reactions.wasm ./cmd/reactions
```

Without `GOOS` and `GOARCH` you get a command line program:
`reactions <rotations> <runs> < config`.
