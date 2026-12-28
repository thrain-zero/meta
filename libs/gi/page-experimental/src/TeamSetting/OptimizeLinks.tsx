import { CardThemed } from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import { CharacterAvatar } from '@genshin-optimizer/gi/ui'
import type { SxProps, Theme } from '@mui/material'
import { alpha, Box, Button, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

/** A box for each member, with the way to their optimizer in this team */
export function OptimizeLinks({
  teamId,
  characterKeys,
  sx,
}: {
  teamId: string
  characterKeys: CharacterKey[]
  sx?: SxProps<Theme>
}) {
  const { t } = useTranslation(['ui', 'shell', 'charNames_gen'])
  const { gender } = useDBMeta()
  return (
    <Box
      component="nav"
      aria-label={t('ui:tabs.optimize')}
      sx={[
        {
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fill, minmax(min(100%, 250px), 1fr))',
          gap: 1,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {characterKeys.map((key) => {
        const name = t(
          `charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`
        )
        return (
          <CardThemed
            key={key}
            sx={(theme) => ({
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              p: 1.25,
              borderColor: alpha(theme.palette[getCharEle(key)].main, 0.4),
            })}
          >
            <CharacterAvatar characterKey={key} size={48} />
            <Typography
              sx={{
                flexGrow: 1,
                minWidth: 0,
                fontWeight: 600,
                lineHeight: 1.25,
                overflowWrap: 'anywhere',
                color: (theme) => theme.palette[getCharEle(key)].main,
              }}
            >
              {name}
            </Typography>
            <Button
              color="accent"
              size="small"
              component={RouterLink}
              to={`/experimental/${teamId}/${key}/optimize`}
              aria-label={t('shell:search.optimize', { name })}
              sx={{ flexShrink: 0 }}
            >
              {t('ui:tabs.optimize')}
            </Button>
          </CardThemed>
        )
      })}
    </Box>
  )
}
