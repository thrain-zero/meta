import { objKeyValMap } from '@genshin-optimizer/common/util'
import {
  allElementKeys,
  allStellarReactionKeys,
  type CharacterKey,
} from '@genshin-optimizer/gi/consts'
import { allStats } from '@genshin-optimizer/gi/stats'
import type { Data, NumNode } from '@genshin-optimizer/gi/wr'
import {
  compareEq,
  equal,
  greaterEq,
  infoMut,
  input,
  lookup,
  min,
  naught,
  one,
  percent,
  prod,
  subscript,
  sum,
  tally,
  target,
  threshold,
  unequal,
} from '@genshin-optimizer/gi/wr'
import { any, cond, st, stg } from '../../SheetUtil'
import { CharacterSheet } from '../CharacterSheet'
import { charTemplates } from '../charTemplates'
import {
  dataObjForCharacterSheet,
  dmgNode,
  hitEle,
  plungingDmgNodes,
  stellarTalentDmgNode,
} from '../dataUtil'
import type { TalentSheet } from '../ICharacterSheet'

const key: CharacterKey = 'Anastasya'
const skillParam_gen = allStats.char.skillParam[key]
const ct = charTemplates(key)

let a = 0,
  s = 0,
  b = 0
const dm = {
  normal: {
    hitArr: [
      skillParam_gen.auto[a++], // 1
      skillParam_gen.auto[a++], // 2
      skillParam_gen.auto[a++], // 3 x2
      skillParam_gen.auto[a++], // 4 x3
      skillParam_gen.auto[a++], // 5
    ],
  },
  charged: {
    aimed: skillParam_gen.auto[a++],
    aimedCharged: skillParam_gen.auto[a++],
  },
  plunging: {
    dmg: skillParam_gen.auto[a++],
    low: skillParam_gen.auto[a++],
    high: skillParam_gen.auto[a++],
  },
  skill: {
    tapDmg: skillParam_gen.skill[s++],
    holdDmg: skillParam_gen.skill[s++],
    crownDmg: skillParam_gen.skill[s++], // x2
    crownStellarconductDmg: skillParam_gen.skill[s++],
    crownStellarswirlDmg: skillParam_gen.skill[s++],
    spearHitArr: [
      skillParam_gen.skill[s++], // 1
      skillParam_gen.skill[s++], // 2 x2
      skillParam_gen.skill[s++], // 3
      skillParam_gen.skill[s++], // 4 x3
      skillParam_gen.skill[s++], // 5 x3
    ],
    spearStellarHitArr: Array.from({ length: 5 }, () => ({
      stellarconduct: skillParam_gen.skill[s++],
      stellarswirl: skillParam_gen.skill[s++],
    })),
    crownDuration: skillParam_gen.skill[s++][0],
    honorDuration: skillParam_gen.skill[s++][0],
    cd: skillParam_gen.skill[s++][0],
  },
  burst: {
    newWorldDmg: skillParam_gen.burst[b++],
    stellar_dmg_: skillParam_gen.burst[b++],
    crownStellarconductDmg: skillParam_gen.burst[b++],
    crownStellarswirlDmg: skillParam_gen.burst[b++],
    triumphStellarconductDmg: skillParam_gen.burst[b++],
    triumphStellarswirlDmg: skillParam_gen.burst[b++],
    evernightStellarconductDmg: skillParam_gen.burst[b++],
    evernightStellarswirlDmg: skillParam_gen.burst[b++],
    doom1Dmg: skillParam_gen.burst[b++], // x5
    doom1StellarconductDmg: skillParam_gen.burst[b++],
    doom1StellarswirlDmg: skillParam_gen.burst[b++],
    doom2StellarconductDmg: skillParam_gen.burst[b++],
    doom2StellarswirlDmg: skillParam_gen.burst[b++],
    doom3StellarconductDmg: skillParam_gen.burst[b++],
    doom3StellarswirlDmg: skillParam_gen.burst[b++],
    newWorldDuration: skillParam_gen.burst[b++][0],
    evernightDuration: skillParam_gen.burst[b++][0],
    cd: skillParam_gen.burst[b++][0],
    enerCost: skillParam_gen.burst[b++][0],
  },
  passive1: {
    critDMG_: skillParam_gen.passive1[0][0],
    duration: skillParam_gen.passive1[1][0],
  },
  passive2: {
    stellarswirl_mult_: skillParam_gen.passive2[1][0],
  },
  passive3: {
    radianceDuration: skillParam_gen.passive3![0][0],
    base_stellar_dmg_: skillParam_gen.passive3![1][0],
    maxBase_stellar_dmg_: skillParam_gen.passive3![2][0],
  },
  constellation1: {
    atk_: skillParam_gen.constellation1[0],
    eleMas: skillParam_gen.constellation1[1],
    selfShareMult: skillParam_gen.constellation1[2],
  },
  constellation2: {
    stellar_critDMG_: skillParam_gen.constellation2[0],
    loveDuration: skillParam_gen.constellation2[1],
    honorMult: skillParam_gen.constellation2[2],
    honorDuration: skillParam_gen.constellation2[3],
    stellar_specialDmg_: skillParam_gen.constellation2[4],
  },
  constellation4: {
    accoladesInc_: skillParam_gen.constellation4[0],
  },
  constellation6: {
    duration: skillParam_gen.constellation6[0],
    cd: skillParam_gen.constellation6[1],
    triumphMult: skillParam_gen.constellation6[2],
    team_stellar_specialDmg_: skillParam_gen.constellation6[3],
    doomMult: skillParam_gen.constellation6[4],
    self_stellar_specialDmg_: skillParam_gen.constellation6[5],
  },
} as const

