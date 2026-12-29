import {
  AddIcon,
  DeleteForeverIcon,
  ExpandMoreIcon,
} from '@genshin-optimizer/common/svgicons'
import {
  CardThemed,
  NumberInputLazy,
  tokens,
} from '@genshin-optimizer/common/ui'
import { objPathValue } from '@genshin-optimizer/common/util'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import type { CustomTarget } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { getCharEle } from '@genshin-optimizer/gi/stats'
import type { TeamData } from '@genshin-optimizer/gi/ui'
import {
  CharacterAvatar,
  getTeamDataCalc,
  resolveInfo,
} from '@genshin-optimizer/gi/ui'
import type { UIData } from '@genshin-optimizer/gi/uidata'
import type { NumNode } from '@genshin-optimizer/gi/wr'
import { customTargetNode } from '@genshin-optimizer/gi/wr'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Link,
  TextField,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useDeferredValue, useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { AutoConditions } from '../auto/AutoConditions'
import type { HitCase } from '../auto/caseData'
import { hitCases, withChanges } from '../auto/caseData'
import {
  addToTeam,
  typedCombosOf,
  useCharacterFinder,
  useComboMembers,
  useCountReactions,
  useTypedCombos,
} from './hooks'
import { MemberConstraints, useConstraints } from './MemberConstraints'
import type { TypedTurn } from './notation'
import { moveLabel } from './notation'
import { PopularCombos } from './PopularCombos'
import { placePopular } from './teamCombos'
import { getConstraints, trialDatabase } from './trialDatabase'
import type {
  HitEdit,
  HitReaction,
  MemberReading,
  ReactionState,
  ReadHit,
  TypedCombo,
} from './typedCombos'
import {
  exampleCombo,
  hitId,
  hitReactions,
  hitTargets,
  memberGoals,
  typedGoalId,
  understandCombo,
} from './typedCombos'
import { useCharacterName } from './useCharacterName'

const round = (value: number) => Math.round(value).toLocaleString('en-US')
const maxTeam = 4

/** Type what the whole team does, see how META reads it, optimize for it */
export function TeamCombos({
  teamId,
  teamData,
}: {
  teamId: string
  teamData?: TeamData
}) {
  const { t } = useTranslation('shell')
  const { store, combos } = useTypedCombos(teamId)
  const team = useComboMembers(teamId, teamData)
  const find = useCharacterFinder(team.map(({ key }) => key))
  useCountReactions(teamId, combos, team, find)
  // There is always a box to type in
  const shown = combos.length
    ? combos
    : [{ id: '1', text: '', seconds: 20 } satisfies TypedCombo]
  const setCombo = (id: string, change: Partial<TypedCombo>) =>
    store.set(
      teamId,
      shown.map((combo) => (combo.id === id ? { ...combo, ...change } : combo))
    )
  return (
    <Box component="section">
      <Typography variant="h5" component="h2">
        {t('experimental.typed.title')}
      </Typography>
      <Typography
        variant="body2"
        sx={{ color: 'text.secondary', mb: 1.5, maxWidth: '80ch' }}
      >
        {t('experimental.typed.desc')}
      </Typography>
      <PopularCombos
        team={team.map(({ key }) => key)}
        combos={shown}
        onUse={(combo, popular) =>
          store.set(teamId, placePopular(shown, combo, popular))
        }
      />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {shown.map((combo, index) => (
          <ComboEditor
            key={combo.id}
            teamId={teamId}
            teamData={teamData}
            combo={combo}
            combos={shown}
            index={index}
            onChange={(change) => setCombo(combo.id, change)}
            onDelete={
              combos.length
                ? () =>
                    store.set(
                      teamId,
                      combos.filter(({ id }) => id !== combo.id)
                    )
                : undefined
            }
          />
        ))}
        {shown.every(({ text }) => text.trim()) && (
          <Button
            startIcon={<AddIcon />}
            onClick={() => store.add(teamId)}
            sx={{ alignSelf: 'start' }}
          >
            {t('experimental.typed.another')}
          </Button>
        )}
      </Box>
    </Box>
  )
}

