import {
  DeleteForeverIcon,
  EditIcon,
  LockIcon as Lock,
  LockOpenIcon as LockOpen,
} from '@genshin-optimizer/common/svgicons'
import {
  CardThemed,
  ConditionalWrapper,
  StarsDisplay,
} from '@genshin-optimizer/common/ui'
import { weaponAsset, weaponSplash } from '@genshin-optimizer/gi/assets'
import type {
  CharacterKey,
  LocationCharacterKey,
  WeaponTypeKey,
} from '@genshin-optimizer/gi/consts'
import { ascensionMaxLevel } from '@genshin-optimizer/gi/consts'
import type { ICachedWeapon } from '@genshin-optimizer/gi/db'
import { useDatabase, useWeapon } from '@genshin-optimizer/gi/db-ui'
import { getWeaponSheet } from '@genshin-optimizer/gi/sheets'
import { getCharStat, getWeaponStat } from '@genshin-optimizer/gi/stats'
import { computeUIData } from '@genshin-optimizer/gi/uidata'
import { dataObjForWeapon, uiInput as input } from '@genshin-optimizer/gi/wr'
import {
  Box,
  Button,
  CardActionArea,
  IconButton,
  Skeleton,
  Tooltip,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { GetCalcDisplay, resolveInfo } from '../../util'
import { LocationAutocomplete, LocationName } from '../character'
import {
  BannerStat,
  EquippedStrip,
  ItemBanner,
  LevelTag,
  Parchment,
} from '../item'
import { WeaponName } from './WeaponTrans'

type Props = {
  onClick?: (weaponId: string) => void
  onEdit?: (weaponId: string) => void
  onDelete?: (weaponId: string) => void
  canEquip?: boolean
  extraButtons?: JSX.Element
}
export function WeaponCard(props: Props & { weaponId: string }) {
  const { weaponId, ...rest } = props
  const weapon = useWeapon(weaponId)
  if (!weapon) return null
  return <WeaponCardObj weapon={weapon} {...rest} />
}
export function WeaponCardObj({
  weapon,
  onClick,
  onEdit,
  onDelete,
  canEquip = false,
  extraButtons,
}: Props & { weapon: ICachedWeapon }) {
  const { t } = useTranslation(['page_weapon', 'ui'])
  const database = useDatabase()
  const weaponKey = weapon?.key
  const weaponSheet = weaponKey && getWeaponSheet(weaponKey)

  const filter = useCallback(
    (ck: CharacterKey) =>
      weaponKey &&
      getWeaponStat(weaponKey).weaponType === getCharStat(ck).weaponType,
    [weaponKey]
  )

  const wrapperFunc = useCallback(
    (children: ReactNode) => (
      <CardActionArea onClick={() => onClick?.(weapon.id)}>
        {children}
      </CardActionArea>
    ),
    [onClick, weapon.id]
  )
  const falseWrapperFunc = useCallback(
    (children: ReactNode) => <Box>{children}</Box>,
    []
  )
  const setLocation = useCallback(
    (k: LocationCharacterKey | '') =>
      weapon.id && database.weapons.set(weapon.id, { location: k }),
    [database, weapon.id]
  )

  const UIData = useMemo(
    () =>
      weaponSheet &&
      weapon &&
      computeUIData([weaponSheet.data, dataObjForWeapon(weapon)]),
    [weaponSheet, weapon]
  )

  if (!weapon || !weaponSheet || !UIData) return null
  const { level, ascension, refinement, id, location = '', lock } = weapon
  const weaponTypeKey = UIData.get(input.weapon.type).value! as WeaponTypeKey
  const stats = [input.weapon.main, input.weapon.sub, input.weapon.sub2].map(
    (x) => UIData.get(x)
  )
  const weaponStat = getWeaponStat(weapon.key)
  // Catalysts are about as wide as they are tall, the rest are long
  const compact = weaponTypeKey === 'catalyst'
  const [main, ...subs] = stats
    .map((node) => ({ node, ...resolveInfo(node.info) }))
    .filter(({ name }) => name)
  return (
    <Suspense
      fallback={
        <Skeleton
          variant="rectangular"
          sx={{ width: '100%', height: '100%', minHeight: 180 }}
        />
      }
    >
      <CardThemed
        bgt="light"
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <ConditionalWrapper
          condition={!!onClick}
          wrapper={wrapperFunc}
          falseWrapper={falseWrapperFunc}
        >
          <ItemBanner
            rarity={weaponStat.rarity}
            title={<WeaponName weaponKey={weapon.key} />}
            art={
              <Box
                component="img"
                src={
                  weaponSplash(weapon.key) ??
                  weaponAsset(weapon.key, ascension >= 2)
                }
                alt=""
                loading="lazy"
                sx={{
                  position: 'absolute',
                  right: compact ? '3%' : '25%',
                  top: compact ? '50%' : '74%',
                  height: compact ? 'auto' : 232,
                  maxHeight: compact ? 122 : undefined,
                  maxWidth: compact ? '44%' : undefined,
                  transform: compact
                    ? 'translateY(-50%)'
                    : 'translate(50%, -50%) rotate(34deg)',
                  filter: 'drop-shadow(0 3px 6px rgba(40, 24, 16, 0.45))',
                }}
              />
            }
          >
            {subs.map(({ node, name }) => (
              <BannerStat
                key={JSON.stringify(node.info)}
                label={name}
                value={GetCalcDisplay(node).valueString}
              />
            ))}
            {main && (
              <BannerStat
                big
                label={main.name}
                value={GetCalcDisplay(main.node).valueString}
              />
            )}
            <Box sx={{ fontSize: '1.125rem', lineHeight: 1, mt: 'auto' }}>
              <StarsDisplay stars={weaponStat.rarity} colored inline />
            </Box>
          </ItemBanner>
        </ConditionalWrapper>
        <Parchment
          sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexGrow: 1,
              minHeight: 46,
              pl: 1.25,
              pr: 0.75,
            }}
          >
            <LevelTag>
              Lv. {level}/{ascensionMaxLevel[ascension]}
            </LevelTag>
            <LevelTag>R{refinement}</LevelTag>
            <Box sx={{ flexGrow: 1 }} />
            {!onClick && (
              <IconButton
                size="small"
                color={lock ? 'primary' : 'inherit'}
                aria-label={t(lock ? 'ui:locked' : 'ui:unlocked')}
                aria-pressed={lock}
                onClick={() => database.weapons.set(id, { lock: !lock })}
              >
                {lock ? <Lock /> : <LockOpen />}
              </IconButton>
            )}
          </Box>
          <EquippedStrip>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              {canEquip ? (
                <LocationAutocomplete
                  location={location}
                  setLocation={setLocation}
                  filter={filter}
                  autoCompleteProps={{
                    getOptionDisabled: (t) => !t.key,
                    disableClearable: true,
                  }}
                />
              ) : (
                <LocationName location={location} />
              )}
            </Box>
            <Box sx={{ display: 'flex', gap: 0.75 }}>
              {!!onEdit && (
                <Tooltip
                  title={<Typography>{t('page_weapon:edit')}</Typography>}
                  placement="top"
                  arrow
                >
                  <Button
                    size="small"
                    aria-label={t('page_weapon:edit')}
                    onClick={() => onEdit(id)}
                  >
                    <EditIcon />
                  </Button>
                </Tooltip>
              )}
              {!!onDelete && (
                <Button
                  color="secondary"
                  size="small"
                  aria-label={t('ui:delete')}
                  onClick={() => onDelete(id)}
                  disabled={!!location || lock}
                >
                  <DeleteForeverIcon />
                </Button>
              )}
              {extraButtons}
            </Box>
          </EquippedStrip>
        </Parchment>
      </CardThemed>
    </Suspense>
  )
}
