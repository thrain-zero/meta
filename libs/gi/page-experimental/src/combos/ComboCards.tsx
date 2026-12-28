import { ExpandMoreIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed, tokens } from '@genshin-optimizer/common/ui'
import { getUnitStr, objPathValue } from '@genshin-optimizer/common/util'
import {
  type CharacterKey,
  charKeyToLocGenderedCharKey,
} from '@genshin-optimizer/gi/consts'
import {
  TeamCharacterContext,
  useDatabase,
  useDBMeta,
  useOptGoal,
} from '@genshin-optimizer/gi/db-ui'
import { KeyMap } from '@genshin-optimizer/gi/keymap'
import {
  AdditiveReactionModeText,
  AmpReactionModeText,
  CharacterAvatar,
  DataContext,
  resolveInfo,
} from '@genshin-optimizer/gi/ui'
import type { CalcResult } from '@genshin-optimizer/gi/uidata'
import type { NumNode } from '@genshin-optimizer/gi/wr'
import { customTargetNode, input } from '@genshin-optimizer/gi/wr'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Link,
  Tooltip,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import type { ReadyCombo } from './readyCombos'
import { getReadyCombos } from './readyCombos'
import { isTyped } from './typedCombos'

const round = (value: number) => Math.round(value).toLocaleString('en-US')

