import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allCharacterKeys } from '@genshin-optimizer/gi/consts'
import { allTableHits, characterDisplay, readTurns, watchedBy } from './moves'
import { characterFinder, readCombo } from './notation'

const find = characterFinder(
  allCharacterKeys.map((key) => [key, key.replace(/([a-z])([A-Z])/g, '$1 $2')]),
  []
)
const read = (
  text: string,
  {
    constellation = 0,
    seconds,
    active,
  }: { constellation?: number; seconds?: number; active?: string[] } = {}
) => {
  const turns = readCombo(text, find)
  const team = turns.flatMap(({ character }) => character ?? [])
  const character = team[0] as CharacterKey
  const { hits, noHits, guessed } = readTurns(
    character,
    turns.filter((turn) => turn.character === character),
    { team, constellation, seconds, active }
  )
  return {
    hits: Object.fromEntries(
      hits.map(({ path, count }) => [path.join('.'), count])
    ),
    noHits,
    guessed,
  }
}

describe('the table of moves', () => {
  it('only has hits that META knows', () => {
    const wrong = allTableHits().filter(({ character, match }) => {
      if (!allCharacterKeys.includes(character) || !match) return true
      const nodes = characterDisplay(character)[match[1]] ?? {}
      const names = match[2].includes('{ele}')
        ? ['pyro', 'hydro', 'electro', 'cryo'].map((element) =>
            match[2].replace('{ele}', element)
          )
        : [match[2]]
      return !names.every((name) => nodes[name])
    })
    expect(
      wrong.map(({ character, key, item }) => `${character} ${key}: ${item}`)
    ).toEqual([])
  })
  it('only looks at hits that META knows', () => {
    const wrong = allCharacterKeys.flatMap((character) =>
      watchedBy(character).filter((name) => {
        const [section, key] = name.split('.')
        return key && !characterDisplay(character)[section]?.[key]
      })
    )
    expect(wrong).toEqual([])
  })
  it('reads the basic moves of every character', () => {
    const problems = allCharacterKeys.flatMap((key) => {
      const { noHits } = readTurns(
        key,
        readCombo('X N1 C P E Q', () => key),
        { team: [key, 'Bennett'], constellation: 0 }
      )
      return noHits.length ? [`${key} ${noHits.join(' ')}`] : []
    })
    expect(problems).toEqual([])
  })
})

