import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import {
  BlockIcon,
  CheckBoxIcon as CheckBox,
  CheckBoxOutlineBlankIcon as CheckBoxOutlineBlank,
  CheckBoxPartIcon as CheckBoxPart,
  CloseIcon,
  iconInlineProps,
  ReplayIcon as Replay,
  ShowChartIcon,
  StarRoundedIcon,
} from '@genshin-optimizer/common/svgicons'
import {
  CardThemed,
  ColorText,
  InfoTooltipInline,
  ModalWrapper,
  OptionButton,
  OptionRow,
  SqBadge,
} from '@genshin-optimizer/common/ui'
import {
  bulkCatTotal,
  deepClone,
  isIn,
  objKeyMap,
} from '@genshin-optimizer/common/util'
import { artifactDefIcon } from '@genshin-optimizer/gi/assets'
import type {
  ArtifactSetKey,
  ArtifactSlotKey,
  SetNum,
} from '@genshin-optimizer/gi/consts'
import {
  allArtifactSetKeys,
  allArtifactSlotKeys,
} from '@genshin-optimizer/gi/consts'
import type { ArtSetExclusionKey } from '@genshin-optimizer/gi/db'
import {
  allArtifactSetExclusionKeys,
  handleArtSetExclusion,
} from '@genshin-optimizer/gi/db'
import {
  TeamCharacterContext,
  useDatabase,
  useOptConfig,
} from '@genshin-optimizer/gi/db-ui'
import { Translate } from '@genshin-optimizer/gi/i18n'
import { getArtSheet } from '@genshin-optimizer/gi/sheets'
import { getArtSetStat } from '@genshin-optimizer/gi/stats'
import { SlotIcon } from '@genshin-optimizer/gi/svgicons'
import type { dataContextObj } from '@genshin-optimizer/gi/ui'
import {
  ArtifactSetName,
  DataContext,
  SetEffectDisplay,
  SetInclusionButton,
} from '@genshin-optimizer/gi/ui'
import { UIData } from '@genshin-optimizer/gi/uidata'
import { setKeysByRarities } from '@genshin-optimizer/gi/util'
import { constant } from '@genshin-optimizer/gi/wr'
import { allNonstackBuffs } from '@genshin-optimizer/gi/wr-types'
import {
  Box,
  Button,
  CardContent,
  Divider,
  Grid,
  IconButton,
  Skeleton,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useCallback, useContext, useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'

/** The character's data as if every set was worn, to show its conditions */
export function useAllSetsContext(): dataContextObj {
  const dataContext = useContext(DataContext)
  const {
    teamChar: { key: charKey },
  } = useContext(TeamCharacterContext)
  return useMemo(
    () => ({
      ...dataContext,
      data: new UIData(
        {
          ...dataContext.data.data[0],
          artSet: objKeyMap(allArtifactSetKeys, (_) => constant(4)),
          nonStacking: objKeyMap(allNonstackBuffs, () => constant(charKey)),
        },
        undefined
      ),
    }),
    [charKey, dataContext]
  )
}

export default function ArtifactSetConfig({
  title,
  disabled,
  asButton,
}: {
  title?: string
  disabled?: boolean
  asButton?: boolean
}) {
  const Opener = asButton ? OptionButton : OptionRow
  const { t } = useTranslation(['page_character_optimize', 'sheet'])
  const { t: ts } = useTranslation('shell')
  const database = useDatabase()
  const {
    teamChar: { conditional, optConfigId },
    teamCharId,
  } = useContext(TeamCharacterContext)
  const { artSetExclusion } = useOptConfig(optConfigId)!
  const [open, setOpen] = useState(false)
  const onOpen = useCallback(() => setOpen(true), [setOpen])
  const onClose = useCallback(() => setOpen(false), [setOpen])
  const artKeysByRarity = useMemo(
    () =>
      Object.entries(setKeysByRarities)
        .reverse()
        .flatMap(([, sets]) => sets)
        .filter((key) => !key.includes('Prayers')),
    []
  )
  const allArts = useDataManagerValues(database.arts)
  const { artKeys, artSlotCount } = useMemo(() => {
    const artSlotCount = objKeyMap(artKeysByRarity, (_) =>
      objKeyMap(allArtifactSlotKeys, (_) => 0)
    )
    allArts.forEach(
      (art) =>
        artSlotCount[art.setKey] && artSlotCount[art.setKey][art.slotKey]++
    )
    const artKeys = [...artKeysByRarity].sort(
      (a, b) =>
        +(getNumSlots(artSlotCount[a]) < 2) -
        +(getNumSlots(artSlotCount[b]) < 2)
    )
    return { artKeys, artSlotCount }
  }, [artKeysByRarity, allArts])

  const allowRainbow2 = !artSetExclusion.rainbow?.includes(2)
  const allowRainbow4 = !artSetExclusion.rainbow?.includes(4)

  const { allowTotals } = useMemo(() => {
    const catKeys = { allowTotals: ['2', '4'] }
    return bulkCatTotal(catKeys, (ctMap) =>
      artKeysByRarity.forEach((setKey) => {
        if (!isIn(allArtifactSetExclusionKeys, setKey)) return
        ctMap['allowTotals']['2'].total++
        if (!artSetExclusion[setKey]?.includes(2)) {
          ctMap['allowTotals']['2'].current++
        }
        ctMap['allowTotals']['4'].total++
        if (!artSetExclusion[setKey]?.includes(4)) {
          ctMap['allowTotals']['4'].current++
        }
      })
    )
  }, [artKeysByRarity, artSetExclusion])
  const artifactCondCount = useMemo(
    () =>
      Object.keys(conditional).filter(
        (k) =>
          allArtifactSetKeys.includes(k as ArtifactSetKey) &&
          !!Object.keys(conditional[k] ?? {}).length
      ).length,
    [conditional]
  )
  const fakeDataContextObj = useAllSetsContext()
  const resetArtConds = useCallback(() => {
    const tconditional = Object.fromEntries(
      Object.entries(conditional).filter(
        ([k]) => !allArtifactSetKeys.includes(k as any)
      )
    )
    database.teamChars.set(teamCharId, (teamChar) => {
      teamChar.conditional = tconditional
    })
  }, [database, teamCharId, conditional])
  const setAllExclusion = useCallback(
    (setnum: 2 | 4, exclude = true) => {
      const artSetExclusion_ = deepClone(artSetExclusion)
      artKeysByRarity.forEach((k) => {
        if (!isIn(allArtifactSetExclusionKeys, k)) return
        if (exclude)
          artSetExclusion_[k] = [...(artSetExclusion_[k] ?? []), setnum]
        else if (artSetExclusion_[k])
          artSetExclusion_[k] = artSetExclusion_[k].filter((n) => n !== setnum)
      })
      database.optConfigs.set(optConfigId, {
        artSetExclusion: artSetExclusion_,
      })
    },
    [artKeysByRarity, artSetExclusion, database, optConfigId]
  )

  return (
    <>
      <Opener
        title={title ?? ts('opt.sets')}
        value={
          <>
            {allowTotals['2'] === allowTotals['4'] &&
            allowRainbow2 &&
            allowRainbow4 &&
            !String(allowTotals['4']).includes('/')
              ? ts('opt.setsAny')
              : ts('opt.setsSome', {
                  two: allowTotals['2'],
                  four: allowTotals['4'],
                })}
            {!!artifactCondCount && (
              <Box component="span" sx={{ display: 'block' }}>
                {ts('opt.setEffects', { count: artifactCondCount })}
              </Box>
            )}
          </>
        }
        onClick={onOpen}
        disabled={disabled}
      />

      {/* Begin modal */}
      <ModalWrapper open={open} onClose={onClose}>
        <CardThemed>
          <CardContent sx={{ display: 'flex', gap: 1 }}>
            <Typography variant="h6">{t('artSetConfig.title')}</Typography>
            <IconButton onClick={onClose} sx={{ ml: 'auto' }}>
              <CloseIcon />
            </IconButton>
          </CardContent>
          <Divider />
          <CardContent>
            <CardThemed bgt="light" sx={{ mb: 1 }}>
              <CardContent>
                <Box
                  sx={{
                    display: 'flex',
                    gap: 1,
                  }}
                >
                  <Typography>
                    <strong>{t('artSetConfig.modal.setCond.title')}</strong>
                  </Typography>
                  <Typography sx={{ flexGrow: 1 }}>
                    <SqBadge color={artifactCondCount ? 'success' : 'warning'}>
                      {artifactCondCount} {t('artSetConfig.selected')}
                    </SqBadge>
                  </Typography>
                  <Button
                    size="small"
                    onClick={resetArtConds}
                    color="error"
                    startIcon={<Replay />}
                  >
                    {t('artSetConfig.modal.setCond.reset')}
                  </Button>
                </Box>
                <Typography>{t('artSetConfig.modal.setCond.text')}</Typography>
              </CardContent>
            </CardThemed>
            <CardThemed bgt="light" sx={{ mb: 1 }}>
              <CardContent>
                <Typography sx={{ flexGrow: 1 }}>
                  <strong>
                    <Trans
                      t={t}
                      i18nKey="artSetConfig.modal.ArtSetFilter.title"
                    >
                      {'Artifact Sets '}
                      <ColorText color="success">
                        Allowed
                        <ShowChartIcon {...iconInlineProps} />
                      </ColorText>
                      {' / '}
                      <ColorText color="secondary" variant="light">
                        Excluded
                        <BlockIcon {...iconInlineProps} />
                      </ColorText>
                    </Trans>
                  </strong>
                </Typography>
                <Typography>
                  <Trans t={t} i18nKey="artSetConfig.modal.ArtSetFilter.intro">
                    You can allow/exclude which sets you want the builder to
                    consider. In the following examples, <strong>A</strong> is
                    on-set, and <strong>R</strong> is rainbow(off-set)
                  </Trans>
                </Typography>
                <Typography>
                  <Trans t={t} i18nKey="artSetConfig.modal.ArtSetFilter.2set">
                    <strong>
                      <ColorText color="secondary" variant="light">
                        Excluding
                        <BlockIcon {...iconInlineProps} /> 2-Set
                      </ColorText>
                    </strong>
                    would exclude 2-Set builds:
                    <strong>
                      <ColorText color="secondary" variant="light">
                        AA
                      </ColorText>
                      RRR
                    </strong>
                    and
                    <strong>
                      <ColorText color="secondary" variant="light">
                        AAA
                      </ColorText>
                      RR
                    </strong>
                    .
                  </Trans>
                </Typography>
                <Typography>
                  <Trans t={t} i18nKey="artSetConfig.modal.ArtSetFilter.4set">
                    <strong>
                      <ColorText color="secondary" variant="light">
                        Excluding
                        <BlockIcon {...iconInlineProps} /> 4-Set
                      </ColorText>
                    </strong>
                    would exclude 4-Set builds:
                    <strong>
                      <ColorText color="secondary" variant="light">
                        AAAA
                      </ColorText>
                      R
                    </strong>
                    and
                    <strong>
                      <ColorText color="secondary" variant="light">
                        AAAAA
                      </ColorText>
                    </strong>
                    .
                  </Trans>
                </Typography>
                <Typography>
                  <Trans t={t} i18nKey="artSetConfig.modal.ArtSetFilter.2rain">
                    <strong>
                      <ColorText color="secondary" variant="light">
                        Excluding
                        <BlockIcon {...iconInlineProps} /> 3-Rainbow
                      </ColorText>
                    </strong>
                    would exclude 2-Set + 3-Rainbow builds:
                    <strong>
                      AA
                      <ColorText color="secondary" variant="light">
                        RRR
                      </ColorText>
                    </strong>
                    and
                    <strong>
                      AAA
                      <ColorText color="secondary" variant="light">
                        RR
                      </ColorText>
                    </strong>
                    .
                  </Trans>
                </Typography>
                <Typography>
                  <Trans t={t} i18nKey="artSetConfig.modal.ArtSetFilter.4rain">
                    <strong>
                      <ColorText color="secondary" variant="light">
                        Excluding
                        <BlockIcon {...iconInlineProps} /> 5-Rainbow
                      </ColorText>
                    </strong>
                    would exclude full 5-Rainbow builds:
                    <strong>
                      <ColorText color="secondary" variant="light">
                        RRRRR
                      </ColorText>
                    </strong>
                    .
                  </Trans>
                </Typography>
              </CardContent>
            </CardThemed>
            <Grid
              container
              columns={{ xs: 1, sm: 2 }}
              sx={{ mb: 1 }}
              spacing={1}
            >
              <Grid size={1}>
                <AllowCard i18nKey="artSetConfig.alExSet" kind="Set">
                  {([2, 4] as const).map((setNum) => {
                    const allowTotal = String(allowTotals[setNum])
                    const allowed = !allowTotal.includes('/')
                      ? true
                      : allowTotal.startsWith('0/')
                        ? false
                        : 'mixed'
                    return (
                      <AllowCheckButton
                        key={setNum}
                        allowed={allowed}
                        onClick={() =>
                          setAllExclusion(setNum, allowed === true)
                        }
                      >
                        {t(`sheet:${setNum}set`)}
                        {allowed === 'mixed' &&
                          ` (${allowTotal} ${t('artSetConfig.allowed')})`}
                      </AllowCheckButton>
                    )
                  })}
                </AllowCard>
              </Grid>
              <Grid size={1}>
                <AllowCard i18nKey="artSetConfig.alExRainbow" kind="Rainbow">
                  {([2, 4] as const).map((num) => (
                    <AllowCheckButton
                      key={num}
                      allowed={num === 2 ? allowRainbow2 : allowRainbow4}
                      onClick={() =>
                        database.optConfigs.set(optConfigId, {
                          artSetExclusion: handleArtSetExclusion(
                            artSetExclusion,
                            'rainbow',
                            num
                          ),
                        })
                      }
                    >
                      {t(`artSetConfig.${num}rainbow`)}
                    </AllowCheckButton>
                  ))}
                </AllowCard>
              </Grid>
            </Grid>
            <Grid container spacing={1} columns={{ xs: 1, sm: 2, lg: 3 }}>
              {artKeys.map((setKey) => (
                <ArtifactSetCard
                  key={setKey}
                  setKey={setKey}
                  fakeDataContextObj={fakeDataContextObj}
                  slotCount={artSlotCount[setKey]}
                />
              ))}
            </Grid>
          </CardContent>
        </CardThemed>
      </ModalWrapper>
    </>
  )
}
function AllowCard({
  i18nKey,
  kind,
  children,
}: {
  i18nKey: string
  kind: string
  children: ReactNode
}) {
  const { t } = useTranslation('page_character_optimize')
  return (
    <CardThemed bgt="light">
      <CardContent>
        <Typography gutterBottom>
          <strong>
            <Trans t={t} i18nKey={i18nKey}>
              <ColorText color="success">
                Allow <ShowChartIcon {...iconInlineProps} />
              </ColorText>
              {' / '}
              <ColorText color="secondary" variant="light">
                Exclude <BlockIcon {...iconInlineProps} />
              </ColorText>
              {` ${kind} Builds`}
            </Trans>
          </strong>
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {children}
        </Box>
      </CardContent>
    </CardThemed>
  )
}
/** A tick box as wide as its card. `mixed` is for when only some sets are allowed. */
function AllowCheckButton({
  allowed,
  onClick,
  children,
}: {
  allowed: boolean | 'mixed'
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button
      fullWidth
      role="checkbox"
      aria-checked={allowed}
      onClick={onClick}
      color={allowed ? 'success' : 'secondary'}
      startIcon={
        allowed === 'mixed' ? (
          <CheckBoxPart />
        ) : allowed ? (
          <CheckBox />
        ) : (
          <CheckBoxOutlineBlank />
        )
      }
      endIcon={allowed ? <ShowChartIcon /> : <BlockIcon />}
    >
      {children}
    </Button>
  )
}
function ArtifactSetCard({
  setKey,
  fakeDataContextObj,
  slotCount,
}: {
  setKey: ArtifactSetKey
  fakeDataContextObj: dataContextObj
  slotCount: Record<ArtifactSlotKey, number>
}) {
  const { t } = useTranslation('sheet')
  const {
    teamChar: { optConfigId },
  } = useContext(TeamCharacterContext)
  const { artSetExclusion } = useOptConfig(optConfigId)!
  const setExclusionSet = useMemo(
    // We have nullish fallback so this should be fine
    () => artSetExclusion?.[setKey as ArtSetExclusionKey] ?? [],
    [artSetExclusion, setKey]
  )
  const slots = getNumSlots(slotCount)
  const sheet = getArtSheet(setKey)
  const artStat = getArtSetStat(setKey)
  // Get all conditionals that are not excluded
  // Assumes conditionals are 2 and 4p
  const condNums = useMemo(() => {
    return Object.keys(sheet.setEffects).filter((setNumKey) => {
      if (setNumKey !== '2' && setNumKey !== '4') {
        return false
      } else {
        const sheetHasConditionals = sheet.setEffects[setNumKey]?.document.some(
          (doc) => 'states' in doc
        )
        if (setNumKey === '2') {
          const cond2CanShow = !(
            setExclusionSet.includes(2) && setExclusionSet.includes(4)
          )
          return cond2CanShow && sheetHasConditionals
        } /* if (setNumKey === '4') */ else {
          const cond4CanShow = !setExclusionSet.includes(4)
          return cond4CanShow && sheetHasConditionals
        }
      }
    })
  }, [sheet.setEffects, setExclusionSet])
  return (
    <Grid key={setKey} size={1}>
      <CardThemed
        bgt="light"
        sx={{ height: '100%', opacity: slots < 2 ? '50%' : undefined }}
      >
        <Box
          className={`grad-${Math.max(...artStat.rarities)}star`}
          sx={{
            width: '100%',
            display: 'flex',
          }}
        >
          <Box
            component="img"
            src={artifactDefIcon(setKey)}
            sx={{ height: 100, width: 'auto', mx: -1 }}
          />
          <Box
            sx={{
              flexGrow: 1,
              px: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
            }}
          >
            <Typography variant="h6">
              <ArtifactSetName setKey={setKey} />
            </Typography>
            <Box>
              {/* If there is ever a 2-Set conditional, we will need to change this */}
              <Typography
                variant="subtitle1"
                sx={{
                  display: 'flex',
                  gap: 1,
                  alignItems: 'center',
                }}
              >
                {artStat.rarities
                  .filter((r) => r >= 3)
                  .map((ns) => (
                    <Box
                      component="span"
                      sx={{ display: 'inline-flex', alignItems: 'center' }}
                      key={ns}
                    >
                      {ns} <StarRoundedIcon fontSize="inherit" />
                    </Box>
                  ))}
                <InfoTooltipInline
                  title={
                    <Suspense
                      fallback={
                        <Skeleton
                          variant="rectangular"
                          width={300}
                          height={200}
                        />
                      }
                    >
                      <Box>
                        <Typography>
                          <SqBadge color="success">{t('2set')}</SqBadge>
                        </Typography>
                        <Typography>
                          <Translate
                            ns={`artifact_${setKey}_gen`}
                            key18={'setEffects.2'}
                          />
                        </Typography>
                        <Box
                          sx={{
                            paddingTop: 2,
                            opacity: setExclusionSet.includes(4) ? 0.6 : 1,
                          }}
                        >
                          <Typography>
                            <SqBadge color="success">{t('4set')}</SqBadge>
                          </Typography>
                          <Typography>
                            <Translate
                              ns={`artifact_${setKey}_gen`}
                              key18={'setEffects.4'}
                            />
                          </Typography>
                        </Box>
                      </Box>
                    </Suspense>
                  }
                />
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              {Object.entries(slotCount).map(([slotKey, count]) => (
                <Typography
                  key={slotKey}
                  sx={{ flexGrow: 1 }}
                  variant="subtitle2"
                >
                  <SqBadge
                    sx={{ width: '100%' }}
                    color={count ? 'primary' : 'secondary'}
                  >
                    <SlotIcon slotKey={slotKey} iconProps={iconInlineProps} />{' '}
                    {count}
                  </SqBadge>
                </Typography>
              ))}
            </Box>
          </Box>
        </Box>
        {allArtifactSetExclusionKeys.includes(setKey as ArtSetExclusionKey) && (
          <SetInclusionButton
            setKey={setKey as ArtSetExclusionKey}
            buttonGroupSx={{ '.MuiButton-root': { borderRadius: 0 } }}
          />
        )}

        {!!condNums.length && (
          <DataContext.Provider value={fakeDataContextObj}>
            <CardContent
              sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              {condNums.map((setNumKey) => (
                <SetEffectDisplay
                  key={setNumKey}
                  setKey={setKey}
                  setNumKey={Number.parseInt(setNumKey) as SetNum}
                  hideHeader
                />
              ))}
            </CardContent>
          </DataContext.Provider>
        )}
      </CardThemed>
    </Grid>
  )
}

function getNumSlots(slotCount: Record<string, number>): number {
  return Object.values(slotCount).reduce((tot, v) => tot + (v ? 1 : 0), 0)
}