function ComboEditor({
  teamId,
  teamData,
  combo,
  combos,
  index,
  onChange,
  onDelete,
}: {
  teamId: string
  teamData?: TeamData
  combo: TypedCombo
  combos: TypedCombo[]
  index: number
  onChange: (change: Partial<TypedCombo>) => void
  onDelete?: () => void
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const store = typedCombosOf(database)
  const navigate = useNavigate()
  const nameOf = useCharacterName()
  const team = useComboMembers(teamId, teamData)
  const find = useCharacterFinder(team.map(({ key }) => key))
  const [showHits, setShowHits] = useState(false)
  // Typing stays quick while the numbers follow
  const deferred = useDeferredValue(combo)
  const { turns, members, missing, reactions, uptimes } = useMemo(
    () => understandCombo(deferred, team, find),
    [deferred, team, find]
  )

  const dataIn = useCaseData(teamId, teamData)
  const memberHits = members.map((member) => ({
    member,
    hits: hitDamage(member, teamData, (key, targets) =>
      hitCases(database, teamId, { [key]: targets }, uptimes)[key]!.map(
        (hits) => ({ ...hits, data: dataIn(hits)?.[key]?.target })
      )
    ),
  }))
  const total = memberHits.reduce(
    (sum, { hits }) => sum + hits.reduce((sum, { value }) => sum + value, 0),
    0
  )
  const unnamed = turns.flatMap(({ name }) => name ?? [])
  const unknown = turns.flatMap(({ unknown }) => unknown)
  const nameless = turns.some(({ character, name }) => !character && !name)
  const addable = missing.slice(0, maxTeam - team.length)

  const setEdit = (id: string, edit: HitEdit) =>
    onChange({ edits: { ...combo.edits, [id]: edit } })
  const teamCharIdOf = (character: CharacterKey) =>
    database.teams
      .get(teamId)
      ?.loadoutData.find(
        (loadoutDatum) =>
          database.teamChars.get(loadoutDatum?.teamCharId)?.key === character
      )?.teamCharId
  const optimize = (character: CharacterKey) => {
    const teamCharId = teamCharIdOf(character)
    const teamChar = database.teamChars.get(teamCharId)
    if (!teamCharId || !teamChar) return
    const goals = memberGoals(combos, character, team, find, (index) =>
      t('experimental.typed.name', { number: index + 1 })
    )
    const place = goals.findIndex(({ id }) => id === typedGoalId(combo))
    if (
      place >= 0 &&
      !database.charMeta.get(character).statsOnly &&
      !getConstraints(database, teamCharId).max
    )
      trialDatabase(database, teamCharId, goals).optConfigs.set(
        teamChar.optConfigId,
        {
          optimizationTarget: [
            'custom',
            `${teamChar.customMultiTargets.length + place}`,
          ],
        }
      )
    navigate(`/experimental/${teamId}/${character}/optimize`)
  }

  return (
    <CardThemed
      sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}
    >
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          gap: 1.5,
        }}
      >
        <TextField
          multiline
          label={t('experimental.typed.name', { number: index + 1 })}
          placeholder={exampleCombo}
          value={combo.text}
          onChange={(e) => onChange({ text: e.target.value })}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { spellCheck: false, autoCapitalize: 'off' },
          }}
          sx={{ flex: '1 1 320px', minWidth: 0 }}
        />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <NumberInputLazy
            float
            label={t('experimental.typed.seconds')}
            value={combo.seconds}
            onChange={(seconds) => onChange({ seconds })}
            slotProps={{ htmlInput: { min: 1, max: 300 } }}
            sx={{ width: 150 }}
          />
          {onDelete && (
            <IconButton
              onClick={onDelete}
              aria-label={t('experimental.typed.delete')}
              title={t('experimental.typed.delete')}
            >
              <DeleteForeverIcon />
            </IconButton>
          )}
        </Box>
      </Box>

      {!!turns.length && (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.75 }}>
            {t('experimental.typed.read')}
          </Typography>
          <Box
            component="ol"
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1,
              m: 0,
              p: 0,
              listStyle: 'none',
            }}
          >
            {turns.map((turn, i) => (
              <Turn key={i} turn={turn} />
            ))}
          </Box>
        </Box>
      )}

      {!!unnamed.length && (
        <Alert severity="warning">
          {t('experimental.typed.noName', { names: unnamed.join(', ') })}
        </Alert>
      )}
      {nameless && (
        <Alert severity="warning">{t('experimental.typed.nameless')}</Alert>
      )}
      {!!unknown.length && (
        <Alert severity="warning">
          {t('experimental.typed.unknown', { parts: unknown.join(', ') })}
        </Alert>
      )}
      {!!missing.length && (
        <Alert
          severity="info"
          action={
            !!addable.length && (
              <Button
                color="accent"
                size="small"
                onClick={() => addToTeam(database, teamId, addable)}
              >
                {t('experimental.typed.add', { count: addable.length })}
              </Button>
            )
          }
        >
          {t(
            addable.length
              ? 'experimental.typed.missing'
              : 'experimental.typed.full',
            { names: missing.map(nameOf).join(', ') }
          )}
        </Alert>
      )}

      {!!members.length && (
        <>
          <Box>
            <Typography
              sx={{ fontSize: '1.6rem', fontWeight: 700, lineHeight: 1.2 }}
            >
              {round(total)}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('experimental.typed.total')}{' '}
              {t('experimental.comboDps', {
                dps: round(total / combo.seconds),
                seconds: combo.seconds,
              })}
            </Typography>
            <Reactions reactions={reactions} />
          </Box>
          <AutoConditions
            teamId={teamId}
            teamData={teamData}
            turns={turns}
            team={team}
            seconds={combo.seconds}
            uptimes={combo.uptimes}
            outdated={!!combo.uptimes && !uptimes}
            onUptimes={(uptimes) =>
              store.setSimulated(teamId, combo.id, { uptimes })
            }
          />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fill, minmax(min(100%, 310px), 1fr))',
              gap: 1.5,
              alignItems: 'start',
            }}
          >
            {memberHits.map(({ member, hits }) => (
              <MemberCombo
                key={member.key}
                member={member}
                hits={hits}
                total={total}
                open={showHits}
                teamCharId={teamCharIdOf(member.key) ?? ''}
                teamData={teamData}
                onEdit={setEdit}
                onOptimize={() => optimize(member.key)}
              />
            ))}
          </Box>
          <Box>
            <Button
              aria-expanded={showHits}
              startIcon={
                <ExpandMoreIcon
                  sx={{ transform: showHits ? 'rotate(180deg)' : undefined }}
                />
              }
              onClick={() => setShowHits(!showHits)}
            >
              {t(
                showHits
                  ? 'experimental.typed.hideHits'
                  : 'experimental.typed.showHits'
              )}
            </Button>
            <Typography
              variant="body2"
              sx={{ color: 'text.secondary', maxWidth: '80ch', mt: 1 }}
            >
              {t('experimental.typed.estimates')}
            </Typography>
            <Typography
              variant="body2"
              sx={{ color: 'text.secondary', maxWidth: '80ch', mt: 0.5 }}
            >
              <Trans t={t} i18nKey="experimental.typed.simulator">
                Changed version of gcsim, under the
                <Link href="assets/gcsim/LICENSE.txt" target="_blank">
                  GNU AGPL
                </Link>
                .<Link href="assets/gcsim/source.tar.gz">Source code</Link>
              </Trans>
            </Typography>
          </Box>
        </>
      )}
      <Notation />
    </CardThemed>
  )
}