// Passive 3: base Stellar DMG and Radiance
const a0_stellarconduct_baseDmg_ = min(
  prod(percent(dm.passive3.base_stellar_dmg_), input.total.atk, 1 / 100),
  percent(dm.passive3.maxBase_stellar_dmg_)
)
const a0_stellarswirl_baseDmg_ = { ...a0_stellarconduct_baseDmg_ }

const [condA0StellarRadiancePath, condA0StellarRadiance] = cond(
  key,
  'a0StellarRadiance'
)
const isRadianceScOrNotRadiance = any(
  1,
  equal(condA0StellarRadiance, 'sc', 1),
  equal(condA0StellarRadiance, undefined, 1)
)

// Blessing gained from the Elemental Skill: `love` (tap) or `honor` (hold)
const [condBlessingPath, condBlessing] = cond(key, 'blessing')
// While `love`, Anastasya is Sealed. While `honor`, everyone else is Sealed.
const [condSealedPath, condSealed] = cond(key, 'sealed')
// Each Blessing has its own effects. Without a choice, both are available.
const loveOnly = (node: NumNode) => unequal(condBlessing, 'honor', node)
const honorOnly = (node: NumNode) => unequal(condBlessing, 'love', node)

// With Radiance, the last instance of a Palestar Crown or Blessed Spear attack
// becomes Stellar DMG, so there is one Cryo instance fewer
const crownHits = 2
const spearHits = [1, 2, 1, 3, 3]
const noRadiance = (node: NumNode) =>
  equal(condA0StellarRadiance, undefined, node)
const withRadiance = (node: NumNode) =>
  unequal(condA0StellarRadiance, undefined, node)

const [condNewWorldPath, condNewWorld] = cond(key, 'newWorld')
// Gaining the Blessing of Honor ends it
const newWorld_stellar_dmg_ = loveOnly(
  equal(
    condNewWorld,
    'on',
    subscript(input.total.burstIndex, dm.burst.stellar_dmg_, { unit: '%' })
  )
)
const newWorld_stellar_dmg_obj = objKeyValMap(allStellarReactionKeys, (k) => [
  `${k}_dmg_`,
  { ...newWorld_stellar_dmg_ },
])

