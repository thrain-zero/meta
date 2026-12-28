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
- `typedCombos.ts` keeps the combos by team in the browser (`experimental_combos_<database>`), with the player's corrections, and turns them into goals for `trialDatabase`.
