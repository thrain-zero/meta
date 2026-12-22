import { useDataEntryBase } from '@genshin-optimizer/common/database-ui'
import { CardThemed, DropdownButton } from '@genshin-optimizer/common/ui'
import { DAY_MS, timeString } from '@genshin-optimizer/common/util'
import { RESIN_RECH_MS } from '@genshin-optimizer/gi/consts'
import type { TimeZoneKey } from '@genshin-optimizer/gi/db'
import { timeZones } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { useNow } from '@genshin-optimizer/gi/ui'
import { Box, MenuItem, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'

const resetHour = 4

export default function TeyvatTime() {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const { timeZoneKey } = useDataEntryBase(database.displayTool)
  // Server time is kept as a UTC date shifted by the server's offset, so it
  // must always be read and formatted as UTC.
  const time = new Date(useNow() + timeZones[timeZoneKey])
  const reset = new Date(time)
  if (time.getUTCHours() >= resetHour) reset.setTime(reset.getTime() + DAY_MS)
  reset.setUTCHours(resetHour, 0, 0, 0)
  const remaining = reset.getTime() - time.getTime()

  return (
    <CardThemed
      sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="h6" component="h2" sx={{ flexGrow: 1 }}>
          {t('tools.serverTime')}
        </Typography>
        <DropdownButton size="small" title={timeZoneKey}>
          {Object.keys(timeZones).map((zoneKey) => (
            <MenuItem
              key={zoneKey}
              selected={timeZoneKey === zoneKey}
              onClick={() =>
                database.displayTool.set({
                  timeZoneKey: zoneKey as TimeZoneKey,
                })
              }
            >
              {zoneKey}
            </MenuItem>
          ))}
        </DropdownButton>
      </Box>
      <Box>
        <Typography
          sx={{ fontSize: '2.75rem', fontWeight: 700, lineHeight: 1.1 }}
        >
          {time.toLocaleTimeString([], { timeZone: 'UTC' })}
        </Typography>
        <Typography sx={{ color: 'text.secondary' }}>
          {time.toLocaleDateString([], { timeZone: 'UTC', dateStyle: 'full' })}
        </Typography>
      </Box>
      <Typography>
        {t('tools.reset', {
          time: timeString(remaining),
          resin: Math.floor(remaining / RESIN_RECH_MS),
        })}
      </Typography>
    </CardThemed>
  )
}