// Passive 1: Accolades.
// Every party member owns one share. The shares of Sealed members are split
// between the others. From C1 the Sealed members also keep their own, and
// Anastasya's split share counts three times.
const teamSize = sum(...allElementKeys.map((ele) => tally[ele]))
const nonCryoCount = sum(teamSize, prod(-1, tally.cryo))
const splitBetweenOthers = subscript(teamSize, [0, 0, 1, 1 / 2, 1 / 3])
const sealedKeepsShare = greaterEq(input.constellation, 1, 1)
const accoladesMult = sum(
  one,
  greaterEq(input.constellation, 4, percent(dm.constellation4.accoladesInc_))
)
function accolades(
  perShare: NumNode,
  { unsealed, love, honor }: Record<'unsealed' | 'love' | 'honor', NumNode>
) {
  return unequal(
    condBlessing,
    undefined,
    prod(
      perShare,
      accoladesMult,
      compareEq(
        condSealed,
        'on',
        lookup(condBlessing, { love, honor }, naught),
        unsealed
      )
    )
  )
}

const a1Self_critDMG_ = greaterEq(
  input.asc,
  1,
  accolades(percent(dm.passive1.critDMG_), {
    unsealed: one,
    love: sealedKeepsShare,
    honor: teamSize,
  })
)
const a1Team_critDMG_disp = greaterEq(
  input.asc,
  1,
  accolades(percent(dm.passive1.critDMG_), {
    unsealed: one,
    love: sum(
      one,
      prod(
        threshold(input.constellation, 1, dm.constellation1.selfShareMult, one),
        splitBetweenOthers
      )
    ),
    honor: sealedKeepsShare,
  }),
  { path: 'critDMG_', isTeamBuff: true }
)
const a1Team_critDMG_ = unequal(target.charKey, key, a1Team_critDMG_disp)

const c1Self_atk_ = greaterEq(
  input.constellation,
  1,
  greaterEq(
    input.asc,
    1,
    accolades(percent(dm.constellation1.atk_), {
      unsealed: one,
      love: one,
      honor: tally.cryo,
    })
  )
)
const c1Self_eleMas = greaterEq(
  input.constellation,
  1,
  greaterEq(
    input.asc,
    1,
    equal(
      condBlessing,
      'honor',
      equal(
        condSealed,
        'on',
        prod(dm.constellation1.eleMas, accoladesMult, nonCryoCount)
      )
    )
  )
)
const c1TeamOwn_atk_ = greaterEq(
  input.constellation,
  1,
  greaterEq(
    input.asc,
    1,
    unequal(
      condBlessing,
      undefined,
      prod(percent(dm.constellation1.atk_), accoladesMult)
    )
  )
)
const c1TeamOwn_atk_disp = infoMut(
  { ...c1TeamOwn_atk_ },
  { path: 'atk_', isTeamBuff: true }
)
const c1TeamShare_atk_disp = greaterEq(
  input.constellation,
  1,
  greaterEq(
    input.asc,
    1,
    equal(
      condBlessing,
      'love',
      equal(
        condSealed,
        'on',
        prod(
          percent(dm.constellation1.atk_),
          dm.constellation1.selfShareMult,
          splitBetweenOthers,
          accoladesMult
        )
      )
    )
  ),
  { path: 'atk_', isTeamBuff: true }
)
const c1Team_atk_ = unequal(
  target.charKey,
  key,
  sum(equal(target.charEle, 'cryo', c1TeamOwn_atk_), c1TeamShare_atk_disp)
)
const c1Team_eleMas_disp = greaterEq(
  input.constellation,
  1,
  greaterEq(
    input.asc,
    1,
    unequal(
      condBlessing,
      undefined,
      prod(dm.constellation1.eleMas, accoladesMult)
    )
  ),
  { path: 'eleMas', isTeamBuff: true }
)
const c1Team_eleMas = unequal(
  target.charKey,
  key,
  unequal(target.charEle, 'cryo', c1Team_eleMas_disp)
)

const a4_stellarswirl_mult_ = greaterEq(
  input.asc,
  4,
  percent(dm.passive2.stellarswirl_mult_)
)