/** The typed and the researched combos of this character, to optimize for */
export function ReadyCombos({ typed }: { typed: ReadyCombo[] }) {
  const { t } = useTranslation(['shell', 'charNames_gen'])
  const { gender } = useDBMeta()
  const {
    teamId,
    teamChar: { key, optConfigId, customMultiTargets },
  } = useContext(TeamCharacterContext)
  const { optConfig, statsOnly, setGoal } = useOptGoal(optConfigId, key)
  const combos = getReadyCombos(key)
  const name = t(`charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`)
  const goal = optConfig.optimizationTarget?.join()

  const cards = (list: ReadyCombo[], before: number) => (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 400px), 1fr))',
        gap: 1.5,
        alignItems: 'start',
      }}
    >
      {list.map((combo, i) => {
        // They come after the player's own, see `trialDatabase`
        const path = ['custom', `${customMultiTargets.length + before + i}`]
        return (
          <ComboCard
            key={combo.id}
            combo={combo}
            selected={!statsOnly && goal === path.join()}
            disabled={statsOnly}
            onSelect={() => setGoal(path)}
          />
        )
      })}
    </Box>
  )

  return (
    <Box
      component="section"
      sx={{ mb: 2, display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      {(!!typed.length || !!combos.length) && statsOnly && (
        <Alert severity="info">{t('experimental.combosStatsOnly')}</Alert>
      )}
      <Box>
        <Typography variant="h5" component="h2">
          {t('experimental.typed.yours')}
        </Typography>
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', mb: 1.5, maxWidth: '80ch' }}
        >
          {typed.length
            ? t('experimental.typed.yoursDesc', { name })
            : t('experimental.typed.yoursNone', { name })}{' '}
          <Link component={RouterLink} to={`/experimental/${teamId}`}>
            {t(
              typed.length
                ? 'experimental.typed.change'
                : 'experimental.typed.type'
            )}
          </Link>
        </Typography>
        {!!typed.length && cards(typed, 0)}
      </Box>
      <Box>
        <Typography variant="h5" component="h2">
          {t('experimental.combos')}
        </Typography>
        <Typography
          variant="body2"
          sx={{ color: 'text.secondary', mb: 1.5, maxWidth: '80ch' }}
        >
          {combos.length
            ? t('experimental.combosDesc', { name })
            : t('experimental.combosNone', { name })}
        </Typography>
        {!!combos.length && (
          <>
            <Typography
              variant="body2"
              sx={{ color: 'text.secondary', mb: 1.5, maxWidth: '80ch' }}
            >
              {t('experimental.combosKey')}
            </Typography>
            {cards(combos, typed.length)}
          </>
        )}
      </Box>
    </Box>
  )
}

function ComboCard({
  combo,
  selected,
  disabled,
  onSelect,
}: {
  combo: ReadyCombo
  selected: boolean
  disabled: boolean
  onSelect: () => void
}) {
  const { t } = useTranslation('shell')
  const { data } = useContext(DataContext)
  const {
    teamChar: { hitMode },
  } = useContext(TeamCharacterContext)
  const { target, rotation, seconds, minConstellation = 0 } = combo

  const hits = useMemo(() => {
    const display = data.data[0]?.display ?? {}
    return target.targets.map((hit) => {
      const node = objPathValue(display, hit.path) as NumNode | undefined
      return {
        ...hit,
        info: node && resolveInfo(data.get(node).info),
        value: data.get(customTargetNode(display, hit, hitMode)).value,
      }
    })
  }, [data, target, hitMode])
  const total = hits.reduce((sum, { value }) => sum + value, 0)
  const constellation = (data.get(input.constellation) as CalcResult).value

  return (
    <CardThemed
      sx={{
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        outline: selected ? '2px solid' : undefined,
        outlineColor: (theme) => theme.palette.accent.main,
      }}
    >
      <Box>
        <Typography variant="h6" component="h3" sx={{ lineHeight: 1.3 }}>
          {target.name}
        </Typography>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{rotation}</Typography>
      </Box>
      {!isTyped(combo) && <ComboTeam team={combo.team} />}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'end',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box>
          <Typography
            sx={{ fontSize: '1.6rem', fontWeight: 700, lineHeight: 1.2 }}
          >
            {round(total)}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('experimental.comboTotal')}
            {!!seconds && (
              <Box component="span" sx={{ display: 'block' }}>
                {t('experimental.comboDps', {
                  dps: round(total / seconds),
                  seconds,
                })}
              </Box>
            )}
          </Typography>
        </Box>
        <Button
          color="accent"
          variant={selected ? 'outlined' : 'contained'}
          aria-pressed={selected}
          disabled={disabled}
          onClick={onSelect}
        >
          {selected ? t('experimental.comboUsed') : t('experimental.comboUse')}
        </Button>
      </Box>
      <Notes
        title={t('experimental.comboConditions')}
        notes={combo.conditions}
      />
      {constellation < minConstellation && (
        <Typography variant="body2" sx={{ color: 'warning.main' }}>
          {t('experimental.comboNeeds', { count: minConstellation })}
        </Typography>
      )}
      <Accordion
        disableGutters
        elevation={0}
        sx={{
          bgcolor: tokens.tint,
          borderRadius: 1,
          '&::before': { display: 'none' },
        }}
      >
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography sx={{ fontWeight: 600 }}>
            {isTyped(combo)
              ? t('experimental.typed.hits')
              : t('experimental.comboDetails')}
          </Typography>
        </AccordionSummary>
        <AccordionDetails
          sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 0 }}
        >
          <Box
            component="ul"
            sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.75 }}
          >
            {hits.map((hit, i) => (
              <Box
                component="li"
                // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
                key={i}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 1.5,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Box
                    component="span"
                    sx={{
                      fontWeight: 600,
                      color:
                        hit.info?.variant && hit.info.variant !== 'invalid'
                          ? `${hit.info.variant}.main`
                          : undefined,
                    }}
                  >
                    {hit.weight} ×{' '}
                    {hit.description || (
                      <>
                        {hit.info?.name} {hit.info?.textSuffix}
                      </>
                    )}
                  </Box>{' '}
                  <ReactionText reaction={hit.reaction} />
                  {!!Object.keys(hit.bonusStats).length && (
                    <Typography variant="body2">
                      {Object.entries(hit.bonusStats)
                        .map(
                          ([key, value]) =>
                            `${KeyMap.getStr(key) ?? key} +${value}${getUnitStr(key)}`
                        )
                        .join(', ')}
                    </Typography>
                  )}
                </Box>
                <Box
                  sx={{
                    flexShrink: 0,
                    textAlign: 'right',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {round(hit.value)}
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {total ? Math.round((hit.value / total) * 100) : 0}%
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
          <Notes
            title={t('experimental.comboAssumptions')}
            notes={combo.assumptions}
          />
        </AccordionDetails>
      </Accordion>
    </CardThemed>
  )
}

function ComboTeam({ team }: { team: CharacterKey[] }) {
  const { t } = useTranslation(['shell', 'charNames_gen'])
  const { gender } = useDBMeta()
  const database = useDatabase()
  const {
    team: { loadoutData },
  } = useContext(TeamCharacterContext)
  const members = loadoutData.map(
    (loadoutDatum) => database.teamChars.get(loadoutDatum?.teamCharId)?.key
  )
  return (
    <Box>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
        {t('experimental.comboTeam')}
      </Typography>
      <Box sx={{ display: 'flex', gap: 0.75 }}>
        {team.map((key) => {
          const name = t(
            `charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`
          )
          return (
            <Tooltip key={key} title={name}>
              <Box role="img" aria-label={name} sx={{ display: 'flex' }}>
                <CharacterAvatar
                  characterKey={key}
                  size={40}
                  sx={{ opacity: members.includes(key) ? 1 : 0.45 }}
                />
              </Box>
            </Tooltip>
          )
        })}
      </Box>
      {team.some((key) => !members.includes(key)) && (
        <Typography variant="body2" sx={{ color: 'warning.main', mt: 0.5 }}>
          {t('experimental.comboTeamOther')}
        </Typography>
      )}
    </Box>
  )
}

function ReactionText({
  reaction,
}: {
  reaction: ReadyCombo['target']['targets'][number]['reaction']
}): ReactNode {
  if (!reaction) return null
  if (reaction === 'spread' || reaction === 'aggravate')
    return <AdditiveReactionModeText reaction={reaction} />
  return <AmpReactionModeText reaction={reaction} />
}

function Notes({ title, notes }: { title: string; notes: string[] }) {
  if (!notes.length) return null
  return (
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {title}
      </Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {notes.map((note) => (
          <Typography key={note} variant="body2" component="li">
            {note}
          </Typography>
        ))}
      </Box>
    </Box>
  )
}
