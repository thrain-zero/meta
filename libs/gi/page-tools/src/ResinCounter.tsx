import { CardThemed, ImgIcon } from '@genshin-optimizer/common/ui'
import { timeString } from '@genshin-optimizer/common/util'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import { RESIN_MAX } from '@genshin-optimizer/gi/db'
import { useResin } from '@genshin-optimizer/gi/ui'
import { Box, Button, InputBase, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

const spend = [20, 30, 40, 60]
const MAX_ORIGINAL_RESIN = 2000

export default function ResinCounter() {
  const { t } = useTranslation('shell')
  const { resin, nextAt, fullAt, now, setResin } = useResin()
  const full = new Date(fullAt)
  const fullTime = full.toLocaleString([], {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
  return (
    <CardThemed
      sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      <Typography variant="h6" component="h2">
        {t('tools.resin')}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
        <Box sx={{ alignSelf: 'center', fontSize: '1.5rem', lineHeight: 1 }}>
          <ImgIcon src={imgAssets.resin.fragile} size={1.6} />
        </Box>
        <InputBase
          type="number"
          value={resin}
          inputProps={{
            min: 0,
            max: MAX_ORIGINAL_RESIN,
            'aria-label': t('tools.resin'),
          }}
          onChange={(e) => {
            const value = Number.parseInt(e.target.value || '0')
            if (value >= 0 && value <= MAX_ORIGINAL_RESIN) setResin(value)
          }}
          sx={{
            width: '4ch',
            fontSize: '2.75rem',
            fontWeight: 700,
            lineHeight: 1,
            '& input': { textAlign: 'right', p: 0 },
          }}
        />
        <Typography sx={{ color: 'text.secondary', fontSize: '1.25rem' }}>
          / {RESIN_MAX}
        </Typography>
      </Box>
      <Typography sx={{ color: 'text.secondary' }}>
        {nextAt === undefined
          ? t('tools.resinFull')
          : t('tools.resinNext', {
              next: timeString(nextAt - now),
              full: fullTime,
            })}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {spend.map((amount) => (
          <Button
            key={amount}
            disabled={resin < amount}
            onClick={() => setResin(resin - amount)}
          >
            −{amount}
          </Button>
        ))}
        <Button onClick={() => setResin(resin + 60)} disabled={resin >= 1940}>
          +60
        </Button>
        <Button onClick={() => setResin(0)} disabled={!resin}>
          {t('tools.resinEmpty')}
        </Button>
        <Button
          onClick={() => setResin(RESIN_MAX)}
          disabled={resin >= RESIN_MAX}
        >
          {t('tools.resinFill')}
        </Button>
      </Box>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {t('tools.resinNote')}
      </Typography>
    </CardThemed>
  )
}
