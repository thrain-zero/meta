import {
  CheckIcon,
  CloseIcon,
  InfoIcon,
} from '@genshin-optimizer/common/svgicons'
import type { SxProps, Theme } from '@mui/material'
import { Box, Link, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Parchment } from '../item/Parchment'

/** Tells new players which part of their account a UID can bring in */
export function UidScopeNotice({ sx }: { sx?: SxProps<Theme> }) {
  const { t } = useTranslation('shell')
  return (
    <Parchment
      role="note"
      sx={[
        {
          borderRadius: 1.25,
          p: 2,
          boxShadow: 'inset 0 0 0 3px #ece5d8, inset 0 0 0 4px #cdb98f',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Typography
        component="h3"
        sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}
      >
        <InfoIcon sx={{ color: 'accent.main' }} />
        {t('uid.scope.title')}
      </Typography>
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          m: 0,
          my: 1,
          p: 0,
          display: 'grid',
          gap: 0.75,
          '& li': { display: 'flex', gap: 1 },
          '& svg': { flexShrink: 0, fontSize: 22, mt: 0.125 },
        }}
      >
        <Typography component="li" variant="body2">
          <CheckIcon color="success" />
          {t('uid.scope.in')}
        </Typography>
        <Typography component="li" variant="body2">
          <CloseIcon color="error" />
          {t('uid.scope.out')}
        </Typography>
      </Box>
      <Link href="#/scanner" variant="body2" sx={{ fontWeight: 600 }}>
        {t('uid.scope.more')}
      </Link>
    </Parchment>
  )
}
