import { objKeyMap, range } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { allStats } from '@genshin-optimizer/gi/stats'
import {
  compareEq,
  constant,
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
  target,
  threshold,
  unequal,
} from '@genshin-optimizer/gi/wr'
import { cond, st, stg } from '../../SheetUtil'
import { CharacterSheet } from '../CharacterSheet'
import { charTemplates } from '../charTemplates'
import {
  dataObjForCharacterSheet,
  dmgNode,
  hitEle,
  plungingDmgNodes,
  shieldElement,
  shieldNodeTalent,
  stellarTalentDmgNode,
} from '../dataUtil'
import type { TalentSheet } from '../ICharacterSheet'

const key: CharacterKey = 'Danica'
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
      skillParam_gen.auto[a++], // 4
    ],
  },
  charged: {
    spinDmg: skillParam_gen.auto[a++],
    finalDmg: skillParam_gen.auto[a++],
    stam: skillParam_gen.auto[a++][0],
    duration: skillParam_gen.auto[a++][0],
  },
  plunging: {
    dmg: skillParam_gen.auto[a++],
    low: skillParam_gen.auto[a++],
    high: skillParam_gen.auto[a++],
  },
  skill: {
    skillDmg: skillParam_gen.skill[s++],
    protectDmg: skillParam_gen.skill[s++],
    purgeDmg: skillParam_gen.skill[s++],
    coordinatedDmg: skillParam_gen.skill[s++],
    shieldAtk_: skillParam_gen.skill[s++],
    shieldFlat: skillParam_gen.skill[s++],
    anchorHitArr: [
      skillParam_gen.skill[s++], // 1
      skillParam_gen.skill[s++], // 2
      skillParam_gen.skill[s++], // 3 x2
      skillParam_gen.skill[s++], // 4
    ],
    anchorDuration: skillParam_gen.skill[s++][0],
    protectCd: skillParam_gen.skill[s++][0],
    cd: skillParam_gen.skill[s++][0],
  },
  burst: {
    hit1Dmg: skillParam_gen.burst[b++],
    hit1StellarconductDmg: skillParam_gen.burst[b++],
    hit234Dmg: skillParam_gen.burst[b++],
    hit5Dmg: skillParam_gen.burst[b++],
    hit5StellarconductDmg: skillParam_gen.burst[b++],
    atkRatio: skillParam_gen.burst[b++],
    maxAtk: skillParam_gen.burst[b++],
    purgeInc_: skillParam_gen.burst[b++],
    duration: skillParam_gen.burst[b++][0],
    cd: skillParam_gen.burst[b++][0],
    enerCost: skillParam_gen.burst[b++][0],
  },
  passive1: {
    electro_enemyRes_: -skillParam_gen.passive1[0][0],
    radiance_electro_enemyRes_: -skillParam_gen.passive1[1][0],
    radiance_cryo_enemyRes_: -skillParam_gen.passive1[2][0],
  },
  passive2: {
    atkSPD_: skillParam_gen.passive2[0][0],
    atk_: skillParam_gen.passive2[0][0],
    maxStacks: 3,
  },
  passive3: {
    base_stellar_dmg_: skillParam_gen.passive3![0][0],
    maxBase_stellar_dmg_: skillParam_gen.passive3![1][0],
  },
  constellation1: {
    energyRegen: skillParam_gen.constellation1[0],
    cd: skillParam_gen.constellation1[1],
    guardInc_: skillParam_gen.constellation1[2],
    cleanerInc_: skillParam_gen.constellation1[3],
  },
  constellation2: {
    holdMult: skillParam_gen.constellation2[0],
    stacks: skillParam_gen.constellation2[1],
    team_dmgInc: skillParam_gen.constellation2[2],
    cleaner_dmgInc: skillParam_gen.constellation2[4],
  },
  constellation4: {
    energyRegen: skillParam_gen.constellation4[0],
    cd: skillParam_gen.constellation4[1],
  },
  constellation6: {
    stellarconduct_specialDmg_: skillParam_gen.constellation6[0],
    guardAtkStep: skillParam_gen.constellation6[1],
    guard_stellarconduct_dmg_: skillParam_gen.constellation6[2],
    guardMax_stellarconduct_dmg_: skillParam_gen.constellation6[3],
    cleanerAtkStep: skillParam_gen.constellation6[4],
    cleaner_critRate_: skillParam_gen.constellation6[5],
    cleaner_critDMG_: skillParam_gen.constellation6[6],
    cleanerMax_critRate_: skillParam_gen.constellation6[7],
    cleanerMax_critDMG_: skillParam_gen.constellation6[8],
  },
} as const

