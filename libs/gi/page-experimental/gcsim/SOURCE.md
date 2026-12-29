# META's reaction counter

A changed version of [gcsim](https://github.com/genshinsim/gcsim), commit
`f9fe5f2da` (after v2.52.1), under the GNU Affero General Public License,
version 3 or later (see `LICENSE`). Only the packages the program uses are in
here.

Changed by META since 2026-12-29:

- `cmd/reactions` is new. It plays a rotation a few times and reports the
  reactions and the hits, or a timeline of everything that happened
  (`timeline.go`).
- `pkg/simulation/imports*.go` leave out artifacts, statistics and most weapons.
- `internal/characters/linnea/aimed.go`: Linnea can do aimed shots. Their frames
  are the ones most bows share, not measured ones.
- Eight characters are new. Anastasya, Danica, Lohen, Mitya, Valeriy and Vesna
  were written for [KeqingMains' simulator](https://github.com/KQM-git/kqmsim)
  and reworked in [Aqru/gcsim](https://github.com/Aqru/gcsim), Kachina and Nefer
  were written there. Both are gcsim under the same license. Taken from the
  branch `lab` of Aqru/gcsim: a8fcb147e, 11424248b, a1c20b516, 1f5127d41,
  96a0c87a7, b4ea04911, d817bfb7f, 9da9a3ba4, f58e55923 and efe6a9495, without
  their weapons and artifact sets. They also change `pkg/catalog`,
  `pkg/core/{attacks,construct,keys,player}`, `pkg/enemy`, `pkg/gcs/eval`,
  `pkg/reactable`, `pkg/shortcut` and `pkg/simulation/imports.character.dm.go`.
  The animation frames of the first six are estimates, apart from the ones below.
- Corrected after gameplay recordings at 60 FPS: when Ineffa's Birgitta attacks
  (`internal/characters/ineffa/{skill,burst}.go`), how fast Columbina gathers
  Gravity (`internal/characters/columbina/skill.go`), Anastasya's held Skill,
  her Burst after it and her first three attacks in the Blessing of Honor
  (`internal/characters/anastasya/{attack,burst,skill}.go`), and the pulses of
  Mitya's Skill (`internal/characters/mitya/skill.go`).
- Corrected after the game's text: Flins's Charged Attack in his Skill uses the
  Skill's level (`internal/characters/flins/charge.go`), and the buff of
  Sacrificer's Staff lasts 6 s.
- `internal/characters/{albedo,klee,venti}`: they count as Hexerei characters for
  the others. What the Hexerei upgrade changes about themselves is not in here.
- `internal/characters/anastasya/anastasya.go`: `.anastasya.sealed` and
  `.anastasya.doom` tell a rotation whom she has sealed and can free.
- `internal/characters/lohen/charge.go`: his Charged Attack hits an enemy right in
  front of him. The area was behind it.

Build it with Go 1.27:

```sh
GOOS=js GOARCH=wasm go build -mod=vendor -trimpath -buildvcs=false -gcflags=all=-l -ldflags="-s -w" -o reactions.wasm ./cmd/reactions
```

Without `GOOS` and `GOARCH` you get a command line program:
`reactions <rotations> <runs> < config`.
