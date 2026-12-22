import type {
  AscensionKey,
  CharacterKey,
  MainStatKey,
  RefinementKey,
  SubstatKey,
} from '@genshin-optimizer/gi/consts'
import {
  allCharacterKeys,
  allWeaponKeys,
  charKeyToLocCharKey,
} from '@genshin-optimizer/gi/consts'
import {
  artifactIdMap,
  artifactSlotMap,
  characterIdMap,
  weaponIdMap,
} from '@genshin-optimizer/gi/dm/mapping'
import type {
  IArtifact,
  ICharacter,
  IWeapon,
} from '@genshin-optimizer/gi/schema'
import type { IGOOD } from '../schemas/good-format'

/** The parts of an Enka.Network profile response that are used here */
type EnkaEquip = {
  itemId: number
  weapon?: {
    level: number
    promoteLevel?: number
    affixMap?: Record<string, number>
  }
  reliquary?: { level: number; appendPropIdList?: number[] }
  flat?: {
    itemType?: string
    rankLevel?: number
    icon?: string
    setId?: number
    equipType?: string
    reliquaryMainstat?: { mainPropId: string; statValue: number }
    reliquarySubstats?: { appendPropId: string; statValue: number }[]
  }
}
type EnkaAvatar = {
  avatarId: number
  skillDepotId?: number
  talentIdList?: number[]
  propMap?: Record<string, { val?: string }>
  skillLevelMap?: Record<string, number>
  equipList?: EnkaEquip[]
}
export type EnkaProfile = {
  playerInfo?: { nickname?: string; level?: number }
  avatarInfoList?: EnkaAvatar[]
}

export type ProfileCharacter = {
  character: ICharacter
  weapon?: IWeapon
  artifacts: IArtifact[]
  /** false when the talent ids are not recognised, so levels are only a guess */
  talentsKnown: boolean
}
export type Profile = {
  nickname?: string
  level?: number
  /** which Traveler the player chose, when they are on the profile */
  gender?: 'M' | 'F'
  characters: ProfileCharacter[]
  /** ids from a newer game version that this site does not know yet */
  skipped: string[]
}

const propMap: Record<string, string> = {
  FIGHT_PROP_HP: 'hp',
  FIGHT_PROP_HP_PERCENT: 'hp_',
  FIGHT_PROP_ATTACK: 'atk',
  FIGHT_PROP_ATTACK_PERCENT: 'atk_',
  FIGHT_PROP_DEFENSE: 'def',
  FIGHT_PROP_DEFENSE_PERCENT: 'def_',
  FIGHT_PROP_ELEMENT_MASTERY: 'eleMas',
  FIGHT_PROP_CHARGE_EFFICIENCY: 'enerRech_',
  FIGHT_PROP_CRITICAL: 'critRate_',
  FIGHT_PROP_CRITICAL_HURT: 'critDMG_',
  FIGHT_PROP_HEAL_ADD: 'heal_',
  FIGHT_PROP_PHYSICAL_ADD_HURT: 'physical_dmg_',
  FIGHT_PROP_FIRE_ADD_HURT: 'pyro_dmg_',
  FIGHT_PROP_ELEC_ADD_HURT: 'electro_dmg_',
  FIGHT_PROP_WATER_ADD_HURT: 'hydro_dmg_',
  FIGHT_PROP_WIND_ADD_HURT: 'anemo_dmg_',
  FIGHT_PROP_ICE_ADD_HURT: 'cryo_dmg_',
  FIGHT_PROP_ROCK_ADD_HURT: 'geo_dmg_',
  FIGHT_PROP_GRASS_ADD_HURT: 'dendro_dmg_',
}

/** Last digit of the Traveler's skill depot (501-508 and 701-708) */
const travelerDepot: Record<number, CharacterKey> = {
  2: 'TravelerPyro',
  3: 'TravelerHydro',
  4: 'TravelerAnemo',
  5: 'TravelerCryo',
  6: 'TravelerGeo',
  7: 'TravelerElectro',
  8: 'TravelerDendro',
}

/**
 * [normal attack, skill, burst] ids of characters whose ids do not end in
 * 1, 2 and 5. Newer characters all follow that pattern.
 */
const skillOrder: Record<number, [number, number, number]> = {
  10000002: [10024, 10018, 10019],
  10000003: [10031, 10033, 10034],
  10000006: [10060, 10061, 10062],
  10000014: [10070, 10071, 10072],
  10000015: [10073, 10074, 10075],
  10000016: [10160, 10161, 10165],
  10000020: [10201, 10202, 10203],
  10000021: [10041, 10032, 10017],
  10000022: [10221, 10224, 10225],
  10000027: [10271, 10272, 10274],
  10000030: [10301, 10302, 10303],
  10000031: [10311, 10312, 10313],
  10000032: [10321, 10322, 10323],
  10000033: [10331, 10332, 10333],
  10000034: [10341, 10342, 10343],
  10000035: [10351, 10352, 10353],
  10000036: [10401, 10402, 10403],
  10000037: [10371, 10372, 10373],
  10000038: [10386, 10387, 10388],
  10000044: [10441, 10442, 10443],
  10000045: [10451, 10452, 10453],
  10000046: [10461, 10462, 10463],
  10000060: [10606, 10607, 10610],
  10000064: [10641, 10642, 10643],
  10000102: [30000, 30002, 30007],
}