// Passive 3: base Stellar-Conduct DMG and Radiance
const a0_stellarconduct_baseDmg_ = min(
  prod(percent(dm.passive3.base_stellar_dmg_), input.total.atk, 1 / 100),
  percent(dm.passive3.maxBase_stellar_dmg_)
)
const [condA0StellarRadiancePath, condA0StellarRadiance] = cond(
  key,
  'a0StellarRadiance'
)

const [condAnchorPath, condAnchor] = cond(key, 'anchor')
// Attendant Form: `guard` (Royal Guard) or `cleaner` (Cleaner)
const [condFormPath, condForm] = cond(key, 'form')
const [condBurstPath, condBurst] = cond(key, 'burst')

const guard_atk_disp = infoMut(
  equal(
    condBurst,
    'on',
    equal(
      condA0StellarRadiance,
      'sc',
      equal(
        condForm,
        'guard',
        prod(
          min(
            prod(
              subscript(input.total.burstIndex, dm.burst.atkRatio, {
                unit: '%',
              }),
              input.premod.atk
            ),
            subscript(input.total.burstIndex, dm.burst.maxAtk)
          ),
          threshold(
            input.constellation,
            1,
            1 + dm.constellation1.guardInc_,
            one
          )
        )
      )
    )
  ),
  { path: 'atk', isTeamBuff: true }
)
const cleaner_purge_mult_disp = equal(
  condBurst,
  'on',
  equal(
    condA0StellarRadiance,
    'sc',
    equal(
      condForm,
      'cleaner',
      prod(
        subscript(input.total.burstIndex, dm.burst.purgeInc_, { unit: '%' }),
        threshold(
          input.constellation,
          1,
          1 + dm.constellation1.cleanerInc_,
          one
        )
      )
    )
  )
)
const purge_mult_ = sum(one, cleaner_purge_mult_disp)

const a1Anchor_electro_enemyRes_ = greaterEq(
  input.asc,
  1,
  equal(
    condAnchor,
    'on',
    sum(
      percent(dm.passive1.electro_enemyRes_),
      equal(
        condA0StellarRadiance,
        'sc',
        percent(dm.passive1.radiance_electro_enemyRes_)
      )
    )
  )
)
const a1Anchor_cryo_enemyRes_ = greaterEq(
  input.asc,
  1,
  equal(
    condAnchor,
    'on',
    equal(
      condA0StellarRadiance,
      'sc',
      percent(dm.passive1.radiance_cryo_enemyRes_)
    )
  )
)

const a4Guard_atk_ = greaterEq(
  input.asc,
  4,
  equal(condForm, 'guard', percent(dm.passive2.atk_))
)
const a4StacksArr = range(1, dm.passive2.maxStacks)
const [condA4StacksPath, condA4Stacks] = cond(key, 'a4Stacks')
const a4Cleaner_atkSPD_ = greaterEq(
  input.asc,
  4,
  equal(
    condForm,
    'cleaner',
    prod(
      percent(dm.passive2.atkSPD_),
      lookup(
        condA4Stacks,
        objKeyMap(a4StacksArr, (stack) => constant(stack)),
        naught
      )
    )
  )
)

const [condC2ChorusPath, condC2Chorus] = cond(key, 'c2Chorus')
const c2Team_stellarconduct_dmgInc_disp = infoMut(
  greaterEq(
    input.constellation,
    2,
    equal(
      condC2Chorus,
      'on',
      prod(percent(dm.constellation2.team_dmgInc), input.total.atk)
    )
  ),
  { path: 'stellarconduct_dmgInc', isTeamBuff: true }
)
const c2Team_stellarconduct_dmgInc = unequal(
  target.charKey,
  key,
  c2Team_stellarconduct_dmgInc_disp
)
const c2Self_stellarconduct_dmgInc = greaterEq(
  input.constellation,
  2,
  equal(
    condC2Chorus,
    'on',
    prod(
      compareEq(
        condForm,
        'cleaner',
        percent(dm.constellation2.cleaner_dmgInc),
        percent(dm.constellation2.team_dmgInc)
      ),
      input.total.atk
    )
  )
)

