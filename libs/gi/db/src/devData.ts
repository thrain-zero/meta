import {
  type ArtifactSetKey,
  type ArtifactSlotKey,
  allArtifactSetKeys,
  allArtifactSlotKeys,
  allWeaponKeys,
  artMaxLevel,
  type CharacterKey,
  charKeyToLocCharKey,
  validateWeaponLevelAsc,
  type WeaponKey,
} from '@genshin-optimizer/gi/consts'
import type { IArtifact, IWeapon } from '@genshin-optimizer/gi/good'
import { allStats, getWeaponStat } from '@genshin-optimizer/gi/stats'
import { randomizeArtifact } from '@genshin-optimizer/gi/util'
import type { ArtCharDatabase } from './Database'

const DEV_ART_COUNT = 1000
const DEV_ART_RARITY = 5
const DEV_ART_LEVEL = artMaxLevel[DEV_ART_RARITY]

const fiveStarArtSets = allArtifactSetKeys.filter((key) => {
  if (key.startsWith('Prayers')) return false
  return allStats.art.data[key].rarities.includes(DEV_ART_RARITY)
})

const fiveStarWeaponKeys = allWeaponKeys.filter(
  (key) => getWeaponStat(key).rarity === DEV_ART_RARITY
)

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!
}

export function randomDevArtifact(slotKey?: ArtifactSlotKey): IArtifact {
  const sets = slotKey
    ? fiveStarArtSets.filter((key) =>
        allStats.art.data[key].slots.includes(slotKey)
      )
    : fiveStarArtSets
  return randomizeArtifact({
    setKey: pickRandom(sets),
    rarity: DEV_ART_RARITY,
    level: DEV_ART_LEVEL,
    slotKey,
  })
}

export function maxedDevWeapon(key: WeaponKey): IWeapon {
  const { level, ascension } = validateWeaponLevelAsc(
    90,
    6,
    getWeaponStat(key).rarity
  )
  return {
    key,
    level,
    ascension,
    refinement: 5,
    location: '',
    lock: false,
  }
}

export function addDevData(database: ArtCharDatabase): {
  artsAdded: number
  weaponsAdded: number
} {
  const artsBefore = database.arts.values.length
  for (let i = 0; i < DEV_ART_COUNT; i++) {
    database.arts.new(randomDevArtifact())
  }
  const artsAdded = database.arts.values.length - artsBefore

  let weaponsAdded = 0
  for (const key of fiveStarWeaponKeys) {
    database.weapons.new(maxedDevWeapon(key))
    weaponsAdded++
  }

  database.toExtraLocalDB()
  return { artsAdded, weaponsAdded }
}

export const sampleInventoryName = 'Sample inventory'

const sampleRoster: Array<[CharacterKey, WeaponKey]> = [
  ['HuTao', 'StaffOfHoma'],
  ['RaidenShogun', 'EngulfingLightning'],
  ['Neuvillette', 'TomeOfTheEternalFlow'],
  ['Arlecchino', 'CrimsonMoonsSemblance'],
  ['Furina', 'SplendorOfTranquilWaters'],
  ['Nahida', 'AThousandFloatingDreams'],
  ['KaedeharaKazuha', 'FreedomSworn'],
  ['Yelan', 'AquaSimulacra'],
  ['Bennett', 'TheAlleyFlash'],
  ['Xingqiu', 'SacrificialSword'],
  ['Xiangling', 'TheCatch'],
  ['Fischl', 'TheStringless'],
]
const sampleArtSets: ArtifactSetKey[] = [
  'CrimsonWitchOfFlames',
  'EmblemOfSeveredFate',
  'MarechausseeHunter',
  'FragmentOfHarmonicWhimsy',
  'GoldenTroupe',
  'DeepwoodMemories',
  'ViridescentVenerer',
  'NoblesseOblige',
]

/**
 * A small believable inventory so that first-time players can try the site
 * before exporting anything from the game.
 */
export function addSampleData(database: ArtCharDatabase) {
  for (const [key, weaponKey] of sampleRoster) {
    database.chars.set(key, {
      key,
      level: 90,
      ascension: 6,
      constellation: 0,
      talent: { auto: 9, skill: 9, burst: 9 },
    })
    const weapon = maxedDevWeapon(weaponKey)
    const five = getWeaponStat(weaponKey).rarity === 5
    database.weapons.new({
      ...weapon,
      refinement: five ? 1 : 5,
      location: charKeyToLocCharKey(key),
    })
  }
  for (const setKey of sampleArtSets)
    for (const slotKey of allArtifactSlotKeys)
      for (let i = 0; i < 9; i++)
        database.arts.new(
          randomizeArtifact({ setKey, slotKey, rarity: 5, level: 20 })
        )
  database.dbMeta.set({ name: sampleInventoryName })
  database.toExtraLocalDB()
}
