import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import { CloseIcon } from '@genshin-optimizer/common/svgicons'
import {
  CardThemed,
  ImgIcon,
  ModalWrapper,
  OptionRow,
  tokens,
} from '@genshin-optimizer/common/ui'
import { artifactDefIcon } from '@genshin-optimizer/gi/assets'
import type { ArtifactSetKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import type { ArtSetExclusion, SetChoice } from '@genshin-optimizer/gi/db'
import { getSetChoice, toggleSetChoice } from '@genshin-optimizer/gi/db'
import {
  TeamCharacterContext,
  useDatabase,
  useDBMeta,
  useOptConfig,
} from '@genshin-optimizer/gi/db-ui'
import { getArtSheet } from '@genshin-optimizer/gi/sheets'
import type { dataContextObj } from '@genshin-optimizer/gi/ui'
import {
  ArtifactSetName,
  DataContext,
  SearchField,
  SetEffectDisplay,
} from '@genshin-optimizer/gi/ui'
import { setKeysByRarities } from '@genshin-optimizer/gi/util'
import {
  Box,
  Button,
  CardContent,
  Divider,
  IconButton,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useContext, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ArtifactSetConfig, {
  useAllSetsContext,
} from './CharacterDisplay/Tabs/TabOptimize/Components/ArtifactSetConfig'

type SetKey = SetChoice['setKey']
/** More than this, and it is easier to say how many than which */
const maxNamed = 4

const setKeys = Object.values(setKeysByRarities)
  .reverse()
  .flat()
  .filter((key): key is SetKey => !key.startsWith('Prayers'))

/**
 * Chooses the sets that Optimize may use for a team member. It is the set
 * filter of the Optimize tab, in a simpler form.
 */
export function ArtifactSetPicker({
  children,
}: {
  /** Another way to open it */
  children?: (choice: SetChoice[] | undefined, open: () => void) => ReactNode
} = {}) {
  const { t } = useTranslation(['shell', 'artifactNames_gen'])
  const {
    teamChar: { optConfigId },
  } = useContext(TeamCharacterContext)
  const { artSetExclusion } = useOptConfig(optConfigId)!
  const [open, setOpen] = useState(false)
  const choice = useMemo(() => getSetChoice(artSetExclusion), [artSetExclusion])
  return (
    <>
      {children ? (
        children(choice, () => setOpen(true))
      ) : (
        <OptionRow
          title={t('setPicker.row')}
          value={<ChoiceSummary choice={choice} />}
          onClick={() => setOpen(true)}
        />
      )}
      <ModalWrapper
        open={open}
        onClose={() => setOpen(false)}
        containerProps={{ maxWidth: 'md' }}
      >
        <Suspense fallback={null}>
          <PickerCard
            artSetExclusion={artSetExclusion}
            choice={choice}
            onClose={() => setOpen(false)}
          />
        </Suspense>
      </ModalWrapper>
    </>
  )
}

function ChoiceSummary({ choice }: { choice: SetChoice[] | undefined }) {
  const { t } = useTranslation('shell')
  if (!choice) return t('setPicker.any')
  if (!choice.length) return t('setPicker.none')
  if (choice.length > maxNamed)
    return t('setPicker.some', { count: choice.length })
  return choice.map(({ setKey, nums }) => (
    <Box
      key={setKey}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 0.75,
      }}
    >
      <ImgIcon src={artifactDefIcon(setKey)} size={1.75} />
      <span>
        <ArtifactSetName setKey={setKey} />{' '}
        <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
          ({nums.join('/')})
        </Box>
      </span>
    </Box>
  ))
}

