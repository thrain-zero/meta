import type { ArtifactSetKey } from '@genshin-optimizer/gi/consts'
import type { Data } from '@genshin-optimizer/gi/wr'
import { equal, greaterEq, input, percent } from '@genshin-optimizer/gi/wr'
import { cond, trans } from '../../SheetUtil'
import { ArtifactSheet, setHeaderTemplate } from '../ArtifactSheet'
import { dataObjForArtifactSheet } from '../dataUtil'
import type { SetEffectSheet } from '../IArtifactSheet'

const key: ArtifactSetKey = 'EpochalAdvent'
const setHeader = setHeaderTemplate(key)
const [, trm] = trans('artifact', key)

const set2 = greaterEq(input.artSet[key], 2, percent(0.18))

const [condStarsparkPath, condStarspark] = cond(key, 'starspark')
const starspark = () =>
  greaterEq(input.artSet[key], 4, equal(condStarspark, 'on', percent(0.2)))
const set4_cryo_critRate_ = starspark()
// Added on top of `cryo_critRate_`, and only for Cryo Stellar Glimmer DMG
const set4_stellarconduct_cryo_critRate_ = starspark()
const set4_stellarswirl_cryo_critRate_ = starspark()

export const data: Data = dataObjForArtifactSheet(key, {
  premod: {
    atk_: set2,
    cryo_critRate_: set4_cryo_critRate_,
    stellarconduct_cryo_critRate_: set4_stellarconduct_cryo_critRate_,
    stellarswirl_cryo_critRate_: set4_stellarswirl_cryo_critRate_,
  },
})

const sheet: SetEffectSheet = {
  2: { document: [{ fields: [{ node: set2 }] }] },
  4: {
    document: [
      {
        header: setHeader(4),
        path: condStarsparkPath,
        value: condStarspark,
        name: trm('starsparkCond'),
        states: {
          on: {
            fields: [
              { node: set4_cryo_critRate_ },
              { node: set4_stellarconduct_cryo_critRate_ },
              { node: set4_stellarswirl_cryo_critRate_ },
            ],
          },
        },
      },
    ],
  },
}
export default new ArtifactSheet(sheet, data)