const c6Anchor_stellarconduct_specialDmg_ = greaterEq(
  input.constellation,
  6,
  equal(condAnchor, 'on', percent(dm.constellation6.stellarconduct_specialDmg_))
)
const c6Guard_stellarconduct_dmg_disp = greaterEq(
  input.constellation,
  6,
  equal(
    condForm,
    'guard',
    min(
      prod(
        percent(dm.constellation6.guard_stellarconduct_dmg_),
        input.total.atk,
        1 / dm.constellation6.guardAtkStep
      ),
      percent(dm.constellation6.guardMax_stellarconduct_dmg_)
    )
  ),
  { path: 'stellarconduct_dmg_', isTeamBuff: true }
)
const c6Guard_stellarconduct_dmg_ = equal(
  input.activeCharKey,
  target.charKey,
  c6Guard_stellarconduct_dmg_disp
)
const c6Cleaner = (perStep: number, max: number) =>
  greaterEq(
    input.constellation,
    6,
    equal(
      condForm,
      'cleaner',
      min(
        prod(
          percent(perStep),
          input.total.atk,
          1 / dm.constellation6.cleanerAtkStep
        ),
        percent(max)
      )
    )
  )
const c6Cleaner_critRate_ = c6Cleaner(
  dm.constellation6.cleaner_critRate_,
  dm.constellation6.cleanerMax_critRate_
)
const c6Cleaner_critDMG_ = c6Cleaner(
  dm.constellation6.cleaner_critDMG_,
  dm.constellation6.cleanerMax_critDMG_
)
const purgeAdditional = {
  premod: {
    stellarconduct_critRate_: c6Cleaner_critRate_,
    stellarconduct_critDMG_: c6Cleaner_critDMG_,
  },
}

const shield = shieldNodeTalent(
  'atk',
  dm.skill.shieldAtk_,
  dm.skill.shieldFlat,
  'skill'
)

const dmgFormulas = {
  normal: Object.fromEntries(
    dm.normal.hitArr.map((arr, i) => [i, dmgNode('atk', arr, 'normal')])
  ),
  charged: {
    spinDmg: dmgNode('atk', dm.charged.spinDmg, 'charged'),
    finalDmg: dmgNode('atk', dm.charged.finalDmg, 'charged'),
  },
  plunging: plungingDmgNodes('atk', dm.plunging),
  skill: {
    skillDmg: dmgNode('atk', dm.skill.skillDmg, 'skill'),
    coordinatedDmg: dmgNode('atk', dm.skill.coordinatedDmg, 'skill'),
    anchor1Dmg: dmgNode(
      'atk',
      dm.skill.anchorHitArr[0],
      'normal',
      hitEle.electro,
      undefined,
      'skill'
    ),
    anchor2Dmg: dmgNode(
      'atk',
      dm.skill.anchorHitArr[1],
      'normal',
      hitEle.electro,
      undefined,
      'skill'
    ),
    anchor3Dmg: dmgNode(
      'atk',
      dm.skill.anchorHitArr[2],
      'normal',
      hitEle.electro,
      undefined,
      'skill'
    ),
    anchor4Dmg: dmgNode(
      'atk',
      dm.skill.anchorHitArr[3],
      'normal',
      hitEle.electro,
      undefined,
      'skill'
    ),
    protectDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.protectDmg,
      'skill',
      'stellarconduct',
      'electro'
    ),
    purgeDmg: stellarTalentDmgNode(
      'atk',
      dm.skill.purgeDmg,
      'skill',
      'stellarconduct',
      'electro',
      purgeAdditional,
      purge_mult_
    ),
    shield,
    electroShield: shieldElement('electro', shield),
  },
  burst: {
    hit1Dmg: dmgNode('atk', dm.burst.hit1Dmg, 'burst'),
    hit1StellarconductDmg: equal(
      condA0StellarRadiance,
      'sc',
      stellarTalentDmgNode(
        'atk',
        dm.burst.hit1StellarconductDmg,
        'burst',
        'stellarconduct',
        'electro'
      )
    ),
    hit234Dmg: dmgNode('atk', dm.burst.hit234Dmg, 'burst'),
    hit5Dmg: dmgNode('atk', dm.burst.hit5Dmg, 'burst'),
    hit5StellarconductDmg: equal(
      condA0StellarRadiance,
      'sc',
      stellarTalentDmgNode(
        'atk',
        dm.burst.hit5StellarconductDmg,
        'burst',
        'stellarconduct',
        'electro'
      )
    ),
    guard_atk_disp,
  },
  passive3: {
    a0_stellarconduct_baseDmg_,
  },
  constellation2: {
    holdPurgeDmg: greaterEq(
      input.constellation,
      2,
      stellarTalentDmgNode(
        'atk',
        dm.skill.purgeDmg,
        'skill',
        'stellarconduct',
        'electro',
        purgeAdditional,
        prod(percent(dm.constellation2.holdMult), purge_mult_)
      )
    ),
  },
}
const burstC3 = greaterEq(input.constellation, 3, 3)
const skillC5 = greaterEq(input.constellation, 5, 3)