describe('readTurns', () => {
  it('counts normals, with the ones that hit twice', () => {
    expect(read('Alhaitham 2[N3]').hits).toEqual({
      'normal.0': 2,
      'normal.1': 2,
      'normal.2': 4,
    })
  })
  it('changes the moves in a state, until the character leaves', () => {
    expect(read('Skirk E N2 > Furina E > Skirk N1 C').hits).toEqual({
      'skill.0': 1,
      'skill.1': 1,
      'normal.0': 1,
      'charged.dmg': 2,
    })
  })
  it('knows the 1st, 2nd and 3rd cast', () => {
    expect(read('Diluc EEE').hits).toEqual({
      'skill.firstHit': 1,
      'skill.secondHit': 1,
      'skill.thirdHit': 1,
    })
  })
  it('counts half of a move in brackets, and less in a short rotation', () => {
    expect(read('Bennett (Q)').hits).toEqual({ 'burst.dmg': 0.5 })
    expect(read('Furina E', { seconds: 15 }).hits['skill.chevalDmg']).toBe(9)
    expect(read('Furina E').hits['skill.chevalDmg']).toBe(18)
  })
  it('looks at the constellation', () => {
    expect(read('Yae E').hits['skill.dmg3']).toBe(5)
    const c2 = read('Yae E', { constellation: 2 }).hits
    expect(c2['skill.dmg3']).toBeUndefined()
    expect(c2['skill.dmg4']).toBe(5)
  })
  it('knows the special ones', () => {
    // Five taps in a row are another attack
    expect(read('Linnea EEEEE').hits).toEqual({
      'skill.crushDmg': 1,
      'skill.pummelerDmg': 24,
    })
    expect(read('Linnea EE').hits['skill.hammerDmg']).toBe(5)
    // The form is chosen after the Burst
    expect(read('Durin Q E N1').hits['burst.decayDmg']).toBe(16)
    expect(read('Durin Q EE').hits['burst.whiteDmg']).toBe(20)
    // One kind of Lunar reaction at a time
    expect(read('Columbina E > Fischl E').hits).toMatchObject({
      'skill.lunarchargedDmg': 4,
      'skill.lunarbloomDmg': 0,
    })
    expect(read('Danica E > Yae E > Danica N1').hits).toMatchObject({
      'skill.protectDmg': 1,
    })
    expect(read('Hu Tao N5').hits['normal.5']).toBe(1)
  })
  it('counts the boosted hits instead when their condition is ticked', () => {
    const team = 'Yae EEE > Shenhe E'
    expect(read(team).hits).toMatchObject({ 'skill.dmg3': 15 })
    expect(read(team, { active: ['lockedPassive.dmg3'] }).hits).toMatchObject({
      'skill.dmg3': 15,
      'lockedPassive.dmg3': 9,
      'lockedPassive.dmg': 9,
      'passive1.stellarDmg': 3,
    })
    // Without Cryo there is no Superconduct, so only the longer duration
    expect(
      read('Yae E > Bennett E', { active: ['lockedPassive.dmg3'] }).hits
    ).toMatchObject({ 'skill.dmg3': 8, 'lockedPassive.dmg3': 0 })

    expect(read('Cyno Q E').hits).toMatchObject({ 'passive1.boltDmg': 3 })
    expect(
      read('Cyno Q E', { active: ['passive1.boltStellarDmg'] }).hits
    ).toEqual({ 'skill.riteDmg': 1, 'passive1.boltStellarDmg': 3 })
  })
  it('reads how many spins a Charged Attack has', () => {
    expect(read('Mavuika hE C8F').hits).toMatchObject({
      'skill.chargedCyclicDmg': 8,
      'skill.chargedFinalDmg': 1,
    })
    // One C is one spin on her motorcycle
    expect(read('Mavuika Q 6C').hits).toMatchObject({
      'skill.chargedCyclicDmg': 6,
      'skill.chargedFinalDmg': 0,
    })
    expect(read('Mavuika Q 6CA').hits).toEqual(read('Mavuika Q 6C').hits)
    expect(read('Mavuika Q 7[C2D]').hits).toMatchObject({
      'skill.chargedCyclicDmg': 14,
    })
    expect(read('Mavuika Q C6F').hits).toMatchObject({
      'skill.chargedCyclicDmg': 6,
      'skill.chargedFinalDmg': 1,
    })
    const short = read('Itto C2 D').hits
    expect(short).toMatchObject({ 'charged.akSlash': 2 })
    expect(short).not.toHaveProperty(['charged.akFinal'])
    expect(read('Diluc C5F').hits).toEqual({
      'charged.spinningDmg': 5,
      'charged.finalDmg': 1,
    })
    expect(read('Itto CF').hits).toEqual({
      'charged.akFinal': 1,
      'charged.sSlash': 0,
    })
    expect(read('Hu Tao C2')).toMatchObject({ hits: {}, noHits: ['C2'] })
  })
  it('counts hits that need teammates', () => {
    expect(read('Ineffa E > Furina E').hits['passive1.dmg']).toBe(10)
    expect(read('Ineffa E > Bennett E').hits['passive1.dmg']).toBe(0)
    expect(read('Fischl E > Nahida E').hits['passive2.dmg']).toBe(10)
    expect(read('Fischl E > Yae E').hits['passive2.dmg']).toBe(0)
    expect(read('Chasca E A > Furina E > Bennett E').hits).toMatchObject({
      'skill.shellDmg': 2.33,
      'skill.shiningShellDmg_hydro': 1.83,
    })
  })
  it('replaces only the first hit', () => {
    expect(read('Mualani E 3[N1]', { constellation: 1 }).hits).toMatchObject({
      'constellation1.surgingDmg': 1,
      'skill.surgingDmg': 2,
    })
    expect(read('Mualani E 3[N1]', { constellation: 6 }).hits).toEqual({
      'constellation1.surgingDmg': 3,
      'skill.basicDmg': 0,
    })
  })

  it('ends a lasting talent when it is used again', () => {
    const { hits } = read('Zhongli hE hE', { seconds: 30 })
    expect(hits).toEqual({
      ...hits,
      ...read('Zhongli hE', { seconds: 30 }).hits,
      'skill.holdDMG': 2,
      'skill.stele': 2,
    })
    // Three Sesshou Sakura, but not six
    const sakura = (text: string) =>
      read(text, { seconds: 14 }).hits['skill.dmg3']
    expect(sakura('Yae Miko E E E')).toBe(3 * sakura('Yae Miko E'))
    expect(sakura('Yae Miko E E E E E E')).toBe(sakura('Yae Miko E E E'))
  })

  it('looks at the team for what a talent does', () => {
    const chiori = (team: string) => read(`Chiori E E > ${team} E`).hits
    expect(chiori('Furina')['skill.turretDmg']).toBe(5)
    expect(chiori('Zhongli')['skill.turretDmg']).toBe(10)
    expect(chiori('Furina')['passive1.dollDmg']).toBe(2)
    const beats = (text: string) => read(text).hits['burst.beatDmg']
    expect(beats('Xilonen Q > Navia E > Furina E')).toBe(2)
    expect(beats('Xilonen Q > Bennett E > Furina E')).toBe(0)
  })
})
