import type { WeaponKey } from '@genshin-optimizer/gi/consts'
import {
  constant,
  equal,
  infoMut,
  input,
  lookup,
  naught,
  one,
  prod,
  subscript,
  sum,
  target,
  unequalStr,
} from '@genshin-optimizer/gi/wr'
import { cond, nonStackBuff, st, stg, trans } from '../../../SheetUtil'
import type { IWeaponSheet } from '../../IWeaponSheet'
import { dataObjForWeaponSheet } from '../../util'
import { headerTemplate, WeaponSheet } from '../../WeaponSheet'

const key: WeaponKey = 'TorrentsOfSpring'
const [, trm] = trans('weapon', key)

const atk_arr = [-1, 0.16, 0.2, 0.24, 0.28, 0.32]
const stellarconduct_dmg_arr = [-1, 0.2, 0.25, 0.3, 0.35, 0.4]

const atk_ = infoMut(subscript(input.weapon.refinement, atk_arr), {
  path: 'atk_',
})

const [condMeasurePath, condMeasure] = cond(key, 'measure')
const measure_atk_ = equal(
  condMeasure,
  'enhanced',
  subscript(input.weapon.refinement, atk_arr),
  { path: 'atk_' }
)
const buffWrite = unequalStr(condMeasure, undefined, input.charKey)
const [stellarconduct_dmg_disp, stellarconduct_dmg_inactive] = nonStackBuff(
  'torrentsofspring',
  'stellarconduct_dmg_',
  prod(
    subscript(input.weapon.refinement, stellarconduct_dmg_arr, { unit: '%' }),
    lookup(condMeasure, { on: one, enhanced: constant(2) }, naught)
  )
)
const stellarconduct_dmg_ = equal(
  input.activeCharKey,
  target.charKey,
  stellarconduct_dmg_disp
)

const data = dataObjForWeaponSheet(key, {
  premod: {
    atk_: sum(atk_, measure_atk_),
  },
  teamBuff: {
    premod: {
      stellarconduct_dmg_,
    },
    nonStacking: {
      torrentsofspring: buffWrite,
    },
  },
})

const measureFields = [
  { node: measure_atk_ },
  {
    node: infoMut(stellarconduct_dmg_disp, {
      path: 'stellarconduct_dmg_',
      isTeamBuff: true,
    }),
  },
  { node: stellarconduct_dmg_inactive },
  { text: stg('duration'), value: 15, unit: 's' },
]
const sheet: IWeaponSheet = {
  document: [
    {
      header: headerTemplate(key, st('base')),
      fields: [
        {
          node: atk_,
        },
      ],
    },
    {
      value: condMeasure,
      path: condMeasurePath,
      header: headerTemplate(key, st('conditional')),
      name: trm('measureCond'),
      teamBuff: true,
      states: {
        on: {
          name: st('hitOp.electro'),
          fields: measureFields,
        },
        enhanced: {
          name: trm('enhanced'),
          fields: measureFields,
        },
      },
    },
  ],
}
export default new WeaponSheet(sheet, data)
