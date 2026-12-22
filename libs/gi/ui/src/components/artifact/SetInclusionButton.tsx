import {
  BlockIcon,
  CheckBoxIcon as CheckBox,
  CheckBoxOutlineBlankIcon as CheckBoxOutlineBlank,
  ShowChartIcon,
} from '@genshin-optimizer/common/svgicons'
import type { ArtSetExclusionKey } from '@genshin-optimizer/gi/db'
import { handleArtSetExclusion } from '@genshin-optimizer/gi/db'
import {
  TeamCharacterContext,
  useDatabase,
  useOptConfig,
} from '@genshin-optimizer/gi/db-ui'
import type { SxProps, Theme } from '@mui/material'
import { Button, ButtonGroup } from '@mui/material'
import { useContext } from 'react'
import { useTranslation } from 'react-i18next'

export function SetInclusionButton({
  setKey,
  buttonGroupSx,
}: {
  setKey: ArtSetExclusionKey
  buttonGroupSx?: SxProps<Theme>
}) {
  const { t } = useTranslation('sheet')
  const {
    teamChar: { optConfigId },
  } = useContext(TeamCharacterContext)
  const { artSetExclusion } = useOptConfig(optConfigId)!
  const setExclusionSet = artSetExclusion?.[setKey] ?? []
  const exclude2 = setExclusionSet.includes(2)
  const exclude4 = setExclusionSet.includes(4)
  const database = useDatabase()

  return (
    <ButtonGroup sx={buttonGroupSx} fullWidth>
      <Button
        startIcon={exclude2 ? <CheckBoxOutlineBlank /> : <CheckBox />}
        onClick={() =>
          database.optConfigs.set(optConfigId, {
            artSetExclusion: handleArtSetExclusion(artSetExclusion, setKey, 2),
          })
        }
        color={exclude2 ? 'secondary' : 'success'}
        endIcon={exclude2 ? <BlockIcon /> : <ShowChartIcon />}
      >
        {t('2set')}
      </Button>
      <Button
        startIcon={exclude4 ? <CheckBoxOutlineBlank /> : <CheckBox />}
        onClick={() =>
          database.optConfigs.set(optConfigId, {
            artSetExclusion: handleArtSetExclusion(artSetExclusion, setKey, 4),
          })
        }
        color={exclude4 ? 'secondary' : 'success'}
        endIcon={exclude4 ? <BlockIcon /> : <ShowChartIcon />}
      >
        {t('4set')}
      </Button>
    </ButtonGroup>
  )
}
