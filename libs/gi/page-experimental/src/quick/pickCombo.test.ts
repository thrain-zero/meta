import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { selectableCharacterKeys } from '@genshin-optimizer/gi/consts'
import { characterFinder, readCombo } from '../combos/notation'
import type { TeamCombo } from '../combos/teamCombos'
import teamCombosJson from '../combos/teamCombos.json'
import { understandCombo } from '../combos/typedCombos'
import {
  fitsConstellations,
  mainOf,
  pickCombos,
  simpleCombo,
} from './pickCombo'
import { groupMoves } from './words'

const teamCombos = teamCombosJson as TeamCombo[]
const nameOf = (key: CharacterKey) => key.replace(/([a-z])([A-Z])/g, '$1 $2')
const names = selectableCharacterKeys.map((key) => [key, nameOf(key)] as const)
const find = characterFinder(names, [])
const at = (constellation: number, ...team: CharacterKey[]) =>
  team.map((key) => ({ key, constellation }))

describe('the combo META picks', () => {
  it('is a popular one if there is one for the team', () => {
    const [combo] = pickCombos(
      teamCombos,
      at(0, 'Shenhe', 'Furina', 'Skirk', 'Escoffier'),
      find
    )
    expect(combo.popular?.source).toMatch(/KQM/)
    expect(combo.main).toBe('Skirk')
  })
  it('fits the constellations of the team', () => {
    const fits = (name: string, constellation: number) =>
      fitsConstellations(
        name,
        at(constellation, 'Kaeya', 'Kachina', 'Faruzan', 'KujouSara'),
        find
      )
    for (const [name, from, to] of [
      ['Arlecchino on the field (C6 Kaeya)', 6, 6],
      ['Mavuika on the field (C0–C5 Kaeya)', 0, 5],
      ['Arlecchino on the field (Kachina C2+)', 2, 6],
      ['Flins on the field (C2+ Sara)', 2, 6],
      ['Venti on the field (Pre-C6 Faruzan + Fischl)', 0, 5],
      ['Wanderer on the field', 0, 6],
    ] as const)
      for (let c = 0; c <= 6; c++)
        expect([name, c, fits(name, c)]).toEqual([
          name,
          c,
          c >= from && c <= to,
        ])
  })
  // Everybody with three others, and alone
  it.each(selectableCharacterKeys)('can be played with %s', (key) => {
    const i = selectableCharacterKeys.indexOf(key)
    const others = [17, 41, 83].map(
      (step) =>
        selectableCharacterKeys[(i + step) % selectableCharacterKeys.length]
    )
    for (const team of [[key, ...others], [...others, key], [key]])
      for (const plain of [false, true]) {
        const { text, main } = simpleCombo(
          teamCombos,
          team,
          find,
          nameOf,
          plain
        )
        const inTeam = characterFinder(names, team)
        const turns = readCombo(text, inTeam)
        expect(turns.flatMap(({ unknown }) => unknown)).toEqual([])
        expect(new Set(turns.map(({ character }) => character))).toEqual(
          new Set(team)
        )
        expect(team).toContain(main)
        const { members } = understandCombo(
          { id: '1', text, seconds: 20 },
          at(0, ...team),
          inTeam
        )
        expect(members.flatMap(({ noHits }) => noHits)).toEqual([])
      }
  })
  it('knows who is on the field in the popular ones', () => {
    const named = teamCombos.flatMap(({ name, combo }) => {
      const main = find(name.match(/^(.+?) on the field/)?.[1] ?? '')
      return main ? [mainOf(readCombo(combo, find)) === main] : []
    })
    expect(named.filter(Boolean).length / named.length).toBeGreaterThan(0.95)
  })
})

it('puts moves together that are done again and again', () => {
  const groups = (moves: string) =>
    groupMoves(readCombo(`Skirk ${moves}`, find)[0].moves).map(
      ({ moves, times }) => [moves.length, times]
    )
  expect(groups('E Q')).toEqual([
    [1, 1],
    [1, 1],
  ])
  expect(groups('E 5[N3D] N3')).toEqual([
    [1, 1],
    [1, 6],
  ])
  expect(groups('E 3[N2 C] Q')).toEqual([
    [1, 1],
    [2, 3],
    [1, 1],
  ])
})
