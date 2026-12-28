# Experimental page

A copy of the Teams pages (`page-teams` and the Team tab of `page-team`), at `/experimental`, to try new things without touching the real ones.

- Its own code: the list of teams, the member tabs and everything on the Team tab (`src/TeamSetting`).
- Shared with `page-team`: what is behind a member's tab (Overview, Talents, Optimize and so on) and the loadout and build menus. Copy those here before changing them for this page only.
- Shared data: it shows and edits the player's own teams, the same ones as the Teams page.

## Ready-made combos

`src/combos` offers researched multi-targets on a member's Optimize tab, on this page only.

- `readyCombos.json` is the list. `target` is the same format as "Import Multi-Opt". The tests reject hits, reactions and stats that META doesn't know, because those would silently count as 0 or be dropped.
- `trialDatabase.ts` lays the combos over the player's database without saving them. The goal, limits, graph and builds found on this page are kept in their own browser storage (`experimental_<database>`), so the Teams and Optimize pages never see them. Everything else (gear, buffs, artifact filters) is shared.

## Typed combos

Players type what the team does ("Odette EE > Yae EEE > Tsaritsa hE Q N3D") on the Team tab or the list of teams.

- `notation.ts` reads the text: names, nicknames, moves, repeats. It knows nothing about hits.
- `moves.json` says which hits each move does, `moves.ts` explains the format and does the counting. The tests reject hits that META doesn't know. New characters work without an entry, but then their Skill and Burst are a guess, and the page says so.
- Hits from passives and constellations follow the ticked conditions. A boosted hit replaces the normal one as soon as META has damage for it (`!` and `&` in `moves.json`, looked up by `useComboMembers`).
- `typedCombos.ts` keeps the combos by team in the browser (`experimental_combos_<database>`), with the player's corrections, and turns them into goals for `trialDatabase`.
- `teamCombos.json` has popular combos by team (at most 3), from the rotations in KQM's quick guides. `own` marks the ones we put together from several guides, and the page says so. The tests reject a combo that META doesn't read in full.

## Team optimize

`src/teamOptimize` finds the best artifacts for all members together. Every
artifact goes to one member at most, and each member's own filters (sets, main
stats, locks, limits) count.

Trying every way to share the artifacts is impossible, so it works in two steps:

1. `libs/gi/solver/src/TeamSolver` searches with simulated annealing in several
   workers, with all members' artifacts at once.
2. The normal optimizer then tries every build of one member while the others
   keep theirs, until nobody improves.

The score is the summed damage of the typed combo. A member with "Stats only"
counts by percent: 1% more of the stat is worth 1% more team damage. Without a
combo, everyone's own goal from the Optimize tab counts by percent.