/** Says when the damage of reactions is not part of the total, or a guess */
function Reactions({ reactions }: { reactions: ReactionState }) {
  const { t } = useTranslation('shell')
  const nameOf = useCharacterName()
  if (reactions.state === 'none') return null
  if (reactions.state === 'counted' && !reactions.characters.length) return null
  return (
    <Typography
      variant="body2"
      role="status"
      sx={{
        color:
          reactions.state === 'counting' || reactions.state === 'counted'
            ? 'text.secondary'
            : 'warning.main',
        maxWidth: '80ch',
      }}
    >
      {t(`experimental.typed.reacting.${reactions.state}`, {
        names:
          'characters' in reactions
            ? reactions.characters.map(nameOf).join(', ')
            : '',
      })}
    </Typography>
  )
}

/** One part of the combo, the way META reads it */
function Turn({ turn }: { turn: TypedTurn }) {
  const { t } = useTranslation('shell')
  const nameOf = useCharacterName()
  const { character, name, moves, unknown } = turn
  // N3 N3 N3 is easier to check as 3× N3
  const groups: { label: string; count: number }[] = []
  for (const move of moves) {
    const label = move.weight === 1 ? moveLabel(move) : `(${moveLabel(move)})`
    const last = groups.at(-1)
    if (last?.label === label) last.count++
    else groups.push({ label, count: 1 })
  }
  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 0.5,
        p: 0.75,
        pr: 1,
        borderRadius: 1,
        bgcolor: tokens.tint,
      }}
    >
      {character && <CharacterAvatar characterKey={character} size={32} />}
      <Typography
        sx={{
          fontWeight: 600,
          mx: 0.5,
          color: character ? `${getCharEle(character)}.main` : 'warning.main',
        }}
      >
        {character
          ? nameOf(character)
          : (name ?? t('experimental.typed.someone'))}
      </Typography>
      {groups.map(({ label, count }, i) => (
        <Chip
          key={i}
          size="small"
          label={count > 1 ? `${count} × ${label}` : label}
        />
      ))}
      {unknown.map((part, i) => (
        <Chip
          key={`unknown${i}`}
          size="small"
          color="warning"
          variant="outlined"
          label={`${part} ?`}
        />
      ))}
      {!moves.length && !unknown.length && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('experimental.typed.noMoves')}
        </Typography>
      )}
    </Box>
  )
}

