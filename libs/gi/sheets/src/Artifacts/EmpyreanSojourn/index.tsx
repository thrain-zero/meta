import type { ArtifactSetKey } from '@genshin-optimizer/gi/consts'
import type { Data } from '@genshin-optimizer/gi/wr'
import { greaterEq, input, percent } from '@genshin-optimizer/gi/wr'
import { ArtifactSheet } from '../ArtifactSheet'
import { dataObjForArtifactSheet } from '../dataUtil'
import type { SetEffectSheet } from '../IArtifactSheet'

const key: ArtifactSetKey = 'EmpyreanSojourn'

const set2 = greaterEq(input.artSet[key], 2, percent(0.2))
const set4_skill_dmg_ = greaterEq(input.artSet[key], 4, percent(0.25))
const set4_burst_dmg_ = greaterEq(input.artSet[key], 4, percent(0.25))

export const data: Data = dataObjForArtifactSheet(key, {
  premod: {
    enerRech_: set2,
    skill_dmg_: set4_skill_dmg_,
    burst_dmg_: set4_burst_dmg_,
  },
})

const sheet: SetEffectSheet = {
  2: { document: [{ fields: [{ node: set2 }] }] },
  4: {
    document: [
      { fields: [{ node: set4_skill_dmg_ }, { node: set4_burst_dmg_ }] },
    ],
  },
}
export default new ArtifactSheet(sheet, data)
