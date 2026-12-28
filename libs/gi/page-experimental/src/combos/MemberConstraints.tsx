import {
  DeleteForeverIcon,
  ExpandMoreIcon,
} from '@genshin-optimizer/common/svgicons'
import { NumberInputLazy } from '@genshin-optimizer/common/ui'
import { objPathValue } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { StatFilters } from '@genshin-optimizer/gi/db'
import {
  useCharMeta,
  useDatabase,
  useOptConfig,
  useTeamChar,
} from '@genshin-optimizer/gi/db-ui'
import { TargetSelectorModal } from '@genshin-optimizer/gi/page-team'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import {
  DataContext,
  NodeFieldDisplayText,
  OptTargetContext,
  resolveInfo,
} from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import {
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material'
import { useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import {
  followTrials,
  getConstraints,
  setConstraints,
  trialSnapshot,
} from './trialDatabase'

const commonStats = [
  'hp',
  'atk',
  'def',
  'eleMas',
  'enerRech_',
  'critRate_',
  'critDMG_',
  'heal_',
].map((key) => ['basic', key])
const excludeSections = ['custom', 'bonusStats', 'character', 'teamBuff']

/** What the player asks of a member's stats, on this page only */
export function useConstraints(teamCharId: string) {
  const database = useDatabase()
  const snapshot = useSyncExternalStore(followTrials, () =>
    trialSnapshot(database)
  )
  const optConfig = useOptConfig(useTeamChar(teamCharId)?.optConfigId ?? '')
  return useMemo(
    () => getConstraints(database, teamCharId),
    [database, teamCharId, snapshot, optConfig]
  )
}

/** The least a stat should be, or the one stat to raise as far as possible */
export function MemberConstraints({
  characterKey,
  name,
  teamCharId,
  teamData,
}: {
  characterKey: CharacterKey
  name: string
  teamCharId: string
  teamData?: TeamData
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const { statFilters, max } = useConstraints(teamCharId)
  const { statsOnly } = useCharMeta(characterKey)
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [showMore, setShowMore] = useState(false)
  const picked = useRef<string | undefined>(undefined)
  const data = teamData?.[characterKey]?.target
  const dataContext = useMemo(
    () => data && teamData && { data, teamData, compareData: undefined },
    [data, teamData]
  )
  const targetContext = useMemo(
    () => ({ target: undefined, scalesWith: new Set<never>(), statsOnly }),
    [statsOnly]
  )
  if (!data || !dataContext) return null

  const nodeOf = (path: string[]) =>
    objPathValue(data.getDisplay(), path) as CalcResult | undefined
  const currentValue = (node: CalcResult) =>
    resolveInfo(node.info).unit === '%' ? node.value * 100 : node.value
  const maxKey = max && JSON.stringify(max)
  // Limits on damage don't count while the damage is turned off
  const shown = Object.entries(statFilters).filter(
    ([key]) => !statsOnly || JSON.parse(key)[0] === 'basic'
  )
  const rows = shown.flatMap(([key, settings]) =>
    settings.map((setting, index) => ({ key, setting, index }))
  )
  // Its limit may have been deleted on the Optimize tab
  if (maxKey && !rows.some(({ key }) => key === maxKey))
    rows.push({ key: maxKey, setting: { value: 0, disabled: true }, index: 0 })

  const save = (statFilters: StatFilters, max: string[] | undefined) =>
    setConstraints(database, teamCharId, { statFilters, max })
  const change = (
    key: string,
    index: number,
    change: Partial<StatFilters[string][number]>
  ) => ({
    ...statFilters,
    [key]: statFilters[key].map((setting, i) =>
      i === index ? { ...setting, ...change } : setting
    ),
  })
  const add = (path: string[]) => {
    const key = JSON.stringify(path)
    picked.current = key
    const node = nodeOf(path)
    if (statFilters[key]?.length || !node) return
    // What the character has now can always be reached
    const value = Math.floor(currentValue(node))
    save({ ...statFilters, [key]: [{ value, disabled: false }] }, max)
  }
  const remove = (key: string, index: number) => {
    const { [key]: settings, ...others } = statFilters
    const rest = (settings ?? []).filter((_, i) => i !== index)
    save(
      rest.length ? { ...others, [key]: rest } : others,
      key === maxKey ? undefined : max
    )
  }
  const toggleMax = (key: string) => {
    const isMax = key === maxKey
    // The typed values of the stats come back when they are no longer on Max
    const setOff = (filters: StatFilters, key: string, disabled: boolean) =>
      filters[key]
        ? {
            ...filters,
            [key]: filters[key].map((setting) => ({ ...setting, disabled })),
          }
        : filters
    const back = maxKey ? setOff(statFilters, maxKey, false) : statFilters
    save(
      isMax ? back : setOff(back, key, true),
      isMax ? undefined : JSON.parse(key)
    )
  }
  const inputId = (key: string, index: number) => `${id}${key}${index}`

  return (
    <Box
      sx={{
        borderTop: '1px solid',
        borderColor: 'divider',
        pt: 0.5,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Button
        ref={button}
        variant="text"
        color="inherit"
        aria-haspopup="menu"
        aria-expanded={open}
        endIcon={
          <ExpandMoreIcon
            sx={{ transform: open ? 'rotate(180deg)' : undefined }}
          />
        }
        onClick={() => setOpen(true)}
        sx={{ justifyContent: 'space-between', px: 1, mx: -1 }}
      >
        {t('experimental.constraints.title')}
      </Button>
      <Menu
        open={open}
        anchorEl={button.current}
        onClose={() => setOpen(false)}
        disableRestoreFocus={!!picked.current}
        slotProps={{
          paper: { sx: { width: 320, maxWidth: 'calc(100vw - 32px)' } },
          transition: {
            // Go on with typing the value
            onExited: () => {
              const key = picked.current
              picked.current = undefined
              if (key) document.getElementById(inputId(key, 0))?.focus()
            },
          },
        }}
      >
        <Typography
          component="li"
          role="presentation"
          variant="body2"
          sx={{ px: 2, pb: 1, color: 'text.secondary' }}
        >
          {t('experimental.constraints.pick', { name })}
        </Typography>
        {commonStats.map((path) => {
          const node = nodeOf(path)
          return (
            node && (
              <MenuItem
                key={path[1]}
                selected={rows.some(({ key }) => key === JSON.stringify(path))}
                onClick={() => {
                  add(path)
                  setOpen(false)
                }}
              >
                <NodeFieldDisplayText node={node} />
              </MenuItem>
            )
          )
        })}
        <Divider />
        <MenuItem
          onClick={() => {
            setOpen(false)
            setShowMore(true)
          }}
          sx={{ fontWeight: 600 }}
        >
          {t('experimental.constraints.more')}
        </MenuItem>
      </Menu>
      <DataContext.Provider value={dataContext}>
        <OptTargetContext.Provider value={targetContext}>
          <TargetSelectorModal
            show={showMore}
            onClose={() => setShowMore(false)}
            showEmptyTargets
            excludeSections={excludeSections}
            setTarget={(path) => {
              add(path)
              picked.current = undefined
              setShowMore(false)
            }}
          />
        </OptTargetContext.Provider>
      </DataContext.Provider>
      {rows.map(({ key, setting, index }) => {
        const node = nodeOf(JSON.parse(key))
        if (!node) return null
        const info = resolveInfo(node.info)
        const isPercent = info.unit === '%'
        const isMax = key === maxKey
        const now = currentValue(node)
        const label = [info.name, info.textSuffix]
          .filter((part) => typeof part === 'string')
          .join(' ')
        return (
          <Box
            key={key + index}
            role="group"
            aria-label={label || undefined}
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1,
              py: 0.75,
            }}
          >
            <Box sx={{ flex: '1 1 120px', minWidth: 0 }}>
              <NodeFieldDisplayText node={node} />
              <Typography
                variant="body2"
                sx={{
                  color:
                    !isMax && !setting.disabled && now < setting.value
                      ? 'warning.main'
                      : 'text.secondary',
                }}
              >
                {t('experimental.constraints.now', {
                  value: isPercent
                    ? `${now.toFixed(1)}%`
                    : Math.round(now).toLocaleString('en-US'),
                })}
              </Typography>
            </Box>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                ml: 'auto',
              }}
            >
              {!isMax && (
                <NumberInputLazy
                  float
                  size="small"
                  id={inputId(key, index)}
                  label={t('experimental.constraints.atLeast')}
                  value={setting.value}
                  onChange={(value) =>
                    value !== setting.value &&
                    save(change(key, index, { value, disabled: false }), max)
                  }
                  slotProps={{
                    htmlInput: { min: 0, inputMode: 'decimal' },
                    input: isPercent
                      ? {
                          endAdornment: (
                            <InputAdornment position="end" sx={{ ml: 0.25 }}>
                              %
                            </InputAdornment>
                          ),
                        }
                      : {},
                  }}
                  sx={{ width: 104 }}
                />
              )}
              <Button
                size="small"
                variant={isMax ? 'contained' : 'outlined'}
                color={isMax ? 'accent' : 'inherit'}
                aria-pressed={isMax}
                aria-label={t('experimental.constraints.maxOf', {
                  stat: label,
                })}
                onClick={() => toggleMax(key)}
                sx={{ minWidth: 56 }}
              >
                {t('experimental.constraints.max')}
              </Button>
              <IconButton
                size="small"
                aria-label={t('experimental.constraints.remove', {
                  stat: label,
                })}
                onClick={() => remove(key, index)}
              >
                <DeleteForeverIcon />
              </IconButton>
            </Box>
            {isMax && (
              <Typography variant="body2" sx={{ flexBasis: '100%' }}>
                {t(
                  statsOnly
                    ? 'experimental.constraints.maxHelpStats'
                    : 'experimental.constraints.maxHelp',
                  { name }
                )}
              </Typography>
            )}
            {!isMax && setting.disabled && (
              <Typography variant="body2" sx={{ flexBasis: '100%' }}>
                {t('experimental.constraints.off')}{' '}
                <Button
                  size="small"
                  variant="text"
                  onClick={() =>
                    save(change(key, index, { disabled: false }), max)
                  }
                >
                  {t('experimental.constraints.on')}
                </Button>
              </Typography>
            )}
          </Box>
        )
      })}
    </Box>
  )
}