export const data = dataObjForCharacterSheet(key, dmgFormulas, {
  premod: {
    skillBoost: skillC5,
    burstBoost: burstC3,
    atk_: a4Guard_atk_,
    atkSPD_: a4Cleaner_atkSPD_,
    stellarconduct_dmgInc: c2Self_stellarconduct_dmgInc,
  },
  teamBuff: {
    premod: {
      stellarconduct_baseDmg_: a0_stellarconduct_baseDmg_,
      electro_enemyRes_: a1Anchor_electro_enemyRes_,
      cryo_enemyRes_: a1Anchor_cryo_enemyRes_,
      stellarconduct_dmgInc: c2Team_stellarconduct_dmgInc,
      stellarconduct_specialDmg_: c6Anchor_stellarconduct_specialDmg_,
      stellarconduct_dmg_: c6Guard_stellarconduct_dmg_,
    },
    total: {
      atk: guard_atk_disp,
    },
  },
  flags: {
    radiance: condA0StellarRadiance,
  },
})

const sheet: TalentSheet = {
  auto: ct.talentTem('auto', [
    {
      text: ct.chg('auto.fields.normal'),
    },
    {
      fields: dm.normal.hitArr.map((_, i) => ({
        node: infoMut(dmgFormulas.normal[i], {
          name: ct.chg(`auto.skillParams.${i}`),
          multi: i === 2 ? 2 : undefined,
        }),
      })),
    },
    {
      text: ct.chg('auto.fields.charged'),
    },
    {
      fields: [
        {
          node: infoMut(dmgFormulas.charged.spinDmg, {
            name: ct.chg('auto.skillParams.4'),
          }),
        },
        {
          node: infoMut(dmgFormulas.charged.finalDmg, {
            name: ct.chg('auto.skillParams.5'),
          }),
        },
        {
          text: ct.chg('auto.skillParams.6'),
          value: dm.charged.stam,
          unit: '/s',
        },
        {
          text: ct.chg('auto.skillParams.7'),
          value: dm.charged.duration,
          unit: 's',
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
          node: infoMut(dmgFormulas.skill.skillDmg, {
            name: ct.chg('skill.skillParams.0'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.protectDmg, {
            name: ct.chg('skill.skillParams.1'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.purgeDmg, {
            name: ct.chg('skill.skillParams.2'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.coordinatedDmg, {
            name: ct.chg('skill.skillParams.3'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.anchor1Dmg, {
            name: ct.chg('skill.skillParams.5'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.anchor2Dmg, {
            name: ct.chg('skill.skillParams.6'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.anchor3Dmg, {
            name: ct.chg('skill.skillParams.7'),
            multi: 2,
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.anchor4Dmg, {
            name: ct.chg('skill.skillParams.8'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.shield, {
            name: stg('dmgAbsorption'),
          }),
        },
        {
          node: infoMut(dmgFormulas.skill.electroShield, {
            name: st('dmgAbsorption.electro'),
          }),
        },
        {
          text: ct.chg('skill.skillParams.9'),
          value: dm.skill.anchorDuration,
          unit: 's',
        },
        {
          text: ct.chg('skill.skillParams.10'),
          value: dm.skill.protectCd,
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
      path: condFormPath,
      value: condForm,
      name: ct.ch('formCond'),
      teamBuff: true,
      states: {
        guard: {
          name: ct.ch('guard'),
          fields: [{ text: ct.ch('guardField') }],
        },
        cleaner: {
          name: ct.ch('cleaner'),
          fields: [{ text: ct.ch('cleanerField') }],
        },
      },
    }),
  ]),

  burst: ct.talentTem('burst', [
    {
      fields: [
        {
          node: infoMut(dmgFormulas.burst.hit1Dmg, {
            name: ct.ch('hit1Dmg'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.hit1StellarconductDmg, {
            name: ct.ch('hit1StellarconductDmg'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.hit234Dmg, {
            name: ct.chg('burst.skillParams.1'),
            multi: 3,
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.hit5Dmg, {
            name: ct.ch('hit5Dmg'),
          }),
        },
        {
          node: infoMut(dmgFormulas.burst.hit5StellarconductDmg, {
            name: ct.ch('hit5StellarconductDmg'),
          }),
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
      path: condBurstPath,
      value: condBurst,
      name: ct.ch('burstCond'),
      teamBuff: true,
      canShow: equal(condA0StellarRadiance, 'sc', 1),
      states: {
        on: {
          fields: [
            { node: guard_atk_disp },
            {
              node: infoMut(cleaner_purge_mult_disp, {
                name: ct.chg('burst.skillParams.5'),
                unit: '%',
                pivot: true,
              }),
            },
            {
              text: stg('duration'),
              value: dm.burst.duration,
              unit: 's',
            },
          ],
        },
      },
    }),
  ]),

  passive1: ct.talentTem('passive1', [
    ct.condTem('passive1', {
      path: condAnchorPath,
      value: condAnchor,
      name: ct.ch('anchorCond'),
      teamBuff: true,
      states: {
        on: {
          fields: [
            { node: a1Anchor_electro_enemyRes_ },
            { node: a1Anchor_cryo_enemyRes_ },
          ],
        },
      },
    }),
  ]),
  passive2: ct.talentTem('passive2', [
    ct.headerTem('passive2', {
      canShow: equal(condForm, 'guard', 1),
      fields: [{ node: a4Guard_atk_ }],
    }),
    ct.condTem('passive2', {
      path: condA4StacksPath,
      value: condA4Stacks,
      name: ct.ch('a4Cond'),
      canShow: equal(condForm, 'cleaner', 1),
      states: objKeyMap(a4StacksArr, (stack) => ({
        name: st('stack', { count: stack }),
        fields: [{ node: a4Cleaner_atkSPD_ }],
      })),
    }),
  ]),
  passive3: ct.talentTem('passive3', [
    ct.headerTem('passive3', {
      teamBuff: true,
      fields: [{ node: a0_stellarconduct_baseDmg_ }],
    }),
    ct.condTem('passive3', {
      path: condA0StellarRadiancePath,
      value: condA0StellarRadiance,
      teamBuff: true,
      name: st('elementalReaction.polestar.inside'),
      states: {
        sc: {
          fields: [
            {
              text: st('elementalReaction.stellar.gainRadianceSc'),
            },
          ],
        },
      },
    }),
  ]),
  constellation1: ct.talentTem('constellation1', [
    ct.fieldsTem('constellation1', {
      fields: [
        { text: st('talentEnhance.burst') },
        {
          text: stg('cd'),
          value: dm.constellation1.cd,
          unit: 's',
        },
      ],
    }),
  ]),
  constellation2: ct.talentTem('constellation2', [
    ct.fieldsTem('constellation2', {
      fields: [
        {
          node: infoMut(dmgFormulas.constellation2.holdPurgeDmg, {
            name: ct.ch('holdPurgeDmg'),
          }),
        },
      ],
    }),
    ct.condTem('constellation2', {
      path: condC2ChorusPath,
      value: condC2Chorus,
      name: ct.ch('c2Cond'),
      teamBuff: true,
      states: {
        on: {
          fields: [
            { node: c2Self_stellarconduct_dmgInc },
            { node: c2Team_stellarconduct_dmgInc_disp },
            {
              text: ct.ch('c2Stacks'),
              value: dm.constellation2.stacks,
            },
          ],
        },
      },
    }),
  ]),
  constellation3: ct.talentTem('constellation3', [
    { fields: [{ node: burstC3 }] },
  ]),
  constellation4: ct.talentTem('constellation4', [
    ct.fieldsTem('constellation4', {
      fields: [
        {
          text: stg('cd'),
          value: dm.constellation4.cd,
          unit: 's',
          fixed: 1,
        },
      ],
    }),
  ]),
  constellation5: ct.talentTem('constellation5', [
    { fields: [{ node: skillC5 }] },
  ]),
  constellation6: ct.talentTem('constellation6', [
    ct.headerTem('constellation6', {
      canShow: equal(condAnchor, 'on', 1),
      teamBuff: true,
      fields: [{ node: c6Anchor_stellarconduct_specialDmg_ }],
    }),
    ct.headerTem('constellation6', {
      canShow: equal(condForm, 'guard', 1),
      teamBuff: true,
      fields: [{ node: c6Guard_stellarconduct_dmg_disp }],
    }),
    ct.headerTem('constellation6', {
      canShow: equal(condForm, 'cleaner', 1),
      fields: [
        {
          node: infoMut(c6Cleaner_critRate_, {
            name: ct.ch('c6CritRate_'),
            unit: '%',
          }),
        },
        {
          node: infoMut(c6Cleaner_critDMG_, {
            name: ct.ch('c6CritDMG_'),
            unit: '%',
          }),
        },
      ],
    }),
  ]),
}
export default new CharacterSheet(sheet, data)