interface HitDamage extends ReadHit {
  name: ReactNode
  element?: string
  /** Whether it does anything with the current buffs */
  works: boolean
  value: number
}
/** The numbers of the team when other effects are active, as needed */
function useCaseData(teamId: string, teamData: TeamData | undefined) {
  const database = useDatabase()
  return useMemo(() => {
    const known = new Map([['', teamData]])
    return ({ id, changes }: HitCase) => {
      if (teamData && !known.has(id))
        known.set(
          id,
          getTeamDataCalc(
            withChanges(database, teamId, changes),
            teamId,
            database.gender,
            ''
          )
        )
      return known.get(id)
    }
  }, [database, teamId, teamData])
}

function hitDamage(
  { key, hits }: MemberReading,
  teamData: TeamData | undefined,
  casesOf: (
    key: CharacterKey,
    targets: CustomTarget[]
  ) => { targets: CustomTarget[]; data?: UIData }[]
): HitDamage[] {
  const data = teamData?.[key]?.target
  if (!data) return []
  const display = data.data[0]?.display ?? {}
  const damageOf = (targets: CustomTarget[]) =>
    casesOf(key, targets).reduce(
      (sum, { targets, data }) =>
        targets.reduce(
          (sum, target) =>
            data
              ? sum +
                data.get(
                  customTargetNode(
                    data.data[0]?.display ?? {},
                    target,
                    'avgHit'
                  )
                ).value
              : sum,
          sum
        ),
      0
    )
  return hits.map((hit) => {
    const node = objPathValue(display, hit.path) as NumNode | undefined
    const info = node && resolveInfo(data.get(node).info)
    return {
      ...hit,
      name: (
        <>
          {info?.name ?? hit.path.join(' ')} {info?.textSuffix}
        </>
      ),
      element: info?.variant,
      works: damageOf(hitTargets([{ ...hit, count: 1, reacted: {} }])) > 0,
      value: damageOf(hitTargets([hit])),
    }
  })
}

