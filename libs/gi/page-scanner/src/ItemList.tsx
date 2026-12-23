import { CardThemed, SqBadge, tokens } from '@genshin-optimizer/common/ui'
import { getUnitStr } from '@genshin-optimizer/common/util'
import { artifactAsset, weaponAsset } from '@genshin-optimizer/gi/assets'
import type { IArtifact, ISubstat, IWeapon } from '@genshin-optimizer/gi/good'
import { KeyMap } from '@genshin-optimizer/gi/keymap'
import { allStats } from '@genshin-optimizer/gi/stats'
import { artDisplayValue } from '@genshin-optimizer/gi/util'
import { Box, Button, Checkbox, Typography } from '@mui/material'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ScannedItem } from './scan/scan'

const pageSize = 60

/** Items from a scan with a tick box each. Unsure ones show their picture. */
export function ItemList({
  title,
  description,
  items,
  left,
  onToggle,
}: {
  title: string
  description?: string
  items: ScannedItem[]
  left: ReadonlySet<number>
  onToggle: (id: number) => void
}) {
  const [shown, setShown] = useState(pageSize)
  const { t } = useTranslation(['shell'])
  const page = useMemo(() => items.slice(0, shown), [items, shown])
  return (
    <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h5" component="h2">
        {title}
      </Typography>
      {description && (
        <Typography sx={{ color: 'text.secondary' }}>{description}</Typography>
      )}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fill, minmax(min(290px, 100%), 1fr))',
          gap: 1,
          mt: 1.5,
        }}
      >
        {page.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            on={!left.has(item.id)}
            onToggle={() => onToggle(item.id)}
          />
        ))}
      </Box>
      {items.length > shown && (
        <Button
          fullWidth
          sx={{ mt: 1.5 }}
          onClick={() => setShown((s) => s + pageSize * 3)}
        >
          {t('shell:common.more')} ({items.length - shown})
        </Button>
      )}
    </CardThemed>
  )
}

function ItemRow({
  item,
  on,
  onToggle,
}: {
  item: ScannedItem
  on: boolean
  onToggle: () => void
}) {
  const { t } = useTranslation([
    'page_scanner',
    'weaponNames_gen',
    'artifactNames_gen',
    'charNames_gen',
  ])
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
        {location && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {location === 'Traveler'
              ? (KeyMap.getStr('travelerName') ?? 'Traveler')
              : t(`charNames_gen:${location}`)}
          </Typography>
        )}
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
