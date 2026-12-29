# Reaction counter

Counts how often a typed team combo causes elemental reactions, and which hits
Vaporize, Melt, Spread or Aggravate. It plays the combo a few times in
[gcsim](https://github.com/genshinsim/gcsim) and reports what happened. META
works out the damage with its own formulas.

The result is `apps/frontend/assets/gcsim/reactions.wasm.gz`. `src/combos/simConfig.ts`
writes the combo in gcsim's language, `src/combos/reactions.ts` runs it.

## License

gcsim is under the GNU Affero General Public License since 2026-09-19, and so
are this folder and the files in `apps/frontend/assets/gcsim` (`worker.js`, which
only starts it, is MIT like the rest of META). The license asks to offer the
source to everyone who uses it. So `source.tar.gz` lies next to the program,
and the Experimental page and Help link to it. **Never publish one without the
other:** `build.sh` makes both, from the same files.

The counter runs in its own worker and only gets a text and gives one back, so
META counts it as a separate program and keeps its MIT license.

## Build it again

```sh
git clone https://github.com/genshinsim/gcsim && cd gcsim
git checkout f9fe5f2da
mkdir cmd/reactions && cp <here>/*.go cmd/reactions/
git apply <here>/changes.patch
rm pkg/simulation/imports.artifact.dm.go
# leave only the weapons of simConfig.ts in pkg/simulation/imports.weapon.dm.go
# and nothing in pkg/simulation/imports.go, which makes the file smaller
<here>/build.sh .
```

`changes.patch` holds eight whole characters that gcsim lacks. `SOURCE.md` says
where they come from. The ones in `estimatedTimings` (`simConfig.ts`) have
animation frames that are not, or only partly, checked against a recording, and
the page says so. Take a name out once a 60 FPS clip confirms the frames.

It needs Go 1.27. `source.tar.gz` holds all of this ready to build as well.
After a new build raise `simVersion` in `src/combos/reactions.ts`. After changes
outside `cmd/reactions` write `changes.patch` again and name them in `SOURCE.md`.

`go build ./cmd/reactions` makes a command line version:
`reactions <rotations> <runs> < config`. With a third argument it also lists
every kind of attack, with its multiplier.

## Vaporize, Melt, Spread and Aggravate

- gcsim marks every hit that reacts. `src/combos/simHits.json` says which hit of
  META each of its attacks is. It was made by comparing the multipliers of
  both, and corrected by hand. A new character needs an entry there. Without
  one, a hit gets the average of its talent.
- META uses the share of an attack that reacts, not the number, because it
  counts the hits itself.
- A few frames can decide whether a hit Melts, and guides tell players to time
  them. So when the team can do either (`let pause` in the config), every
  rotation is played with seven different pauses of up to 0.8 s before the first
  attack of a turn, and the best one counts. For Mavuika with Citlali this gives
  the numbers in KeqingMains' guide.
- Spread and Aggravate need no such timing. The Quicken Aura lasts for seconds.

## The timeline for Auto

`reactions <rotations> 1 timeline '<who> <kind> <name>'… < config` lists what
happened in one run: actions, damage, reactions, healing, shields, and when the
named buffs were active (`timeline.go`). The Auto button (`src/auto`) reads it to
tell which conditions a combo fulfils. `src/auto/rules.ts` explains the rules, and
every condition of META needs one in `characterRules.ts` or `gearRules.ts`. A test
names the ones that are missing. The rules use gcsim's names of statuses, so
after an update of gcsim check that they still exist.

## What differs from gcsim

- Cooldowns and stamina never stop a move, because the player typed it, and
  everyone stays healthy (`count.go`).
- The changes in `SOURCE.md`.