function MemberCombo({
  member,
  hits,
  total,
  open,
  teamCharId,
  teamData,
  onEdit,
  onOptimize,
}: {
  member: MemberReading
  hits: HitDamage[]
  total: number
  /** Show the hits, to check and correct them */
  open: boolean
  teamCharId: string
  teamData?: TeamData
  onEdit: (id: string, edit: HitEdit) => void
  onOptimize: () => void
}) {
  const { t } = useTranslation('shell')
  const { key, noHits, guessed } = member
  const name = useCharacterName()(key)
  const [showAll, setShowAll] = useState(false)
  const { max } = useConstraints(teamCharId)
  const damage = hits.reduce((sum, { value }) => sum + value, 0)
  const isActive = ({ works, count, read }: HitDamage) =>
    works && (count > 0 || read > 0)
  const active = hits.filter(isActive)
  const triggers = member.stronger.flatMap((reaction) => {
    const count = active
      .filter(({ element }) => hitReactions(element).includes(reaction))
      .reduce((sum, { reacted }) => sum + (reacted[reaction] ?? 0), 0)
    const name = t(`experimental.typed.reactions.${reaction}`)
    return count ? [`${name} ${Math.round(count * 10) / 10}×`] : []
  })
  const rest = hits.filter((hit) => !isActive(hit))
  // Moves that should do damage, but none of their hits does
  const working = new Set(
    hits.filter(({ works }) => works).flatMap(({ moves }) => moves)
  )
  const dead = [...new Set(hits.flatMap(({ moves }) => moves))].filter(
    (move) => !working.has(move)
  )

  // Hu Tao's attacks are Physical here until her Skill's effect is ticked
  const otherElement = active.filter(({ element, reacted }) =>
    member.stronger.some(
      (reaction) =>
        reacted[reaction] && !hitReactions(element).includes(reaction)
    )
  )

  return (
    <Box
      component="section"
      aria-label={name}
      sx={{
        p: 1.5,
        borderRadius: 1,
        border: '1px solid',
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        minWidth: 0,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <CharacterAvatar characterKey={key} size={44} />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography
            component="h3"
            sx={{
              fontWeight: 600,
              lineHeight: 1.25,
              overflowWrap: 'anywhere',
              color: `${getCharEle(key)}.main`,
            }}
          >
            {name}
          </Typography>
          <Typography sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {t('experimental.typed.share', {
              damage: round(damage),
              percent: total ? Math.round((damage / total) * 100) : 0,
            })}
          </Typography>
        </Box>
        <Button
          color="accent"
          size="small"
          disabled={!max && !hits.some(({ count }) => count > 0)}
          onClick={onOptimize}
          aria-label={t('search.optimize', { name })}
          sx={{ flexShrink: 0 }}
        >
          {t('experimental.typed.optimize')}
        </Button>
      </Box>
      {!!triggers.length && (
        <Typography variant="body2">
          {t('experimental.typed.triggers', { reactions: triggers.join(', ') })}
        </Typography>
      )}
      {!!noHits.length && (
        <Typography variant="body2" sx={{ color: 'warning.main' }}>
          {t('experimental.typed.noHits', { moves: noHits.join(', ') })}
        </Typography>
      )}
      {!!dead.length && (
        <Typography variant="body2" sx={{ color: 'warning.main' }}>
          {t('experimental.typed.dead', { moves: dead.join(', ') })}
        </Typography>
      )}
      {!!otherElement.length && (
        <Typography variant="body2" sx={{ color: 'warning.main' }}>
          {t('experimental.typed.otherElement', {
            moves: [
              ...new Set(otherElement.flatMap(({ moves }) => moves)),
            ].join(', '),
          })}
        </Typography>
      )}
      {!!guessed.length && (
        <Typography variant="body2" sx={{ color: 'warning.main' }}>
          {t('experimental.typed.guessed', { moves: guessed.join(', ') })}
        </Typography>
      )}
      <MemberConstraints
        characterKey={key}
        name={name}
        teamCharId={teamCharId}
        teamData={teamData}
      />
      {(open ? [...active, ...(showAll ? rest : [])] : []).map((hit) => (
        <HitRow
          key={hit.path.join()}
          hit={hit}
          stronger={member.stronger}
          onEdit={(edit) => onEdit(hitId(key, hit.path), edit)}
        />
      ))}
      {open && !!rest.length && (
        <Button
          size="small"
          variant="text"
          color="inherit"
          onClick={() => setShowAll(!showAll)}
          sx={{ alignSelf: 'start' }}
        >
          {showAll
            ? t('experimental.typed.less')
            : t('experimental.typed.more', { count: rest.length })}
        </Button>
      )}
    </Box>
  )
}

function HitRow({
  hit,
  stronger,
  onEdit,
}: {
  hit: HitDamage
  /** Reactions this team can cause */
  stronger: HitReaction[]
  onEdit: (edit: HitEdit) => void
}) {
  const { t } = useTranslation('shell')
  const { name, element, count, read, moves, reacted, ownReacted, value } = hit
  const reactions = hitReactions(element).filter(
    (reaction) => stronger.includes(reaction) || reacted[reaction]
  )
  const [, kind, number] =
    hit.path[0].match(/^(passive|lockedPassive|constellation)(\d?)$/) ?? []
  const source = kind && t(`experimental.typed.sources.${kind}`, { number })
  // Only what the player changed is kept, the rest still follows the simulation
  const edited: HitEdit = {
    read,
    ...(count !== read && { count }),
    ...(ownReacted && { reacted: ownReacted }),
  }
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1,
        pt: 1,
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Box sx={{ flex: '1 1 150px', minWidth: 0 }}>
        <Typography
          sx={{
            lineHeight: 1.3,
            overflowWrap: 'anywhere',
            color:
              element && element !== 'invalid' ? `${element}.main` : undefined,
          }}
        >
          {name}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {hit.path[0] === 'reaction'
            ? t('experimental.typed.fromReaction')
            : source
              ? t('experimental.typed.from', {
                  moves: moves.join(', '),
                  source,
                })
              : moves.join(', ')}
        </Typography>
      </Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'flex-end',
          flexGrow: 1,
          gap: 1,
        }}
      >
        {reactions.map((reaction) => (
          <NumberInputLazy
            key={reaction}
            float
            size="small"
            label={t(`experimental.typed.reactions.${reaction}`)}
            value={reacted[reaction] ?? 0}
            onChange={(hits) =>
              onEdit({
                ...edited,
                reacted: { ...reacted, [reaction]: hits },
              })
            }
            slotProps={{ htmlInput: { min: 0, max: count } }}
            sx={{ width: 96 }}
          />
        ))}
        <NumberInputLazy
          float
          size="small"
          label={t('experimental.typed.count')}
          value={count}
          onChange={(count) => onEdit({ ...edited, count })}
          slotProps={{ htmlInput: { min: 0, max: 999 } }}
          sx={{ width: 76 }}
        />
        <Typography
          sx={{
            minWidth: 72,
            textAlign: 'right',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {round(value)}
        </Typography>
      </Box>
    </Box>
  )
}

const notation = [
  ['E, EE', 'skill'],
  ['hE, tE, shE', 'hold'],
  ['Q', 'burst'],
  ['N1, N2, N3', 'normal'],
  ['C, A', 'charged'],
  ['C8F, C2', 'spins'],
  ['P, LP, HP', 'plunge'],
  ['D, J, W', 'dash'],
  ['3[N3D], 3E, N3 x3', 'repeat'],
  ['(Q)', 'sometimes'],
  ['>', 'next'],
] as const
function Notation() {
  const { t } = useTranslation('shell')
  return (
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
          {t('experimental.typed.help')}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'auto minmax(0, 1fr)',
            columnGap: 2,
            rowGap: 0.5,
            m: 0,
          }}
        >
          {notation.map(([moves, key]) => (
            <Box key={key} sx={{ display: 'contents' }}>
              <Typography component="dt" sx={{ fontWeight: 600 }}>
                {moves}
              </Typography>
              <Typography component="dd" sx={{ m: 0 }}>
                {t(`experimental.typed.moves.${key}`)}
              </Typography>
            </Box>
          ))}
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1.5 }}>
          {t('experimental.typed.namesHelp')}
        </Typography>
      </AccordionDetails>
    </Accordion>
  )
}