const c2Love_stellar_critDMG_ = greaterEq(
  input.constellation,
  2,
  equal(condBlessing, 'love', percent(dm.constellation2.stellar_critDMG_))
)
const c2Love_stellar_critDMG_obj = objKeyValMap(allStellarReactionKeys, (k) => [
  `${k}_critDMG_`,
  { ...c2Love_stellar_critDMG_ },
])
const c2Honor_mult_disp = greaterEq(
  input.constellation,
  2,
  equal(condBlessing, 'honor', percent(dm.constellation2.honorMult - 1))
)
const c2Honor_mult_ = sum(one, c2Honor_mult_disp)
const c2_stellar_specialDmg_ = greaterEq(
  input.constellation,
  2,
  percent(dm.constellation2.stellar_specialDmg_)
)
const c2_stellar_specialDmg_obj = objKeyValMap(allStellarReactionKeys, (k) => [
  `${k}_specialDmg_`,
  { ...c2_stellar_specialDmg_ },
])

const c6Love_stellar_specialDmg_ = greaterEq(
  input.constellation,
  6,
  equal(
    condBlessing,
    'love',
    percent(dm.constellation6.team_stellar_specialDmg_)
  )
)
const c6Love_stellar_specialDmg_obj = objKeyValMap(
  allStellarReactionKeys,
  (k) => [`${k}_specialDmg_`, { ...c6Love_stellar_specialDmg_ }]
)
const c6Honor_stellar_specialDmg_ = greaterEq(
  input.constellation,
  6,
  equal(
    condBlessing,
    'honor',
    percent(dm.constellation6.self_stellar_specialDmg_)
  )
)
const c6Honor_stellar_specialDmg_obj = objKeyValMap(
  allStellarReactionKeys,
  (k) => [`${k}_specialDmg_`, { ...c6Honor_stellar_specialDmg_ }]
)
// The extra C6 "Doom" counts everyone's Accolades even if nobody is Sealed
const c6DoomAccolades = (perShare: NumNode, shares: NumNode) =>
  greaterEq(
    input.asc,
    1,
    unequal(
      condBlessing,
      undefined,
      unequal(condSealed, 'on', prod(perShare, accoladesMult, shares))
    )
  )
const c6DoomAdditional: Data = {
  premod: {
    critDMG_: c6DoomAccolades(percent(dm.passive1.critDMG_), sum(teamSize, -1)),
    atk_: c6DoomAccolades(percent(dm.constellation1.atk_), sum(tally.cryo, -1)),
    eleMas: c6DoomAccolades(prod(dm.constellation1.eleMas, one), nonCryoCount),
  },
}

/** Stellar-Conduct (also without Radiance) or Stellar Swirl DMG */
function stellarPair(
  name: string,
  stellarconduct: number[],
  stellarswirl: number[],
  talentType: 'skill' | 'burst',
  {
    needsRadiance = false,
    mult,
    additional,
    wrap = (node) => node,
  }: {
    needsRadiance?: boolean
    mult?: NumNode
    additional?: Data
    wrap?: (node: NumNode) => NumNode
  } = {}
): Record<string, NumNode> {
  const node = (variant: 'stellarconduct' | 'stellarswirl', arr: number[]) =>
    stellarTalentDmgNode(
      'atk',
      arr,
      talentType,
      variant,
      'cryo',
      additional,
      mult
    )
  const sc = node('stellarconduct', stellarconduct)
  return {
    [`${name}StellarconductDmg`]: wrap(
      needsRadiance
        ? equal(condA0StellarRadiance, 'sc', sc)
        : equal(isRadianceScOrNotRadiance, 1, sc)
    ),
    [`${name}StellarswirlDmg`]: wrap(
      equal(condA0StellarRadiance, 'ss', node('stellarswirl', stellarswirl))
    ),
  }
}

