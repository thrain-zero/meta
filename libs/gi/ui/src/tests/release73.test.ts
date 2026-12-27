import { SandboxStorage } from '@genshin-optimizer/common/database'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  ArtCharDatabase,
  type BuildTc,
  type LoadoutDatum,
  type Team,
  type TeamCharacter,
} from '@genshin-optimizer/gi/db'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import { getTeamDataCalc } from '../'

// Version 7.3: Anastasya, Danica, their weapons and the new artifact sets.
// The expected numbers were worked out separately from the game's own tables
// and talent text, not copied from this app's output.
// Everyone is level 90 with level 10 talents, a level 90 weapon, ATK% sands,
// CRIT Rate circlet, and 50 ATK, 20% ATK, 40 EM, 12% CRIT Rate and 60% CRIT DMG
// from substats, against a level 100 opponent with 10% RES.
type Scenario = {
  name: string
  hitMode: string
  reaction: Record<string, string>
  chars: {
    key: string
    constellation: number
    weapon: string
    refinement: number
    goblet: string
    sets: Record<string, number>
    conditional: Record<string, Record<string, string>>
  }[]
  /** character -> `section.formula` -> value */
  expected: Record<string, Record<string, number>>
  /** character -> `section.formula` that don't happen here, so aren't listed */
  absent?: Record<string, string[]>
}
const scenarios: Scenario[] = [
  {
    name: 'no conditionals',
    hitMode: 'avgHit',
    reaction: {},
    chars: [
      {
        key: 'Anastasya',
        constellation: 0,
        weapon: 'Silverdawn',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {
          Anastasya: {},
        },
      },
      {
        key: 'Danica',
        constellation: 0,
        weapon: 'TorrentsOfSpring',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {
          Danica: {},
        },
      },
      {
        key: 'Fischl',
        constellation: 0,
        weapon: 'HuntersBow',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
      {
        key: 'Kaeya',
        constellation: 0,
        weapon: 'DullBlade',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
    ],
    expected: {
      Anastasya: {
        'charged.aimedCharged': 4822.24,
        'skill.tapDmg': 4596.68,
        'skill.holdDmg': 6128.91,
        'skill.crownDmg': 2488.9,
        'burst.newWorldDmg': 7793.36,
        'burst.doom1Dmg': 1039.11,
        'burst.crownExtraStellarconductDmg': 1279.0,
        'burst.triumphStellarconductDmg': 25427.75,
        'burst.evernightStellarconductDmg': 35598.85,
        'burst.doom1StellarconductDmg': 7628.32,
        'burst.doom2StellarconductDmg': 12713.87,
        'burst.doom3StellarconductDmg': 17799.42,
        'skill.spear1Dmg': 2438.28,
        'skill.spear2Dmg': 1277.46,
        'skill.spear3Dmg': 3101.38,
        'skill.spear4Dmg': 1144.02,
        'skill.spear5Dmg': 1377.95,
      },
      Danica: {
        'skill.skillDmg': 1712.93,
        'skill.coordinatedDmg': 1525.74,
        'skill.protectDmg': 7981.67,
        'skill.purgeDmg': 9389.76,
        'burst.hit1Dmg': 2996.34,
        'burst.hit234Dmg': 473.11,
        'burst.hit5Dmg': 3469.45,
        'skill.shield': 17172.84,
        'skill.electroShield': 42932.11,
        'skill.anchor1Dmg': 2951.79,
        'skill.anchor2Dmg': 2700.26,
        'skill.anchor3Dmg': 1760.9,
        'skill.anchor4Dmg': 4315.11,
      },
    },
    absent: {
      Anastasya: ['skill.crownRadianceDmg', 'skill.spear2RadianceDmg'],
    },
  },
  {
    name: 'Blessing of Honor, party Sealed, 12 Polestar stacks',
    hitMode: 'avgHit',
    reaction: {
      polestarStacks: '12',
    },
    chars: [
      {
        key: 'Anastasya',
        constellation: 0,
        weapon: 'Silverdawn',
        refinement: 1,
        goblet: 'cryo_dmg_',
        sets: {
          EpochalAdvent: 4,
        },
        conditional: {
          Anastasya: {
            a0StellarRadiance: 'sc',
            blessing: 'honor',
            sealed: 'on',
          },
          Silverdawn: {
            passive: 'on',
          },
          EpochalAdvent: {
            starspark: 'on',
          },
        },
      },
      {
        key: 'Danica',
        constellation: 0,
        weapon: 'TorrentsOfSpring',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {
          Danica: {
            a0StellarRadiance: 'sc',
            anchor: 'on',
            form: 'guard',
            burst: 'on',
          },
          TorrentsOfSpring: {
            measure: 'enhanced',
          },
        },
      },
      {
        key: 'Fischl',
        constellation: 0,
        weapon: 'HuntersBow',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
      {
        key: 'Kaeya',
        constellation: 0,
        weapon: 'DullBlade',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
    ],
    expected: {
      Anastasya: {
        'charged.aimedCharged': 17938.0,
        'skill.tapDmg': 17098.97,
        'skill.holdDmg': 22798.62,
        'burst.doom1Dmg': 3865.35,
        'burst.evernightStellarconductDmg': 253619.85,
        'burst.doom1StellarconductDmg': 54347.11,
        'burst.doom2StellarconductDmg': 90578.52,
        'burst.doom3StellarconductDmg': 126809.93,
        'skill.spear2RadianceDmg': 4751.95,
        'skill.spear4RadianceDmg': 4255.59,
        'skill.spear5RadianceDmg': 5125.75,
        'skill.spear1StellarconductDmg': 35257.42,
        'skill.spear2StellarconductDmg': 36944.06,
        'skill.spear3StellarconductDmg': 44846.08,
        'skill.spear4StellarconductDmg': 51257.23,
        'skill.spear5StellarconductDmg': 62540.63,
      },
    },
    absent: {
      // The only Cryo instance of the 1st attack becomes Stellar DMG
      Anastasya: [
        'skill.spear1Dmg',
        'skill.spear2Dmg',
        'skill.crownRadianceDmg',
        'burst.newWorldDmg',
      ],
    },
  },
  {
    name: 'C6 Blessing of Honor with C6 Danica as Royal Guard',
    hitMode: 'avgHit',
    reaction: {
      polestarStacks: '7',
    },
    chars: [
      {
        key: 'Anastasya',
        constellation: 6,
        weapon: 'Silverdawn',
        refinement: 1,
        goblet: 'cryo_dmg_',
        sets: {
          EpochalAdvent: 4,
        },
        conditional: {
          Anastasya: {
            a0StellarRadiance: 'sc',
            blessing: 'honor',
            sealed: 'on',
          },
          Silverdawn: {
            passive: 'on',
          },
          EpochalAdvent: {
            starspark: 'on',
          },
        },
      },
      {
        key: 'Danica',
        constellation: 6,
        weapon: 'TorrentsOfSpring',
        refinement: 5,
        goblet: 'atk_',
        sets: {},
        conditional: {
          Danica: {
            a0StellarRadiance: 'sc',
            anchor: 'on',
            form: 'guard',
            burst: 'on',
            c2Chorus: 'on',
          },
          TorrentsOfSpring: {
            measure: 'on',
          },
        },
      },
      {
        key: 'Fischl',
        constellation: 0,
        weapon: 'HuntersBow',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
      {
        key: 'Kaeya',
        constellation: 0,
        weapon: 'DullBlade',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
    ],
    expected: {
      Anastasya: {
        'charged.aimedCharged': 23492.12,
        'skill.tapDmg': 26436.53,
        'skill.holdDmg': 35248.7,
        'burst.doom1Dmg': 7769.03,
        'burst.evernightStellarconductDmg': 1007146.24,
        'burst.doom1StellarconductDmg': 231779.95,
        'burst.doom2StellarconductDmg': 372755.6,
        'burst.doom3StellarconductDmg': 513731.4,
        'skill.spear2RadianceDmg': 9551.02,
        'skill.spear4RadianceDmg': 8553.37,
        'skill.spear5RadianceDmg': 10302.34,
        'skill.spear1StellarconductDmg': 157502.24,
        'skill.spear2StellarconductDmg': 164064.99,
        'skill.spear3StellarconductDmg': 194811.59,
        'skill.spear4StellarconductDmg': 219757.29,
        'skill.spear5StellarconductDmg': 263660.67,
        'constellation6.doom3StellarconductDmg': 1253853.88,
      },
    },
  },
  {
    name: 'C6 Danica as Cleaner with C6 Anastasya Sealed',
    hitMode: 'avgHit',
    reaction: {
      polestarStacks: '5',
    },
    chars: [
      {
        key: 'Danica',
        constellation: 6,
        weapon: 'TorrentsOfSpring',
        refinement: 5,
        goblet: 'electro_dmg_',
        sets: {},
        conditional: {
          Danica: {
            a0StellarRadiance: 'sc',
            anchor: 'on',
            form: 'cleaner',
            burst: 'on',
            c2Chorus: 'on',
            a4Stacks: '3',
          },
          TorrentsOfSpring: {
            measure: 'enhanced',
          },
        },
      },
      {
        key: 'Anastasya',
        constellation: 6,
        weapon: 'Silverdawn',
        refinement: 1,
        goblet: 'atk_',
        sets: {
          EpochalAdvent: 4,
        },
        conditional: {
          Anastasya: {
            a0StellarRadiance: 'sc',
            blessing: 'love',
            sealed: 'on',
            newWorld: 'on',
          },
          Silverdawn: {
            passive: 'on',
          },
          EpochalAdvent: {
            starspark: 'on',
          },
        },
      },
      {
        key: 'Fischl',
        constellation: 0,
        weapon: 'HuntersBow',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
      {
        key: 'Kaeya',
        constellation: 0,
        weapon: 'DullBlade',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
    ],
    expected: {
      Danica: {
        'skill.skillDmg': 5205.37,
        'skill.coordinatedDmg': 4636.52,
        'skill.protectDmg': 122393.12,
        'skill.purgeDmg': 411855.88,
        'burst.hit1Dmg': 9105.5,
        'burst.hit234Dmg': 1437.71,
        'burst.hit5Dmg': 10543.21,
        'skill.shield': 21614.79,
        'skill.electroShield': 54036.97,
        'skill.anchor1Dmg': 8970.1,
        'skill.anchor2Dmg': 8205.76,
        'skill.anchor3Dmg': 5351.13,
        'skill.anchor4Dmg': 13113.07,
        'burst.hit1StellarconductDmg': 96717.49,
        'burst.hit5StellarconductDmg': 120715.03,
        'constellation2.holdPurgeDmg': 583665.84,
      },
    },
  },
  {
    name: 'C6 Stellar Swirl, nobody Sealed',
    hitMode: 'avgHit',
    reaction: {},
    chars: [
      {
        key: 'Anastasya',
        constellation: 6,
        weapon: 'Silverdawn',
        refinement: 1,
        goblet: 'atk_',
        sets: {
          EpochalAdvent: 4,
        },
        conditional: {
          Anastasya: {
            a0StellarRadiance: 'ss',
            blessing: 'honor',
            newWorld: 'on',
          },
          Silverdawn: {
            passive: 'on',
          },
          EpochalAdvent: {
            starspark: 'on',
          },
        },
      },
      {
        key: 'Danica',
        constellation: 0,
        weapon: 'TorrentsOfSpring',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {
          Danica: {},
        },
      },
      {
        key: 'Fischl',
        constellation: 0,
        weapon: 'HuntersBow',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
      {
        key: 'Kaeya',
        constellation: 0,
        weapon: 'DullBlade',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
    ],
    expected: {
      Anastasya: {
        'charged.aimedCharged': 7941.84,
        'skill.tapDmg': 8937.24,
        'skill.holdDmg': 11916.32,
        'burst.doom1Dmg': 2626.43,
        'burst.evernightStellarswirlDmg': 217838.43,
        'burst.doom1StellarswirlDmg': 46679.67,
        'burst.doom2StellarswirlDmg': 77799.44,
        'burst.doom3StellarswirlDmg': 108919.22,
        'skill.spear2RadianceDmg': 3228.86,
        'skill.spear4RadianceDmg': 2891.59,
        'skill.spear5RadianceDmg': 3482.85,
        'skill.spear1StellarswirlDmg': 30283.2,
        'skill.spear2StellarswirlDmg': 31731.89,
        'skill.spear3StellarswirlDmg': 38519.05,
        'skill.spear4StellarswirlDmg': 44025.73,
        'skill.spear5StellarswirlDmg': 53717.2,
        'constellation6.doom3StellarswirlDmg': 447818.7,
      },
    },
  },
  {
    name: 'three members, Empyrean Sojourn',
    hitMode: 'avgHit',
    reaction: {},
    chars: [
      {
        key: 'Fischl',
        constellation: 0,
        weapon: 'HuntersBow',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
      {
        key: 'Anastasya',
        constellation: 0,
        weapon: 'Silverdawn',
        refinement: 1,
        goblet: 'atk_',
        sets: {
          EmpyreanSojourn: 4,
        },
        conditional: {
          Anastasya: {
            a0StellarRadiance: 'ss',
            blessing: 'love',
            sealed: 'on',
          },
        },
      },
      {
        key: 'Kaeya',
        constellation: 0,
        weapon: 'DullBlade',
        refinement: 1,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
    ],
    expected: {
      Anastasya: {
        'charged.aimedCharged': 4822.24,
        'skill.tapDmg': 5745.85,
        'skill.holdDmg': 7661.14,
        'skill.crownRadianceDmg': 3111.12,
        'burst.newWorldDmg': 9741.7,
        'burst.crownExtraStellarswirlDmg': 1879.53,
        'burst.triumphStellarswirlDmg': 37366.87,
        'skill.crownStellarswirlDmg': 5638.59,
        'reaction.stellarswirl': 2636.16,
        'reaction.stellarswirl_vortex1': 7029.77,
        'reaction.stellarswirl_vortex2': 10544.66,
      },
    },
    absent: {
      Anastasya: ['skill.spear2RadianceDmg', 'burst.evernightStellarswirlDmg'],
    },
  },
  {
    name: 'Blazing Lionfang, C1 Cleaner, CRIT hits',
    hitMode: 'critHit',
    reaction: {},
    chars: [
      {
        key: 'Danica',
        constellation: 1,
        weapon: 'BlazingLionfang',
        refinement: 3,
        goblet: 'atk_',
        sets: {},
        conditional: {
          Danica: {
            a0StellarRadiance: 'sc',
            form: 'cleaner',
            burst: 'on',
          },
          BlazingLionfang: {
            spark: 'on',
          },
        },
      },
    ],
    expected: {
      Danica: {
        'skill.skillDmg': 1887.92,
        'skill.coordinatedDmg': 1681.6,
        'skill.protectDmg': 7834.9,
        'skill.purgeDmg': 23466.56,
        'burst.hit1Dmg': 3302.44,
        'burst.hit234Dmg': 521.44,
        'burst.hit5Dmg': 3823.88,
        'skill.shield': 14417.65,
        'skill.electroShield': 36044.12,
        'skill.anchor1Dmg': 3253.34,
        'skill.anchor2Dmg': 2976.12,
        'skill.anchor3Dmg': 1940.79,
        'skill.anchor4Dmg': 4755.94,
        'burst.hit1StellarconductDmg': 5106.54,
        'burst.hit5StellarconductDmg': 7656.58,
        'weapon:BlazingLionfang.dmg': 10303.95,
      },
    },
  },
  {
    name: 'Blazing Lionfang without Revitalizing Spark',
    hitMode: 'critHit',
    reaction: {},
    chars: [
      {
        key: 'Danica',
        constellation: 0,
        weapon: 'BlazingLionfang',
        refinement: 3,
        goblet: 'atk_',
        sets: {},
        conditional: {},
      },
    ],
    expected: {},
    absent: { Danica: ['weapon:BlazingLionfang.dmg'] },
  },
]

function setupTeam({ hitMode, reaction, chars }: Scenario) {
  const database = new ArtCharDatabase(1, new SandboxStorage({}))
  const loadoutData = chars.map((char) => {
    const key = char.key as CharacterKey
    database.chars.set(key, {
      key,
      level: 90,
      ascension: 6,
      constellation: char.constellation,
      talent: { auto: 10, skill: 10, burst: 10 },
    })
    const buildTcId = database.buildTcs.new({
      name: 'test',
      description: '',
      characterKey: key,
      artifact: {
        slots: {
          flower: { level: 20, rarity: 5, statKey: 'hp' },
          plume: { level: 20, rarity: 5, statKey: 'atk' },
          sands: { level: 20, rarity: 5, statKey: 'atk_' },
          goblet: { level: 20, rarity: 5, statKey: char.goblet },
          circlet: { level: 20, rarity: 5, statKey: 'critRate_' },
        },
        substats: {
          type: 'mid',
          stats: {
            atk: 50,
            atk_: 20,
            eleMas: 40,
            critRate_: 12,
            critDMG_: 60,
          },
          rarity: 5,
        },
        sets: char.sets,
      },
      weapon: {
        key: char.weapon,
        level: 90,
        ascension: 6,
        refinement: char.refinement,
      },
    } as unknown as Partial<BuildTc>)
    const teamCharId = database.teamChars.new(key, {
      conditional: char.conditional,
      hitMode,
    } as unknown as Partial<TeamCharacter>)
    return { teamCharId, buildType: 'tc', buildTcId } as LoadoutDatum
  })
  const teamId = database.teams.new({
    loadoutData,
    conditional: { resonance: {}, reaction },
  } as Partial<Team>)
  return { database, teamId, loadoutData }
}

describe('version 7.3 damage', () => {
  it.each(scenarios)('$name', (scenario) => {
    const { database, teamId, loadoutData } = setupTeam(scenario)
    scenario.chars.forEach(({ key }, i) => {
      const expected = scenario.expected[key] ?? {}
      const absent = scenario.absent?.[key] ?? []
      const teamData = getTeamDataCalc(
        database,
        teamId,
        'F',
        loadoutData[i].teamCharId
      )!
      const display = teamData[key as CharacterKey]!.target.getDisplay()
      const nodeAt = (path: string) => {
        const dot = path.lastIndexOf('.')
        return display[path.slice(0, dot)]?.[path.slice(dot + 1)] as
          | CalcResult
          | undefined
      }
      for (const [path, value] of Object.entries(expected))
        expect(
          Math.abs(nodeAt(path)!.value / value - 1),
          `${key} ${path}`
        ).toBeLessThan(1e-4)
      for (const path of absent)
        expect(nodeAt(path)?.isEmpty ?? true, `${key} ${path}`).toBe(true)
    })
  })

  // Read from a recording of the game: a C0 level 80 Anastasya with 1,124 ATK,
  // 100% CRIT Rate and 202.4% CRIT DMG, level 8 Skill, and a level 80 Lan Yan,
  // against a level 100 opponent
  it.each([
    [
      'love',
      undefined,
      { crownDmg: 1542 },
      ['crownRadianceDmg', 'crownStellarswirlDmg'],
    ],
    ['love', 'ss', { crownRadianceDmg: 1542, crownStellarswirlDmg: 3043 }, []],
    [
      'honor',
      undefined,
      {
        holdDmg: 3799,
        spear1Dmg: 1511,
        spear2Dmg: 791,
        spear3Dmg: 1922,
        spear4Dmg: 709,
        spear5Dmg: 854,
      },
      ['spear1StellarswirlDmg'],
    ],
    [
      'honor',
      'ss',
      {
        spear2RadianceDmg: 791,
        spear4RadianceDmg: 709,
        spear5RadianceDmg: 854,
        spear1StellarswirlDmg: 3925,
        spear2StellarswirlDmg: 4112,
        spear3StellarswirlDmg: 4992,
        spear4StellarswirlDmg: 5706,
        spear5StellarswirlDmg: 6962,
      },
      ['spear1Dmg', 'spear3Dmg'],
    ],
  ])('matches the game: %s, Radiance %s', (blessing, radiance, shown, absent) => {
    const { database, teamId, loadoutData } = setupTeam({
      name: '',
      hitMode: 'critHit',
      reaction: {},
      expected: {},
      chars: [
        {
          key: 'Anastasya',
          constellation: 0,
          weapon: 'HuntersBow',
          refinement: 1,
          goblet: 'hp_',
          sets: {},
          conditional: {
            Anastasya: {
              blessing,
              ...(radiance ? { a0StellarRadiance: radiance } : {}),
            },
          },
        },
        {
          key: 'LanYan',
          constellation: 6,
          weapon: 'ApprenticesNotes',
          refinement: 1,
          goblet: 'hp_',
          sets: {},
          conditional: {},
        },
      ],
    })
    for (const [i, key] of (['Anastasya', 'LanYan'] as const).entries()) {
      database.chars.set(key, {
        level: 80,
        ascension: i ? 6 : 5,
        talent: { auto: 1, skill: 8, burst: 8 },
      })
      database.buildTcs.set(loadoutData[i].buildTcId, (build) => {
        build.weapon.level = 1
        build.weapon.ascension = 0
        build.artifact.slots.sands.statKey = 'enerRech_'
        const { stats } = build.artifact.substats
        // Fill up to the ATK, CRIT Rate and CRIT DMG shown in the game
        Object.assign(stats, {
          atk: 475.3,
          atk_: 0,
          eleMas: 0,
          critRate_: 100,
          critDMG_: 123.6,
        })
      })
    }
    const skill = getTeamDataCalc(
      database,
      teamId,
      'F',
      loadoutData[0].teamCharId
    )!.Anastasya!.target.getDisplay()['skill'] as Record<string, CalcResult>
    for (const [name, value] of Object.entries(shown))
      expect(Math.abs(skill[name].value - value), name).toBeLessThan(1.5)
    for (const name of absent)
      expect(skill[name]?.isEmpty ?? true, name).toBe(true)
  })
})
