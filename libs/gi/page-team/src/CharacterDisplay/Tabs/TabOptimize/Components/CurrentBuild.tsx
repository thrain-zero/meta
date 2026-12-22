import {
  CharacterCardEquipmentRow,
  CharacterCardStats,
} from '@genshin-optimizer/gi/ui'
import { Box } from '@mui/material'
import { memo } from 'react'

/** What the character wears now: the numbers to beat */
export const CurrentBuild = memo(function CurrentBuild() {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr' },
        gap: 2,
        alignItems: 'center',
      }}
    >
      <CharacterCardEquipmentRow />
      <CharacterCardStats bgt="dark" />
    </Box>
  )
})
