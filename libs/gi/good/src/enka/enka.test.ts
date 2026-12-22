import { validateGOODImport } from '../schemas/good-format'
import { isUid, profileToGOOD, readEnkaProfile } from './enka'

const artifact = (over = {}) => ({
  itemId: 81544,
  reliquary: { level: 21, mainPropId: 14001, appendPropIdList: [501221] },
  flat: {
    itemType: 'ITEM_RELIQUARY',
    rankLevel: 5,
    icon: 'UI_RelicIcon_15006_4',
    equipType: 'EQUIP_BRACER',
    reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP', statValue: 4780 },
    reliquarySubstats: [
      { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 10.5 },
      { appendPropId: 'FIGHT_PROP_ATTACK', statValue: 19 },
    ],
    ...over,
  },
})
const huTao = {
  avatarId: 10000046,
  skillDepotId: 4601,
  talentIdList: [461],
  propMap: { 1002: { val: '6' }, 4001: { val: '90' } },
  skillLevelMap: { 10461: 10, 10462: 9, 10463: 8 },
  equipList: [
    artifact(),
    {
      itemId: 13501,
      weapon: { level: 90, promoteLevel: 6, affixMap: { 113501: 1 } },
      flat: { itemType: 'ITEM_WEAPON', rankLevel: 5 },
    },
  ],
}
const read = (...avatarInfoList: object[]) =>
  readEnkaProfile({
    playerInfo: { nickname: 'Tester', level: 60 },
    avatarInfoList: avatarInfoList as never,
  })

describe('readEnkaProfile', () => {
  it('reads levels, talents, constellation and equipment', () => {
    const { characters, skipped } = read(huTao)
    expect(skipped).toEqual([])
    const [{ character, weapon, artifacts }] = characters
    expect(character).toEqual({
      key: 'HuTao',
      level: 90,
      ascension: 6,
      constellation: 1,
      talent: { auto: 10, skill: 9, burst: 8 },
    })
    expect(weapon).toMatchObject({
      key: 'StaffOfHoma',
      level: 90,
      ascension: 6,
      refinement: 2,
      location: 'HuTao',
    })
    expect(artifacts[0]).toMatchObject({
      setKey: 'CrimsonWitchOfFlames',
      slotKey: 'flower',
      level: 20,
      mainStatKey: 'hp',
      location: 'HuTao',
      substats: [
        { key: 'critRate_', value: 10.5 },
        { key: 'atk', value: 19 },
      ],
    })
  })

  it('orders talents that do not follow the usual id order', () => {
    const talents = (avatarId: number, skillLevelMap: object) =>
      read({ avatarId, skillLevelMap, skillDepotId: 504 }).characters[0]
        .character.talent
    // Ayaka, with her alternate sprint
    expect(
      talents(10000002, { 10013: 1, 10018: 9, 10019: 8, 10024: 10 })
    ).toEqual({ auto: 10, skill: 9, burst: 8 })
    // Mona, with her alternate sprint
    expect(
      talents(10000041, { 10411: 1, 10412: 9, 10413: 1, 10415: 10 })
    ).toEqual({ auto: 1, skill: 9, burst: 10 })
    expect(talents(10000005, { 10067: 6, 10068: 7, 100543: 2 })).toEqual({
      auto: 2,
      skill: 6,
      burst: 7,
    })
  })

  it("reads the Traveler's element and gender", () => {
    const profile = read({ avatarId: 10000007, skillDepotId: 708 })
    expect(profile.gender).toBe('F')
    expect(profile.characters[0].character.key).toBe('TravelerDendro')
  })

  it('leaves out what it does not know', () => {
    const profile = read(
      { avatarId: 10009999 },
      { ...huTao, equipList: [artifact({ icon: 'UI_RelicIcon_99999_4' })] }
    )
    expect(profile.skipped).toEqual(['#10009999', '#81544'])
    expect(profile.characters).toHaveLength(1)
  })

  it('makes a valid GOOD file', () => {
    const good = profileToGOOD(read(huTao).characters)
    expect(validateGOODImport(good).success).toBe(true)
  })
})

describe('isUid', () => {
  it('accepts 9 and 10 digit UIDs only', () => {
    expect(['618285856', '1812345678'].every(isUid)).toBe(true)
    expect(['', '012345678', '61828585', '61828585a'].some(isUid)).toBe(false)
  })
})
