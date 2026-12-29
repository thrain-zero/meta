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

### Reactions

The damage of reactions themselves (Swirl, Hyperbloom, Lunar-Charged...) is
part of a combo as hits with the path `['reaction', name]`.

- `reactions.ts` lets a worker play the combo in gcsim (`gcsim/README.md`), and
  only takes the counts and owners from it. The damage is META's.
- It also says which part of each hit Vaporizes, Melts, Spreads or Aggravates.
  `simHits.json` translates the simulator's attacks into META's hits, see
  `gcsim/README.md`. The player can enter other numbers.
- The counts are kept with the combo, with an id of what was simulated. After a
  change of the combo, team, constellations or time they no longer count, and
  `useCountReactions` asks again.
- Everyone in the team must be known to the simulator, or no reaction is
  counted, because one missing element changes all of them. The page says who.
- Lunar and Stellar reactions are shared: 60% of the strongest member's own
  damage, 30% of the second's, 5% of the others'.
- Left out: effects of weapons and artifacts that react, and Burgeon that
  Burning sets off for a Dendro character, which META has no damage for. Swirls
  that Vaporize or Melt themselves count as normal ones.

### Constraints

`MemberConstraints.tsx` lets the player set the least a stat should be, or
choose "Max" for one stat. Limits are the `statFilters` of the trial database.
"Max" (`max` in its state) takes the place of the member's goal on this page,
also in "Optimize the team", until the player chooses another goal.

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

## Auto

`src/auto` ticks the conditions that a typed combo fulfils. `conditions.ts` finds everything the team can tick, the simulator plays the combo (see `gcsim/README.md`), and `rules.ts` decides with one line per condition from `characterRules.ts` and `gearRules.ts`. A condition is on when it covers at least half of the damage it can boost. What a combo can't show, such as someone's HP, has an `ask:` rule and stays with the player. `auto.ts` ticks the boxes and makes the warnings. A new condition needs a rule, or a test fails.

## Guide for new players

`Guide.tsx` is the page at `/guide`, linked from the banner on Home: four steps
to a first build. Its "lite version" is the quick team window below.

## Quick team

`src/quick` is the small window behind "New team", the team cards and "Edit in
one window": four members with their weapon and sets, and "Auto optimize".
`pickCombo.ts` chooses the combo: a popular one for exactly this team, or a
simple one made of what its members do in the popular combos of other teams.
The player's own combo comes first. `quickTeam.ts` then plays it, ticks the
conditions (Auto) and runs the team optimize. Nothing is equipped until the
player says so. The one who attacks the most is the on-field DPS, has the golden
slot, and moves to the first place, because active character buffs go there.