function talentIds(avatarId: number, ids: number[]) {
  const known = skillOrder[avatarId]
  if (known) return known
  const sorted = [...ids].sort((a, b) => a - b)
  // The Traveler's normal attack has a longer id than the rest
  const auto = sorted.find((id) => id >= 100000)
  if (auto !== undefined) {
    const [skill, burst, ...rest] = sorted.filter((id) => id < 100000)
    return burst !== undefined && !rest.length
      ? [auto, skill, burst]
      : undefined
  }
  // Alternate sprints and special states add more ids than the three talents
  const pattern = [1, 2, 5].map((digit) =>
    sorted.filter((id) => id % 10 === digit)
  )
  if (pattern.every((found) => found.length === 1)) return pattern.flat()
  return sorted.length === 3 ? sorted : undefined
}

function readKey({ avatarId, skillDepotId = 0 }: EnkaAvatar) {
  const key = characterIdMap[avatarId]
  if (key === 'TravelerM' || key === 'TravelerF')
    return travelerDepot[skillDepotId % 100]
  return key && allCharacterKeys.includes(key) ? key : undefined
}

function readArtifact({ reliquary, flat }: EnkaEquip): IArtifact | undefined {
  if (!reliquary || !flat) return undefined
  const setId = flat.setId ?? flat.icon?.match(/UI_RelicIcon_(\d+)_/)?.[1]
  const setKey = setId ? artifactIdMap[setId] : undefined
  const slotKey =
    artifactSlotMap[flat.equipType as keyof typeof artifactSlotMap]
  const mainStatKey = propMap[flat.reliquaryMainstat?.mainPropId ?? '']
  const rarity = flat.rankLevel
  if (!setKey || !slotKey || !mainStatKey) return undefined
  if (rarity !== 3 && rarity !== 4 && rarity !== 5) return undefined
  return {
    setKey,
    slotKey,
    rarity,
    level: reliquary.level - 1, // counted from 1
    mainStatKey: mainStatKey as MainStatKey,
    substats: (flat.reliquarySubstats ?? []).flatMap((stat) => {
      const key = propMap[stat.appendPropId] as SubstatKey | undefined
      return key ? [{ key, value: stat.statValue }] : []
    }),
    location: '',
    lock: false,
  }
}

function readWeapon({ itemId, weapon }: EnkaEquip): IWeapon | undefined {
  const key = weaponIdMap[itemId]
  if (!weapon || !key || !allWeaponKeys.includes(key)) return undefined
  const refinement = Object.values(weapon.affixMap ?? {})[0] ?? 0
  return {
    key,
    level: weapon.level,
    ascension: (weapon.promoteLevel ?? 0) as AscensionKey,
    refinement: (refinement + 1) as RefinementKey,
    location: '',
    lock: false,
  }
}

export function isEnkaProfile(data: unknown): data is EnkaProfile {
  return (
    !!data &&
    typeof data === 'object' &&
    ('playerInfo' in data || 'avatarInfoList' in data)
  )
}

/** Translate the characters on a player's in-game profile */
export function readEnkaProfile(data: EnkaProfile): Profile {
  const profile: Profile = {
    nickname: data.playerInfo?.nickname,
    level: data.playerInfo?.level,
    characters: [],
    skipped: [],
  }
  for (const avatar of data.avatarInfoList ?? []) {
    const { avatarId, propMap: props, skillLevelMap = {} } = avatar
    const named = characterIdMap[avatarId]
    if (named === 'TravelerM') profile.gender = 'M'
    if (named === 'TravelerF') profile.gender = 'F'
    const key = readKey(avatar)
    if (!key) {
      profile.skipped.push(named ?? `#${avatarId}`)
      continue
    }
    const location = charKeyToLocCharKey(key)
    const ids = talentIds(avatarId, Object.keys(skillLevelMap).map(Number))
    const [auto = 1, skill = 1, burst = 1] =
      ids?.map((id) => skillLevelMap[id] ?? 1) ?? []
    const entry: ProfileCharacter = {
      character: {
        key,
        level: Number(props?.['4001']?.val ?? 1),
        ascension: Number(props?.['1002']?.val ?? 0) as AscensionKey,
        constellation: avatar.talentIdList?.length ?? 0,
        talent: { auto, skill, burst },
      },
      artifacts: [],
      talentsKnown: !!ids,
    }
    for (const equip of avatar.equipList ?? []) {
      if (equip.weapon) {
        const weapon = readWeapon(equip)
        if (weapon) entry.weapon = { ...weapon, location }
        else profile.skipped.push(`#${equip.itemId}`)
      } else {
        const artifact = readArtifact(equip)
        if (artifact) entry.artifacts.push({ ...artifact, location })
        else profile.skipped.push(`#${equip.itemId}`)
      }
    }
    profile.characters.push(entry)
  }
  return profile
}

export function profileToGOOD(characters: ProfileCharacter[]): IGOOD {
  return {
    format: 'GOOD',
    version: 3,
    source: 'Enka.Network',
    characters: characters.map(({ character }) => character),
    artifacts: characters.flatMap(({ artifacts }) => artifacts),
    weapons: characters.flatMap(({ weapon }) => (weapon ? [weapon] : [])),
  }
}

/** Mainland accounts start with 1, 2 or 5, the others with 6 to 9 or 18 */
export const isUid = (uid: string) => /^(1\d|[1-9])\d{8}$/.test(uid)
