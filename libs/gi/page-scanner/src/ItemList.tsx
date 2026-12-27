import { CardThemed, SqBadge, tokens } from '@genshin-optimizer/common/ui'
import { getUnitStr } from '@genshin-optimizer/common/util'
import { artifactAsset, weaponAsset } from '@genshin-optimizer/gi/assets'
import type { CharacterKey, LocationKey } from '@genshin-optimizer/gi/consts'
import {
  allArtifactSlotKeys,
  charKeyToLocCharKey,
} from '@genshin-optimizer/gi/consts'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import type { IArtifact, ISubstat, IWeapon } from '@genshin-optimizer/gi/good'
import { KeyMap } from '@genshin-optimizer/gi/keymap'
import { allStats } from '@genshin-optimizer/gi/stats'
import { CharIconSide, LocationAutocomplete } from '@genshin-optimizer/gi/ui'
import { artDisplayValue } from '@genshin-optimizer/gi/util'
import {
  Box,
  Button,
  Checkbox,
  Popover,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ScannedItem } from './scan/scan'

const pageSize = 60

/** Who can hold this item. Anyone can wear an artifact. */
export const canWear = (weapon?: IWeapon) => (character: CharacterKey) =>
  !weapon ||
  allStats.char.data[charKeyToLocCharKey(character)].weaponType ===
    allStats.weapon.data[weapon.key].weaponType

function useWearerName() {
  const { t } = useTranslation('charNames_gen')
  return (location: LocationKey) =>
    location === 'Traveler'
      ? (KeyMap.getStr('travelerName') ?? 'Traveler')
      : t(`charNames_gen:${location}`)
}

/** Items from a scan with a tick box each. Unsure ones show their picture. */
export function ItemList({
  title,
  items,
  left,
  onToggle,
  onWearer,
}: {
  title: string
  items: ScannedItem[]
  left: ReadonlySet<number>
  onToggle: (id: number) => void
  onWearer: (id: number, location: LocationKey) => void
}) {
  const [shown, setShown] = useState(pageSize)
  const [wornOnly, setWornOnly] = useState(false)
  const [picking, setPicking] = useState<{ id: number; anchor: HTMLElement }>()
  // The last three are for the picker. Loading them only once it opens would
  // blank the page for a moment and lose the place in the list.
  const { t } = useTranslation([
    'page_scanner',
    'shell',
    'ui',
    'artifact',
    'charNames_gen',
  ])
  const nameOf = useWearerName()
  const worn = items.filter(({ item }) => item.location)
  const slotOf = (item: ScannedItem) =>
    item.kind === 'artifact'
      ? allArtifactSlotKeys.indexOf(item.item.slotKey)
      : 0
  // What one character wears belongs together
  const list = wornOnly
    ? worn.sort(
        (a, b) =>
          nameOf(a.item.location).localeCompare(nameOf(b.item.location)) ||
          slotOf(a) - slotOf(b)
      )
    : items
  const picked = items.find(({ id }) => id === picking?.id)
  return (
    <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h5" component="h2">
        {title}
      </Typography>
      <Typography sx={{ color: 'text.secondary' }}>
        {t('done.worn', {
          count: worn.length,
          characters: new Set(worn.map(({ item }) => item.location)).size,
        })}{' '}
        {t('done.wornDesc')}
      </Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={wornOnly}
        aria-label={t('done.show')}
        onChange={(_, value: boolean | null) => {
          if (value === null) return
          setWornOnly(value)
          setShown(pageSize)
        }}
        sx={{ mt: 1.5 }}
      >
        <ToggleButton value={false}>
          {t('done.all')} ({items.length})
        </ToggleButton>
        <ToggleButton value={true}>
          {t('done.equipped')} ({worn.length})
        </ToggleButton>
      </ToggleButtonGroup>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fill, minmax(min(290px, 100%), 1fr))',
          gap: 1,
          mt: 1.5,
        }}
      >
        {list.slice(0, shown).map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            on={!left.has(item.id)}
            onToggle={() => onToggle(item.id)}
            onPick={(anchor) => setPicking({ id: item.id, anchor })}
          />
        ))}
      </Box>
      {list.length > shown && (
        <Button
          fullWidth
          sx={{ mt: 1.5 }}
          onClick={() => setShown((s) => s + pageSize * 3)}
        >
          {t('shell:common.more')} ({list.length - shown})
        </Button>
      )}
      <Popover
        open={!!picked}
        anchorEl={picking?.anchor}
        onClose={() => setPicking(undefined)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { border: `1px solid ${tokens.line}` } } }}
      >
        {picked && (
          <Box sx={{ p: 2, width: 300, maxWidth: '100%' }}>
            <Typography sx={{ fontWeight: 650, mb: 1 }}>
              {t('issue.location')}
            </Typography>
            <LocationAutocomplete
              location={picked.item.location}
              setLocation={(location) => {
                onWearer(picked.id, location)
                setPicking(undefined)
              }}
              filter={canWear(
                picked.kind === 'weapon' ? picked.item : undefined
              )}
            />
          </Box>
        )}
      </Popover>
    </CardThemed>
  )
}