const dmgFormulas = {
  normal: Object.fromEntries(
    dm.normal.hitArr.map((arr, i) => [i, dmgNode('atk', arr, 'normal')])
  ),
  charged: {
    aimed: dmgNode('atk', dm.charged.aimed, 'charged'),
    aimedCharged: dmgNode(
      'atk',
      dm.charged.aimedCharged,
      'charged',
      hitEle.cryo
    ),
  },
  plunging: plungingDmgNodes('atk', dm.plunging),
  skill: {
    tapDmg: dmgNode('atk', dm.skill.tapDmg, 'skill'),
    holdDmg: dmgNode('atk', dm.skill.holdDmg, 'skill'),
    crownDmg: loveOnly(noRadiance(dmgNode('atk', dm.skill.crownDmg, 'skill'))),
    crownRadianceDmg: loveOnly(
      withRadiance(dmgNode('atk', dm.skill.crownDmg, 'skill'))
    ),
    ...stellarPair(
      'crown',
      dm.skill.crownStellarconductDmg,
      dm.skill.crownStellarswirlDmg,
      'skill',
      { needsRadiance: true, wrap: loveOnly }
    ),
    ...Object.fromEntries(
      dm.skill.spearHitArr.flatMap((arr, i) => {
        const hit = () =>
          dmgNode('atk', arr, 'normal', hitEle.cryo, c2Honor_mult_, 'skill')
        return [
          [`spear${i + 1}Dmg`, honorOnly(noRadiance(hit()))],
          ...(spearHits[i] > 1
            ? [[`spear${i + 1}RadianceDmg`, honorOnly(withRadiance(hit()))]]
            : []),
        ]
      })
    ),
    ...Object.assign(
      {} as Record<string, NumNode>,
      ...dm.skill.spearStellarHitArr.map(
        ({ stellarconduct, stellarswirl }, i) =>
          stellarPair(`spear${i + 1}`, stellarconduct, stellarswirl, 'skill', {
            needsRadiance: true,
            mult: c2Honor_mult_,
            wrap: honorOnly,
          })
      )
    ),
  } as Record<string, NumNode>,
  burst: {
    newWorldDmg: loveOnly(dmgNode('atk', dm.burst.newWorldDmg, 'burst')),
    ...stellarPair(
      'crownExtra',
      dm.burst.crownStellarconductDmg,
      dm.burst.crownStellarswirlDmg,
      'burst',
      { wrap: loveOnly }
    ),
    ...stellarPair(
      'triumph',
      dm.burst.triumphStellarconductDmg,
      dm.burst.triumphStellarswirlDmg,
      'burst',
      { wrap: loveOnly }
    ),
    ...stellarPair(
      'evernight',
      dm.burst.evernightStellarconductDmg,
      dm.burst.evernightStellarswirlDmg,
      'burst',
      { mult: c2Honor_mult_, wrap: honorOnly }
    ),
    doom1Dmg: honorOnly(
      dmgNode(
        'atk',
        dm.burst.doom1Dmg,
        'skill',
        hitEle.cryo,
        c2Honor_mult_,
        'burst'
      )
    ),
    ...stellarPair(
      'doom1',
      dm.burst.doom1StellarconductDmg,
      dm.burst.doom1StellarswirlDmg,
      'burst',
      { mult: c2Honor_mult_, wrap: honorOnly }
    ),
    ...stellarPair(
      'doom2',
      dm.burst.doom2StellarconductDmg,
      dm.burst.doom2StellarswirlDmg,
      'burst',
      { mult: c2Honor_mult_, wrap: honorOnly }
    ),
    ...stellarPair(
      'doom3',
      dm.burst.doom3StellarconductDmg,
      dm.burst.doom3StellarswirlDmg,
      'burst',
      { mult: c2Honor_mult_, wrap: honorOnly }
    ),
  } as Record<string, NumNode>,
  passive3: {
    a0_stellarconduct_baseDmg_,
    a0_stellarswirl_baseDmg_,
  },
  constellation6: {
    ...stellarPair(
      'triumph',
      dm.burst.triumphStellarconductDmg,
      dm.burst.triumphStellarswirlDmg,
      'burst',
      {
        mult: percent(dm.constellation6.triumphMult),
        wrap: (node) =>
          greaterEq(input.constellation, 6, equal(condBlessing, 'love', node)),
      }
    ),
    ...stellarPair(
      'doom3',
      dm.burst.doom3StellarconductDmg,
      dm.burst.doom3StellarswirlDmg,
      'burst',
      {
        mult: prod(percent(dm.constellation6.doomMult), c2Honor_mult_),
        additional: c6DoomAdditional,
        wrap: (node) =>
          greaterEq(input.constellation, 6, equal(condBlessing, 'honor', node)),
      }
    ),
  } as Record<string, NumNode>,
}
const burstC3 = greaterEq(input.constellation, 3, 3)
const skillC5 = greaterEq(input.constellation, 5, 3)

