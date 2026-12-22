import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import type { MainStatKey } from '@genshin-optimizer/gi/consts'
import {
  allElementWithPhyKeys,
  artSlotMainKeys,
} from '@genshin-optimizer/gi/consts'
import {
  TeamCharacterContext,
  useDatabase,
  useOptConfig,
} from '@genshin-optimizer/gi/db-ui'
import { SlotIcon, StatIcon } from '@genshin-optimizer/gi/svgicons'
import { ArtifactStatWithUnit, OptionChips } from '@genshin-optimizer/gi/ui'
import { Box, Typography } from '@mui/material'
import { useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

const slots = ['sands', 'goblet', 'circlet'] as const

/** Main stats spelled out, with how many of each the player owns */
export default function MainStatSelectionCard({
  disabled = false,
  levels,
}: {
  disabled?: boolean
  /** count artifacts in this level range instead of the optimizer's own */
  levels?: [low: number, high: number]
}) {
  const { t } = useTranslation(['shell', 'artifact', 'statKey_gen'])
  const {
    teamChar: { optConfigId },
  } = useContext(TeamCharacterContext)
  const config = useOptConfig(optConfigId)!
  const { mainStatKeys } = config
  const [levelLow, levelHigh] = levels ?? [config.levelLow, config.levelHigh]
  const database = useDatabase()
  const arts = useDataManagerValues(database.arts)
  const counts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const { slotKey, mainStatKey, level } of arts) {
      if (level < levelLow || level > levelHigh) continue
      const key = `${slotKey}.${mainStatKey}`
      counts[key] = (counts[key] ?? 0) + 1
    }
    return counts
  }, [arts, levelLow, levelHigh])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      {slots.map((slotKey) => (
        <Box key={slotKey} role="group">
          <Typography
            variant="body2"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.75,
              mb: 0.75,
              fontWeight: 600,
              color: 'text.secondary',
            }}
          >
            <SlotIcon slotKey={slotKey} iconProps={{ fontSize: 'small' }} />
            {t(`artifact:slotName.${slotKey}`)}
          </Typography>
          <OptionChips<MainStatKey>
            disabled={disabled}
            value={mainStatKeys[slotKey] as MainStatKey[]}
            onChange={(value) =>
              database.optConfigs.set(optConfigId, {
                mainStatKeys: { ...mainStatKeys, [slotKey]: value },
              })
            }
            options={(artSlotMainKeys[slotKey] as readonly MainStatKey[]).map(
              (statKey) => {
                const element = allElementWithPhyKeys.find((ele) =>
                  statKey.startsWith(ele)
                )
                return {
                  value: statKey,
                  name: t(`statKey_gen:${statKey}`),
                  color: element,
                  icon: (
                    <StatIcon
                      statKey={statKey}
                      iconProps={{ fontSize: 'small', color: element }}
                    />
                  ),
                  label: element ? (
                    t(`shell:element.${element}`)
                  ) : (
                    <ArtifactStatWithUnit statKey={statKey} />
                  ),
                  count: counts[`${slotKey}.${statKey}`] ?? 0,
                }
              }
            )}
          />
        </Box>
      ))}
    </Box>
  )
}
