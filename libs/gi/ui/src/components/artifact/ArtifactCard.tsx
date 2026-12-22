// use client due to hydration difference between client rendering and server in translation

import { useDataManagerEntries } from '@genshin-optimizer/common/database-ui'
import { useBoolState } from '@genshin-optimizer/common/react-util'
import {
  DeleteForeverIcon,
  EditIcon,
  iconInlineProps,
  LockIcon as Lock,
  LockOpenIcon as LockOpen,
} from '@genshin-optimizer/common/svgicons'
import {
  BootstrapTooltip,
  CardThemed,
  ColorText,
  ConditionalWrapper,
  InfoTooltipInline,
  ModalWrapper,
  SqBadge,
  StarsDisplay,
} from '@genshin-optimizer/common/ui'
import { clamp, clamp01, getUnitStr } from '@genshin-optimizer/common/util'
import { artifactAsset } from '@genshin-optimizer/gi/assets'
import type {
  ArtifactRarity,
  CharacterKey,
  LocationKey,
  SubstatKey,
} from '@genshin-optimizer/gi/consts'
import {
  allElementWithPhyKeys,
  allSubstatKeys,
} from '@genshin-optimizer/gi/consts'
import type { ICachedArtifact, ICachedSubstat } from '@genshin-optimizer/gi/db'
import { useArtifact, useDatabase } from '@genshin-optimizer/gi/db-ui'
import { StatIcon } from '@genshin-optimizer/gi/svgicons'
import {
  artDisplayValue,
  getArtifactEfficiency,
  getMainStatDisplayStr,
  getSubstatValue,
  getSubstatValuesPercent,
  sortedSubstatRolls,
} from '@genshin-optimizer/gi/util'
import {
  Box,
  Button,
  CardActionArea,
  CardContent,
  CardHeader,
  Chip,
  IconButton,
  Skeleton,
  SvgIcon,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { CloseIcon, ExcludeIcon } from '../../consts'
import { BuildUsageList } from '../build/BuildUsageList'
import { LocationAutocomplete, LocationName } from '../character'
import { PercentBadge } from '../PercentBadge'
import { ArtifactSetTooltipContent } from './ArtifactSetTooltip'
import {
  ArtifactSetName,
  ArtifactSetSlotDesc,
  ArtifactSetSlotName,
} from './ArtifactTrans'
import { SmolProgress } from './SmolProgress'
import { artifactLevelVariant } from './util'

type Data = {
  onClick?: () => void
  onDelete?: () => void
  onEdit?: () => void
  onLockToggle?: () => void
  setLocation?: (lk: LocationKey) => void
  mainStatAssumptionLevel?: number
  effFilter?: Set<SubstatKey>
  extraButtons?: JSX.Element
  excluded?: boolean
  hideSubstatValues?: boolean
  hideLocation?: boolean
  buildsBadgeLabel?: ReactNode
}
const allSubstatFilter = new Set(allSubstatKeys)

export function ArtifactCard(props: { artifactId: string } & Data) {
  const { artifactId, ...rest } = props
  const artifact = useArtifact(artifactId)
  if (!artifact) return null
  return <ArtifactCardObj artifact={artifact} {...rest} />
}
export function ArtifactCardObj({
  artifact,
  onClick,
  onDelete,
  onLockToggle,
  setLocation,
  onEdit,
  mainStatAssumptionLevel = 0,
  effFilter = allSubstatFilter,
  extraButtons,
  excluded = false,
  hideSubstatValues = false,
  hideLocation = false,
  buildsBadgeLabel,
}: {
  artifact: ICachedArtifact
} & Data) {
  const { t } = useTranslation(['artifact', 'ui'])
  const { t: tk } = useTranslation('statKey_gen')
  const [showUsage, onShowUsage, onHideUsage] = useBoolState(false)
  const wrapperFunc = useCallback(
    (children: ReactNode) => (
      <CardActionArea
        onClick={onClick}
        sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}
      >
        {children}
      </CardActionArea>
    ),
    [onClick]
  )
  const falseWrapperFunc = useCallback(
    (children: ReactNode) => (
      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {children}
      </Box>
    ),
    []
  )

  const {
    currentEfficiency,
    maxEfficiency,
    currentEfficiency_,
    maxEfficiency_,
  } = useMemo(() => {
    const { currentEfficiency, maxEfficiency } = getArtifactEfficiency(
      artifact,
      effFilter
    )
    const {
      currentEfficiency: currentEfficiency_,
      maxEfficiency: maxEfficiency_,
    } = getArtifactEfficiency(artifact, new Set(allSubstatKeys))
    return {
      currentEfficiency,
      maxEfficiency,
      currentEfficiency_,
      maxEfficiency_,
    }
  }, [artifact, effFilter])

  const {
    lock,
    slotKey,
    setKey,
    rarity,
    level,
    mainStatKey,
    substats,
    location = '',
    unactivatedSubstats,
  } = artifact
  const mainStatLevel = Math.max(
    Math.min(mainStatAssumptionLevel, rarity * 4),
    level
  )
  const database = useDatabase()
  const buildEntries = useDataManagerEntries(database.builds)
  const builds = useMemo(
    () =>
      buildEntries
        .filter(
          ([, { artifactIds }]) => artifactIds[artifact.slotKey] === artifact.id
        )
        .map(([, build]) => build),
    [buildEntries, artifact.slotKey, artifact.id]
  )
  const artifactValid = maxEfficiency !== 0
  const slotName = <ArtifactSetSlotName setKey={setKey} slotKey={slotKey} />
  const slotDesc = <ArtifactSetSlotDesc setKey={setKey} slotKey={slotKey} />
  const ele = allElementWithPhyKeys.find((e) => mainStatKey.startsWith(e))

  return (
    <Suspense
      fallback={
        <Skeleton
          variant="rectangular"
          sx={{ width: '100%', height: '100%', minHeight: 260 }}
        />
      }
    >
      <Suspense fallback={false}>
        <ArtifactBuildUsageModal
          show={showUsage}
          onHide={onHideUsage}
          usageText={t('artifact:artifactUsage')}
          builds={builds}
        />
      </Suspense>
      <CardThemed
        bgt="light"
        sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <ConditionalWrapper
          condition={!!onClick}
          wrapper={wrapperFunc}
          falseWrapper={falseWrapperFunc}
        >
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              display: 'flex',
              gap: 1.5,
              p: 1.25,
              pb: 0.5,
              textAlign: 'left',
            }}
          >
            <Box
              className={`grad-${rarity}star`}
              sx={{
                position: 'relative',
                width: 84,
                height: 84,
                flexShrink: 0,
                borderRadius: 1.5,
                boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.14)',
              }}
            >
              <Box
                component="img"
                alt=""
                loading="lazy"
                src={artifactAsset(setKey, slotKey)}
                sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
              <Chip
                size="small"
                label={<strong>+{level}</strong>}
                color={artifactLevelVariant(level)}
                sx={{
                  position: 'absolute',
                  left: -4,
                  top: -4,
                  height: 22,
                  borderRadius: 1,
                  '& .MuiChip-label': { px: 0.75 },
                }}
              />
            </Box>
            <Box
              sx={{
                flexGrow: 1,
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              {slotName ? (
                <BootstrapTooltip title={slotDesc || ''} placement="top">
                  <Typography
                    noWrap
                    sx={{
                      fontWeight: 650,
                      lineHeight: 1.25,
                      pr: onClick || !onLockToggle ? 0 : 4,
                    }}
                  >
                    {slotName}
                  </Typography>
                </BootstrapTooltip>
              ) : (
                <Skeleton variant="text" width={100} />
              )}
              <Typography
                variant="body2"
                component="div"
                sx={{
                  color: 'text.secondary',
                  display: 'flex',
                  gap: 0.75,
                  alignItems: 'center',
                  minWidth: 0,
                }}
              >
                <StatIcon
                  statKey={mainStatKey}
                  iconProps={{
                    fontSize: 'small',
                    sx: { color: ele ? `${ele}.main` : 'text.primary' },
                  }}
                />
                <Box
                  component="span"
                  sx={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tk(mainStatKey)}
                </Box>
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'baseline',
                  flexWrap: 'wrap',
                  columnGap: 1,
                }}
              >
                <Typography
                  component="span"
                  sx={{ fontSize: '1.5rem', fontWeight: 720, lineHeight: 1.2 }}
                >
                  <ColorText
                    color={mainStatLevel !== level ? 'warning' : undefined}
                  >
                    {getMainStatDisplayStr(mainStatKey, rarity, mainStatLevel)}
                  </ColorText>
                </Typography>
                <Box component="span" sx={{ fontSize: '0.9375rem' }}>
                  <StarsDisplay stars={rarity} colored inline />
                </Box>
              </Box>
            </Box>
            {!onClick && !!onLockToggle && (
              <IconButton
                size="small"
                color={lock ? 'primary' : 'inherit'}
                aria-label={t(lock ? 'ui:locked' : 'ui:unlocked')}
                aria-pressed={lock}
                onClick={onLockToggle}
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
            {excluded && (
              <SvgIcon
                color="primary"
                sx={{ position: 'absolute', right: 10, bottom: 6 }}
              >
                <ExcludeIcon />
              </SvgIcon>
            )}
          </Box>
          <CardContent
            sx={{
              flexGrow: 1,
              display: 'flex',
              flexDirection: 'column',
              pt: 1,
              pb: '0!important',
              width: '100%',
            }}
          >
            {substats.map(
              (stat: ICachedSubstat) =>
                !!stat.value && (
                  <SubstatDisplay
                    key={stat.key}
                    stat={stat}
                    effFilter={effFilter}
                    rarity={rarity}
                    hideValue={hideSubstatValues}
                  />
                )
            )}
            {unactivatedSubstats?.map(
              (stat: ICachedSubstat) =>
                !!stat.value && (
                  <SubstatDisplay
                    key={stat.key}
                    stat={stat}
                    effFilter={effFilter}
                    rarity={rarity}
                    isActiveStat={false}
                    hideValue={hideSubstatValues}
                  />
                )
            )}
            {!hideSubstatValues && (
              <Typography
                variant="caption"
                sx={{ display: 'flex', gap: 1, alignItems: 'center' }}
              >
                <ColorText color="secondary" sx={{ flexGrow: 1 }}>
                  {t('artifact:editor.curSubEff')}
                </ColorText>
                <PercentBadge
                  value={currentEfficiency}
                  max={9}
                  valid={artifactValid}
                />
                {currentEfficiency !== currentEfficiency_ && <span>/</span>}
                {currentEfficiency !== currentEfficiency_ && (
                  <PercentBadge
                    value={currentEfficiency_}
                    max={9}
                    valid={artifactValid}
                  />
                )}
              </Typography>
            )}
            {!hideSubstatValues && currentEfficiency !== maxEfficiency && (
              <Typography variant="caption" sx={{ display: 'flex', gap: 1 }}>
                <ColorText color="secondary" sx={{ flexGrow: 1 }}>
                  {t('artifact:editor.maxSubEff')}
                </ColorText>
                <PercentBadge
                  value={maxEfficiency}
                  max={9}
                  valid={artifactValid}
                />
                {maxEfficiency !== maxEfficiency_ && <span>/</span>}
                {maxEfficiency !== maxEfficiency_ && (
                  <PercentBadge
                    value={maxEfficiency_}
                    max={9}
                    valid={artifactValid}
                  />
                )}
              </Typography>
            )}
            <Box
              sx={{
                flexGrow: 1,
              }}
            />
            <Typography
              sx={{
                color: 'success.main',
                display: 'flex',
                gap: 1,
                alignItems: 'center',
                mt: 1,
              }}
            >
              {(setKey && <ArtifactSetName setKey={setKey} />) ||
                'Artifact Set'}{' '}
              {setKey && (
                <InfoTooltipInline
                  title={<ArtifactSetTooltipContent setKey={setKey} />}
                />
              )}
              {(!!builds.length || buildsBadgeLabel) && (
                <SqBadge
                  sx={{
                    ml: 'auto',
                    cursor: builds.length ? 'pointer' : 'default',
                  }}
                  color={builds.length ? 'success' : 'secondary'}
                  onClick={builds.length ? onShowUsage : undefined}
                >
                  {!builds.length && buildsBadgeLabel
                    ? buildsBadgeLabel
                    : t('builds', { count: builds.length })}
                </SqBadge>
              )}
            </Typography>
          </CardContent>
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
            {!hideLocation &&
              (setLocation ? (
                <LocationAutocomplete
                  location={location}
                  setLocation={setLocation}
                />
              ) : (
                <LocationName location={location} />
              ))}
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
              <BootstrapTooltip
                title={<Typography>{t('artifact:edit')}</Typography>}
                placement="top"
                arrow
              >
                <Button
                  size="small"
                  aria-label={t('artifact:edit')}
                  onClick={onEdit}
                >
                  <EditIcon />
                </Button>
              </BootstrapTooltip>
            )}
            {!!onDelete && (
              <BootstrapTooltip
                title={lock ? t('artifact:cantDeleteLock') : ''}
                placement="top"
              >
                <span>
                  <Button
                    color="secondary"
                    size="small"
                    aria-label={t('ui:delete')}
                    onClick={onDelete}
                    disabled={lock}
                  >
                    <DeleteForeverIcon />
                  </Button>
                </span>
              </BootstrapTooltip>
            )}
            {extraButtons}
          </Box>
        </Box>
      </CardThemed>
    </Suspense>
  )
}
function SubstatDisplay({
  stat,
  effFilter,
  rarity,
  isActiveStat = true,
  hideValue = false,
}: {
  stat: ICachedSubstat
  effFilter: Set<SubstatKey>
  rarity: ArtifactRarity
  isActiveStat?: boolean
  hideValue?: boolean
}) {
  const { t: tk } = useTranslation(['statKey_gen', 'ui'])
  const numRolls = stat.rolls?.length ?? 0
  const maxRoll = stat.key ? getSubstatValue(stat.key) : 0
  const rollData = useMemo(
    () => (stat.key ? getSubstatValuesPercent(stat.key, rarity) : []),
    [stat.key, rarity]
  )
  const rollOffset = 7 - rollData.length
  const rollColor = `roll${clamp(numRolls, 1, 6)}`
  const efficiency = stat.efficiency ?? 0
  const inFilter = stat.key && effFilter.has(stat.key)
  const effOpacity = clamp01(0.5 + (efficiency / 5) * 0.5) //divide by 6 because an substat can have max 6 rolls
  const unit = getUnitStr(stat.key)
  const progresses = useMemo(
    () =>
      stat?.rolls && (
        <Box
          sx={{
            display: 'flex',
            gap: 0.25,
            height: '1.3em',
            opacity: inFilter ? 1 : 0.3,
          }}
        >
          {sortedSubstatRolls(stat.rolls, stat.initialValue !== undefined).map(
            (v, i) => (
              <SmolProgress
                key={`${i}${v}`}
                value={(100 * v) / maxRoll}
                color={`roll${clamp(
                  rollOffset + rollData.indexOf(v),
                  1,
                  6
                )}.main`}
              />
            )
          )}
        </Box>
      ),
    [inFilter, stat.rolls, stat.initialValue, maxRoll, rollData, rollOffset]
  )
  const getSubstatColor = (
    numRolls: number,
    isActiveStat: boolean,
    rollColor: string
  ) => {
    if (hideValue) return undefined
    if (numRolls && isActiveStat) return rollColor
    if (!isActiveStat) return 'secondary'
    return 'error'
  }
  const statName = `${tk(`statKey_gen:${stat.key}`)}${
    hideValue && stat.key.endsWith('_') ? '%' : ''
  }`
  return (
    <Box
      sx={{
        display: 'flex',
        gap: 1,
        alignContent: 'center',
      }}
    >
      <Typography
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          flexGrow: 1,
          minWidth: 0,
          fontSize: '0.9375rem',
        }}
        color={
          hideValue
            ? 'roll1'
            : getSubstatColor(numRolls, isActiveStat, rollColor)
        }
        component="span"
      >
        <StatIcon statKey={stat.key} iconProps={iconInlineProps} />
        <Box
          component="span"
          title={statName}
          sx={{
            minWidth: 0,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {statName}
          {!isActiveStat && ` ${tk('ui:notActive')}`}
        </Box>
        {!hideValue && (
          <Box component="span" sx={{ flexShrink: 0 }}>
            +{artDisplayValue(stat.value, unit)}
            {unit}
          </Box>
        )}
      </Typography>
      {!hideValue && progresses}
      {!hideValue && (
        <Typography
          sx={{
            opacity: effOpacity,
            minWidth: 36,
            textAlign: 'right',
            fontSize: '0.9375rem',
          }}
        >
          {(efficiency * 100).toFixed()}%
        </Typography>
      )}
    </Box>
  )
}

function ArtifactBuildUsageModal({
  show,
  onHide,
  usageText,
  builds,
}: {
  show: boolean
  onHide: () => void
  usageText: string
  builds: { characterKey: CharacterKey; name: string }[]
}) {
  return (
    <ModalWrapper open={show} onClose={onHide}>
      <CardThemed>
        <CardHeader
          title={
            <Typography
              variant="h6"
              sx={{
                flexGrow: 1,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {usageText}
            </Typography>
          }
          action={
            <IconButton onClick={onHide}>
              <CloseIcon />
            </IconButton>
          }
        />
        <BuildUsageList builds={builds} />
      </CardThemed>
    </ModalWrapper>
  )
}