function ItemRow({
  item,
  on,
  onToggle,
  onPick,
}: {
  item: ScannedItem
  on: boolean
  onToggle: () => void
  onPick: (anchor: HTMLElement) => void
}) {
  const { t } = useTranslation([
    'page_scanner',
    'weaponNames_gen',
    'artifactNames_gen',
  ])
  const database = useDatabase()
  const nameOf = useWearerName()
  const isArt = item.kind === 'artifact'
  const { location } = item.item
  const name = isArt
    ? t(`artifactNames_gen:${item.item.setKey}`)
    : t(`weaponNames_gen:${item.item.key}`)
  const rarity = isArt
    ? item.item.rarity
    : allStats.weapon.data[item.item.key].rarity
  return (
    <Box
      component="label"
      sx={{
        display: 'flex',
        gap: 1.25,
        p: 1,
        minWidth: 0,
        cursor: 'pointer',
        borderRadius: 1.5,
        border: `1px solid ${on ? tokens.line : 'transparent'}`,
        bgcolor: on ? 'transparent' : tokens.tint,
        '&:hover': { borderColor: tokens.lineStrong },
      }}
    >
      {item.image ? (
        <Box
          component="img"
          src={item.image}
          alt=""
          loading="lazy"
          sx={{ width: 128, alignSelf: 'flex-start', borderRadius: 1 }}
        />
      ) : (
        <Box
          component="img"
          className={`grad-${rarity}star`}
          src={
            isArt
              ? artifactAsset(item.item.setKey, item.item.slotKey)
              : weaponAsset(item.item.key, item.item.ascension >= 2)
          }
          alt=""
          loading="lazy"
          sx={{
            width: 52,
            height: 52,
            objectFit: 'contain',
            alignSelf: 'flex-start',
            borderRadius: 1,
          }}
        />
      )}
      <Box sx={{ flexGrow: 1, minWidth: 0, opacity: on ? 1 : 0.6 }}>
        <Typography
          sx={{ fontWeight: 650, lineHeight: 1.3, overflowWrap: 'anywhere' }}
        >
          {name}
        </Typography>
        {isArt ? (
          <ArtifactLines item={item.item} />
        ) : (
          <WeaponLine item={item.item} />
        )}
        <Button
          size="small"
          variant="outlined"
          onClick={(e) => onPick(e.currentTarget)}
          aria-label={t('done.change', {
            name,
            wearer: location ? nameOf(location) : t('done.nobody'),
          })}
          sx={{
            mt: 0.75,
            maxWidth: '100%',
            color: location ? 'text.primary' : 'text.secondary',
            borderColor: tokens.line,
          }}
        >
          {location && (
            <CharIconSide
              characterKey={database.chars.LocationToCharacterKey(location)}
            />
          )}
          <Box
            component="span"
            sx={{ ml: location ? 0.75 : 0, overflowWrap: 'anywhere' }}
          >
            {location ? nameOf(location) : t('done.nobody')}
          </Box>
        </Button>
        {!!item.issues.length && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.75 }}>
            {item.issues.map((issue) => (
              <SqBadge key={issue} color="warning">
                {t(`page_scanner:issue.${issue}`)}
              </SqBadge>
            ))}
          </Box>
        )}
      </Box>
      <Checkbox
        checked={on}
        onChange={onToggle}
        sx={{ alignSelf: 'flex-start', m: -0.5 }}
        slotProps={{
          input: { 'aria-label': t('page_scanner:done.include', { name }) },
        }}
      />
    </Box>
  )
}

const statText = ({ key, value }: ISubstat) =>
  key
    ? `${KeyMap.getStr(key)} +${artDisplayValue(value, getUnitStr(key))}${getUnitStr(key)}`
    : ''

function ArtifactLines({ item }: { item: IArtifact }) {
  const { t } = useTranslation('artifact')
  return (
    <>
      <Typography variant="body2">
        {t(`slotName.${item.slotKey}`)}, +{item.level},{' '}
        {KeyMap.getStr(item.mainStatKey)}
      </Typography>
      <Typography
        variant="body2"
        sx={{ color: 'text.secondary', lineHeight: 1.45 }}
      >
        {[...item.substats, ...(item.unactivatedSubstats ?? [])].map((s) => (
          <Box
            component="span"
            key={s.key}
            sx={{ display: 'inline-block', mr: 1.25, whiteSpace: 'nowrap' }}
          >
            {statText(s)}
          </Box>
        ))}
      </Typography>
    </>
  )
}

function WeaponLine({ item }: { item: IWeapon }) {
  const { t } = useTranslation('shell')
  return (
    <Typography variant="body2">
      {t('common.level', { level: item.level })}, R{item.refinement}
    </Typography>
  )
}