function PickerCard({
  artSetExclusion,
  choice,
  onClose,
}: {
  artSetExclusion: ArtSetExclusion
  choice: SetChoice[] | undefined
  onClose: () => void
}) {
  const { t } = useTranslation(['shell', 'artifactNames_gen', 'charNames_gen'])
  const database = useDatabase()
  const { gender } = useDBMeta()
  const {
    teamChar: { key: characterKey, optConfigId },
  } = useContext(TeamCharacterContext)
  const allSetsContext = useAllSetsContext()
  const [search, setSearch] = useState('')
  const setExclusion = (artSetExclusion: ArtSetExclusion) =>
    database.optConfigs.set(optConfigId, { artSetExclusion })

  const arts = useDataManagerValues(database.arts)
  const owned = useMemo(() => {
    const owned: Partial<Record<ArtifactSetKey, Set<string>>> = {}
    for (const { setKey, slotKey } of arts) {
      const slots = owned[setKey] ?? new Set()
      owned[setKey] = slots.add(slotKey)
    }
    return owned
  }, [arts])
  const slotsOf = (key: SetKey) => owned[key]?.size ?? 0

  const query = search.trim().toLowerCase()
  const shown = setKeys
    .filter(
      (key) =>
        !query ||
        t(`artifactNames_gen:${key}`).toLowerCase().includes(query) ||
        key.toLowerCase().includes(query)
    )
    // Sets the player can wear come first
    .sort((a, b) => +(slotsOf(b) >= 2) - +(slotsOf(a) >= 2))
  return (
    <CardThemed>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="h6" component="h2" sx={{ flexGrow: 1 }}>
          {t('setPicker.title', {
            name: t(
              `charNames_gen:${charKeyToLocGenderedCharKey(characterKey, gender)}`
            ),
          })}
        </Typography>
        <IconButton onClick={onClose} aria-label={t('common.close')}>
          <CloseIcon />
        </IconButton>
      </CardContent>
      <Divider />
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('setPicker.help')}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1.5,
          }}
        >
          <SearchField
            value={search}
            onChange={setSearch}
            label={t('setPicker.search')}
            sx={{ flex: '1 1 220px' }}
          />
          <Button disabled={!choice} onClick={() => setExclusion({})}>
            {t('setPicker.clear')}
          </Button>
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
            gap: 1,
            alignItems: 'start',
          }}
        >
          {shown.map((setKey) => (
            <SetRow
              key={setKey}
              setKey={setKey}
              // Any set: nothing is marked, so the first click means "only this"
              detailed={!!choice && choice.length <= maxNamed}
              nums={choice?.find((set) => set.setKey === setKey)?.nums ?? []}
              slots={slotsOf(setKey)}
              allSetsContext={allSetsContext}
              onToggle={(num) =>
                setExclusion(toggleSetChoice(artSetExclusion, setKey, num))
              }
            />
          ))}
        </Box>
        {!shown.length && <Typography>{t('setPicker.noMatch')}</Typography>}
        <ArtifactSetConfig title={t('setPicker.more')} />
      </CardContent>
    </CardThemed>
  )
}

function SetRow({
  setKey,
  nums,
  detailed,
  slots,
  allSetsContext,
  onToggle,
}: {
  setKey: SetKey
  nums: number[]
  /** Also show the effects to switch on */
  detailed: boolean
  slots: number
  allSetsContext: dataContextObj
  onToggle: (num: 2 | 4) => void
}) {
  const { t } = useTranslation('shell')
  const missing = nums.find((num) => slots < num)
  // Effects to switch on, so that Optimize counts them
  const effects = ([2, 4] as const).filter(
    (num) =>
      detailed &&
      nums.some((chosen) => chosen >= num) &&
      getArtSheet(setKey).setEffects[num]?.document.some(
        (doc) => 'states' in doc
      )
  )
  return (
    <Box
      role="group"
      aria-labelledby={`set-${setKey}`}
      sx={{
        p: 1,
        borderRadius: 1,
        bgcolor: nums.length ? tokens.accentSoft : tokens.tint,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <ImgIcon
          src={artifactDefIcon(setKey)}
          size={2.75}
          sx={{ opacity: slots >= 2 ? 1 : 0.5, m: 0 }}
        />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            id={`set-${setKey}`}
            sx={{ fontWeight: 600, lineHeight: 1.25 }}
          >
            <ArtifactSetName setKey={setKey} />
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: missing ? 'warning.main' : 'text.secondary' }}
          >
            {missing
              ? t('setPicker.few', { num: missing })
              : t('setPicker.owned', { slots })}
          </Typography>
        </Box>
        {([2, 4] as const).map((num) => (
          <Button
            key={num}
            size="small"
            role="checkbox"
            aria-checked={nums.includes(num)}
            aria-label={t(num === 2 ? 'setPicker.two' : 'setPicker.four')}
            title={t(num === 2 ? 'setPicker.two' : 'setPicker.four')}
            color={nums.includes(num) ? 'accent' : 'primary'}
            variant={nums.includes(num) ? 'contained' : 'outlined'}
            onClick={() => onToggle(num)}
            sx={{ minWidth: 44, minHeight: 40, flexShrink: 0 }}
          >
            {num}
          </Button>
        ))}
      </Box>
      {!!effects.length && (
        <DataContext.Provider value={allSetsContext}>
          <Typography variant="body2">{t('setPicker.effects')}</Typography>
          {effects.map((num) => (
            <SetEffectDisplay
              key={num}
              setKey={setKey}
              setNumKey={num}
              hideHeader
            />
          ))}
        </DataContext.Provider>
      )}
    </Box>
  )
}