export const data = dataObjForCharacterSheet(
  key,
  dmgFormulas,
  {
    premod: {
      skillBoost: skillC5,
      burstBoost: burstC3,
      critDMG_: a1Self_critDMG_,
      atk_: c1Self_atk_,
      eleMas: c1Self_eleMas,
      ...c6Honor_stellar_specialDmg_obj,
    },
    teamBuff: {
      premod: {
        stellarconduct_baseDmg_: a0_stellarconduct_baseDmg_,
        stellarswirl_baseDmg_: a0_stellarswirl_baseDmg_,
        stellarswirl_mult_: a4_stellarswirl_mult_,
        critDMG_: a1Team_critDMG_,
        atk_: c1Team_atk_,
        eleMas: c1Team_eleMas,
        ...newWorld_stellar_dmg_obj,
        ...c2Love_stellar_critDMG_obj,
        ...c2_stellar_specialDmg_obj,
      },
    },
    flags: {
      radiance: condA0StellarRadiance,
    },
  },
  {
    teamBuff: {
      premod: {
        ...c6Love_stellar_specialDmg_obj,
      },
    },
  }
)

const nodeFields = (obj: Record<string, NumNode>) =>
  Object.values(obj).map((node) => ({ node }))
const pairFields = (
  formulas: Record<string, NumNode>,
  name: string,
  prefix = ''
) =>
  (['Stellarconduct', 'Stellarswirl'] as const).map((variant) => ({
    node: infoMut(formulas[`${name}${variant}Dmg`], {
      name: ct.ch(`${prefix}${name}${variant}Dmg`),
    }),
  }))
const hitMulti = (hits: number) => (hits > 1 ? hits : undefined)
const accoladesFields = [
  { node: a1Self_critDMG_ },
  { node: a1Team_critDMG_disp },
  { text: stg('duration'), value: dm.passive1.duration, unit: 's' },
]

