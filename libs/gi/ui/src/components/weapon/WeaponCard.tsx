import {
  DeleteForeverIcon,
  EditIcon,
  LockIcon as Lock,
  LockOpenIcon as LockOpen,
} from '@genshin-optimizer/common/svgicons'
import {
  CardThemed,
  ConditionalWrapper,
  ImgIcon,
  SqBadge,
  StarsDisplay,
} from '@genshin-optimizer/common/ui'
import { imgAssets, weaponAsset } from '@genshin-optimizer/gi/assets'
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
  const img = weaponAsset(weapon.key, ascension >= 2)
  const weaponStat = getWeaponStat(weapon.key)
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
          <Box
            sx={{ position: 'relative', display: 'flex', gap: 1.5, p: 1.25 }}
          >
            <Box
              className={`grad-${weaponStat.rarity}star`}
              sx={{
                width: 84,
                height: 84,
                flexShrink: 0,
                borderRadius: 1.5,
                overflow: 'hidden',
                boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.14)',
              }}
            >
              <Box
                component="img"
                src={img ?? ''}
                alt=""
                loading="lazy"
                sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </Box>
            <Box
              sx={{
                flexGrow: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 0.25,
              }}
            >
              <Typography
                sx={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  fontWeight: 680,
                  lineHeight: 1.2,
                  pr: onClick ? 0 : 4,
                }}
              >
                <WeaponName weaponKey={weapon.key} />
              </Typography>
              <Typography
                variant="body2"
                component="div"
                sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}
              >
                <ImgIcon
                  size={1.35}
                  src={imgAssets.weaponTypes[weaponTypeKey]}
                  alt={t(`page_weapon:weaponType.${weaponTypeKey}`)}
                />
                <span>
                  Lv. <strong>{level}</strong>
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    /{ascensionMaxLevel[ascension]}
                  </Box>
                </span>
                <SqBadge
                  title={t('page_weapon:refinement', { rank: refinement })
                    .replace(/<[^>]*>/g, '')
                    .trim()}
                >
                  R{refinement}
                </SqBadge>
              </Typography>
              <Box sx={{ fontSize: '1rem', lineHeight: 1 }}>
                <StarsDisplay stars={weaponStat.rarity} colored inline />
              </Box>
            </Box>
            {!onClick && (
              <IconButton
                size="small"
                color={lock ? 'primary' : 'inherit'}
                aria-label={t(lock ? 'ui:locked' : 'ui:unlocked')}
                aria-pressed={lock}
                onClick={() => database.weapons.set(id, { lock: !lock })}
                sx={{
                  position: 'absolute',
                  right: 6,
                  top: 6,
                  opacity: lock ? 1 : 0.65,
                }}
              >
                {lock ? <Lock /> : <LockOpen />}
              </IconButton>
            )}
          </Box>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              columnGap: 2,
              rowGap: 0.25,
              px: 1.5,
              pb: 0.5,
            }}
          >
            {stats.map((node) => {
              const { name, icon } = resolveInfo(node.info)
              if (!name) return null
              return (
                <Typography
                  key={JSON.stringify(node.info)}
                  variant="body2"
                  component="div"
                  sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}
                >
                  {icon}
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    {name}
                  </Box>
                  <strong>{GetCalcDisplay(node).valueString}</strong>
                </Typography>
              )
            })}
          </Box>
        </ConditionalWrapper>
        <Box
          sx={{
            p: 1,
            display: 'flex',
            gap: 1,
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Box sx={{ flexGrow: 1 }}>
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
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              alignItems: 'stretch',
              height: '100%',
              '& .MuiButton-root': { minWidth: 0, height: '100%', px: 0.9 },
            }}
          >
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
        </Box>
      </CardThemed>
    </Suspense>
  )
}