const sheet: TalentSheet = {
  auto: ct.talentTem('auto', [
    {
      text: ct.chg('auto.fields.normal'),
    },
    {
      fields: dm.normal.hitArr.map((_, i) => ({
        node: infoMut(dmgFormulas.normal[i], {
          name: ct.chg(`auto.skillParams.${i}`),
          multi: [undefined, undefined, 2, 3, undefined][i],
        }),
      })),
    },
    {
      text: ct.chg('auto.fields.charged'),
    },
    {
      fields: [
        {
          node: infoMut(dmgFormulas.charged.aimed, {
            name: ct.chg('auto.skillParams.5'),
          }),
        },
        {
          node: infoMut(dmgFormulas.charged.aimedCharged, {
            name: ct.chg('auto.skillParams.6'),
          }),
        },
      ],
    },
    {
      text: ct.chg('auto.fields.plunging'),
    },
    {
      fields: [
        {
          node: infoMut(dmgFormulas.plunging.dmg, {
            name: stg('plunging.dmg'),
          }),
        },
        {
          node: infoMut(dmgFormulas.plunging.low, {
            name: stg('plunging.low'),
          }),
        },
        {
          node: infoMut(dmgFormulas.plunging.high, {
            name: stg('plunging.high'),
          }),
        },
      ],
    },
  ]),

  skill: ct.talentTem('skill', [
    {
      fields: [
        {
          node: infoMut(dmgFormulas.skill.tapDmg, {
            name: ct.chg('skill.skillParams.0'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.crownDmg, {
            name: ct.chg('skill.skillParams.2'),
            multi: hitMulti(crownHits),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.crownRadianceDmg, {
            name: ct.chg('skill.skillParams.2'),
            multi: hitMulti(crownHits - 1),
          }),
        },
        ...pairFields(dmgFormulas.skill, 'crown'),
        {
          text: ct.chg('skill.skillParams.14'),
          value: dm.skill.crownDuration,
          unit: 's',
        },
      ],
    },
    {
      fields: [
        {
          node: infoMut(dmgFormulas.skill.holdDmg, {
            name: ct.chg('skill.skillParams.1'),
          }),
        },
        ...dm.skill.spearHitArr.flatMap((_, i) => [
          {
            node: infoMut(dmgFormulas.skill[`spear${i + 1}Dmg`], {
              name: ct.ch(`spear${i + 1}Dmg`),
              multi: hitMulti(spearHits[i]),
            }),
          },
          ...(spearHits[i] > 1
            ? [
                {
                  node: infoMut(dmgFormulas.skill[`spear${i + 1}RadianceDmg`], {
                    name: ct.ch(`spear${i + 1}Dmg`),
                    multi: hitMulti(spearHits[i] - 1),
                  }),
                },
              ]
            : []),
          ...pairFields(dmgFormulas.skill, `spear${i + 1}`),
        ]),
        {
          text: ct.chg('skill.skillParams.15'),
          value: dm.skill.honorDuration,
          unit: 's',
        },
        {
          text: stg('cd'),
          value: dm.skill.cd,
          unit: 's',
        },
      ],
    },
    ct.condTem('skill', {
      path: condBlessingPath,
      value: condBlessing,
      name: ct.ch('blessingCond'),
      teamBuff: true,
      states: {
        love: {
          name: ct.ch('love'),
          fields: [{ text: ct.ch('blessingField') }],
        },
        honor: {
          name: ct.ch('honor'),
          fields: [{ text: ct.ch('blessingField') }],
        },
      },
    }),
  ]),

  burst: ct.talentTem('burst', [
    {
      fields: [
        {
          node: infoMut(dmgFormulas.burst.newWorldDmg, {
            name: ct.chg('burst.skillParams.0'),
          }),
        },
        ...pairFields(dmgFormulas.burst, 'crownExtra'),
        ...pairFields(dmgFormulas.burst, 'triumph'),
        {
          text: ct.chg('burst.skillParams.9'),
          value: dm.burst.newWorldDuration,
          unit: 's',
        },
      ],
    },
    {
      fields: [
        ...pairFields(dmgFormulas.burst, 'evernight'),
        {
          node: infoMut(dmgFormulas.burst.doom1Dmg, {
            name: ct.chg('burst.skillParams.5'),
            multi: 5,
          }),
        },
        ...pairFields(dmgFormulas.burst, 'doom1'),
        ...pairFields(dmgFormulas.burst, 'doom2'),
        ...pairFields(dmgFormulas.burst, 'doom3'),
        {
          text: ct.chg('burst.skillParams.10'),
          value: dm.burst.evernightDuration,
          unit: 's',
        },
        {
          text: stg('cd'),
          value: dm.burst.cd,
          unit: 's',
        },
        {
          text: stg('energyCost'),
          value: dm.burst.enerCost,
        },
      ],
    },
    ct.condTem('burst', {
      path: condNewWorldPath,
      value: condNewWorld,
      canShow: loveOnly(one),
      name: ct.ch('newWorldCond'),
      teamBuff: true,
      states: {
        on: {
          fields: [
            ...nodeFields(newWorld_stellar_dmg_obj),
            {
              text: stg('duration'),
              value: dm.burst.newWorldDuration,
              unit: 's',
            },
          ],
        },
      },
    }),
  ]),

  passive1: ct.talentTem('passive1', [
    ct.headerTem('passive1', {
      canShow: unequal(condBlessing, undefined, 1),
      teamBuff: true,
      fields: accoladesFields,
    }),
    // One condition with two names: who gets Sealed depends on the Blessing
    ct.condTem('passive1', {
      path: condSealedPath,
      value: condSealed,
      canShow: equal(condBlessing, 'love', 1),
      name: ct.ch('loveSealedCond'),
      teamBuff: true,
      states: { on: { fields: [{ text: ct.ch('sealedField') }] } },
    }),
    ct.condTem('passive1', {
      path: condSealedPath,
      value: condSealed,
      canShow: equal(condBlessing, 'honor', 1),
      name: ct.ch('honorSealedCond'),
      teamBuff: true,
      states: { on: { fields: [{ text: ct.ch('sealedField') }] } },
    }),
    ct.headerTem('constellation1', {
      canShow: unequal(condBlessing, undefined, 1),
      teamBuff: true,
      fields: [
        { node: c1Self_atk_ },
        { node: c1Self_eleMas },
        { text: ct.ch('c1Cryo') },
        { node: c1TeamOwn_atk_disp },
        { text: ct.ch('c1NonCryo') },
        { node: c1Team_eleMas_disp },
      ],
    }),
    ct.headerTem('constellation1', {
      canShow: equal(condBlessing, 'love', equal(condSealed, 'on', 1)),
      teamBuff: true,
      fields: [{ text: ct.ch('c1Share') }, { node: c1TeamShare_atk_disp }],
    }),
  ]),
  passive2: ct.talentTem('passive2', [
    ct.fieldsTem('passive2', {
      teamBuff: true,
      fields: [
        { node: a4_stellarswirl_mult_ },
        { text: ct.ch('a4PolestarField') },
      ],
    }),
  ]),
  passive3: ct.talentTem('passive3', [
    ct.headerTem('passive3', {
      teamBuff: true,
      fields: [
        { node: a0_stellarconduct_baseDmg_ },
        { node: a0_stellarswirl_baseDmg_ },
      ],
    }),
    ct.condTem('passive3', {
      path: condA0StellarRadiancePath,
      value: condA0StellarRadiance,
      teamBuff: true,
      name: st('elementalReaction.stellar.radiance'),
      states: {
        sc: {
          name: st('elementalReaction.polestar.inside'),
          fields: [
            {
              text: st('elementalReaction.stellar.gainRadianceSc'),
            },
          ],
        },
        ss: {
          name: st('elementalReaction.team.stellarswirl'),
          fields: [
            {
              text: st('elementalReaction.stellar.gainRadianceSs'),
            },
            {
              text: st('elementalReaction.stellar.conductFirst'),
            },
            {
              text: stg('duration'),
              value: dm.passive3.radianceDuration,
              unit: 's',
            },
          ],
        },
      },
    }),
  ]),
  constellation1: ct.talentTem('constellation1', [
    ct.fieldsTem('constellation1', {
      fields: [{ text: st('talentEnhance.passive1') }],
    }),
  ]),
  constellation2: ct.talentTem('constellation2', [
    ct.fieldsTem('constellation2', {
      teamBuff: true,
      fields: nodeFields(c2_stellar_specialDmg_obj),
    }),
    ct.headerTem('constellation2', {
      canShow: equal(condBlessing, 'love', 1),
      teamBuff: true,
      fields: [
        ...nodeFields(c2Love_stellar_critDMG_obj),
        {
          text: stg('duration'),
          value: dm.constellation2.loveDuration,
          unit: 's',
        },
      ],
    }),
    ct.headerTem('constellation2', {
      canShow: equal(condBlessing, 'honor', 1),
      fields: [
        {
          node: infoMut(c2Honor_mult_disp, {
            name: ct.ch('c2HonorMult_'),
            unit: '%',
            pivot: true,
          }),
        },
        {
          text: stg('duration'),
          value: dm.constellation2.honorDuration,
          unit: 's',
        },
      ],
    }),
  ]),
  constellation3: ct.talentTem('constellation3', [
    { fields: [{ node: burstC3 }] },
  ]),
  constellation4: ct.talentTem('constellation4', [
    ct.fieldsTem('constellation4', {
      fields: [{ text: st('talentEnhance.passive1') }],
    }),
  ]),
  constellation5: ct.talentTem('constellation5', [
    { fields: [{ node: skillC5 }] },
  ]),
  constellation6: ct.talentTem('constellation6', [
    ct.headerTem('constellation6', {
      canShow: equal(condBlessing, 'love', 1),
      teamBuff: true,
      fields: [
        ...pairFields(dmgFormulas.constellation6, 'triumph', 'c6'),
        ...nodeFields(c6Love_stellar_specialDmg_obj),
        {
          text: stg('cd'),
          value: dm.constellation6.cd,
          unit: 's',
        },
      ],
    }),
    ct.headerTem('constellation6', {
      canShow: equal(condBlessing, 'honor', 1),
      fields: [
        ...pairFields(dmgFormulas.constellation6, 'doom3', 'c6'),
        ...nodeFields(c6Honor_stellar_specialDmg_obj),
        {
          text: stg('cd'),
          value: dm.constellation6.cd,
          unit: 's',
        },
      ],
    }),
  ]),
}
export default new CharacterSheet(sheet, data)
