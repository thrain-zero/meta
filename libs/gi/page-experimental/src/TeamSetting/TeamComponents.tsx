import { ExpandMoreIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed, ImgIcon, SqBadge } from '@genshin-optimizer/common/ui'
import { colorToRgbaString, hexToColor } from '@genshin-optimizer/common/util'
import { artifactAsset } from '@genshin-optimizer/gi/assets'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import type { LoadoutDatum } from '@genshin-optimizer/gi/db'
import type {
  CharacterContextObj,
  TeamCharacterContextObj,
} from '@genshin-optimizer/gi/db-ui'
import {
  CharacterContext,
  TeamCharacterContext,
  useBuildTc,
  useCharacter,
  useDatabase,
  useDBMeta,
  useTeam,
  useTeamChar,
} from '@genshin-optimizer/gi/db-ui'
import { ArtifactSetPicker } from '@genshin-optimizer/gi/page-team'
import type {
  CharacterSheet,
  DocumentSection,
} from '@genshin-optimizer/gi/sheets'
import {
  dataSetEffects,
  getArtSheet,
  MoonsignConditionalSection,
} from '@genshin-optimizer/gi/sheets'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import type { dataContextObj } from '@genshin-optimizer/gi/ui'
import {
  ArtifactSetName,
  CharacterCardEquipmentRow,
  DataContext,
  DocumentDisplay,
  FieldDisplayList,
  NodeFieldDisplay,
} from '@genshin-optimizer/gi/ui'
import { uiInput as input } from '@genshin-optimizer/gi/wr'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  CardActionArea,
  Divider,
  Skeleton,
  Typography,
} from '@mui/material'
import { isValidElement, Suspense, useContext, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { MemberHeader, MemberWeapon } from './MemberEditors'

export function TeamBuffDisplay() {
  const { t } = useTranslation('page_team')
  const { data } = useContext(DataContext)
  const nodes = useMemo(() => {
    const teamBuffs = data.getTeamBuff()
    const nodes = [
      ...Object.values(teamBuffs.total ?? {}),
      ...Object.values(teamBuffs.premod ?? {}),
      ...Object.values(teamBuffs.enemy ?? {}),
    ] as const

    return nodes.filter((node) => !node.isEmpty && node.value !== 0)
  }, [data])

  if (!nodes.length) return null
  return (
    <Accordion
      sx={(theme) => ({
        bgcolor: theme.palette.contentLight.main,
        borderRadius: '4px',
        '&:before': {
          display: 'none',
        },
      })}
      disableGutters
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography>{t('teamComponents.teamBuffs')}</Typography>
          <SqBadge sx={{ ml: 1 }} color={nodes.length ? 'success' : 'info'}>
            {nodes.length}
          </SqBadge>
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ p: 0 }}>
        <Divider />
        <FieldDisplayList bgt="light">
          {nodes.map((n) => (
            <NodeFieldDisplay key={JSON.stringify(n.info)} calcRes={n} />
          ))}
        </FieldDisplayList>
      </AccordionDetails>
    </Accordion>
  )
}
export function TeammateDisplay({
  teamCharId,
  dataContextValue,
  teamId,
}: {
  teamCharId: string
  teamId: string
  dataContextValue: dataContextObj
}) {
  const { t } = useTranslation(['page_team', 'charNames_gen'])
  const database = useDatabase()
  const { gender } = useDBMeta()
  const { teamData } = dataContextValue
  const team = useTeam(teamId)!
  const teamChar = useTeamChar(teamCharId)!
  const loadoutDatum = database.teams.getLoadoutDatum(teamId, teamCharId)!
  const teamMateKey = teamChar?.key
  const character = useCharacter(teamMateKey)!
  const { key: characterKey } = character

  const dataBundle = teamData[teamMateKey]
  const teammateCharacterContext: TeamCharacterContextObj | undefined = useMemo(
    () =>
      dataBundle && {
        teamId,
        team,
        teamCharId,
        teamChar,
        loadoutDatum,
      },
    [teamId, team, teamCharId, teamChar, dataBundle, loadoutDatum]
  )
  const characterContext: CharacterContextObj | undefined = useMemo(
    () => ({
      character,
    }),
    [character]
  )
  const teamMateDataContext: dataContextObj | undefined = useMemo(
    () =>
      dataBundle && {
        data: dataBundle.target,
        teamData: teamData,
      },
    [dataBundle, teamData]
  )
  if (
    !teamMateKey ||
    !teammateCharacterContext ||
    !teamMateDataContext ||
    !characterContext
  )
    return null

  const elementKey = getCharEle(characterKey)
  return (
    <TeamCharacterContext.Provider value={teammateCharacterContext}>
      <DataContext.Provider value={teamMateDataContext}>
        <CharacterContext.Provider value={characterContext}>
          <Suspense
            fallback={
              <Skeleton variant="rectangular" width="100%" height={600} />
            }
          >
            <CardThemed
              bgt="light"
              sx={(theme) => {
                const color = elementKey && theme.palette[elementKey]?.main
                const colorrgb = color && hexToColor(color)
                const colorrbga = (alpha = 1) =>
                  (colorrgb && colorToRgbaString(colorrgb, alpha)) ??
                  `rgba(255,255,255,${alpha})`
                return {
                  position: 'relative',
                  border: `1px solid ${colorrbga(0.3)}`,
                  '&:hover': {
                    border: `1px solid ${colorrbga(0.8)}`,
                  },
                }
              }}
            >
              <CardActionArea
                component={Link}
                nativeButton={false}
                to={`${characterKey}`}
                aria-label={t('page_team:cardEdit.open', {
                  name: t(
                    `charNames_gen:${charKeyToLocGenderedCharKey(characterKey, gender)}`
                  ),
                })}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                sx={{ position: 'absolute', inset: 0 }}
              />
              {/* Clicks between the buttons go to the link behind */}
              <Box
                sx={{
                  position: 'relative',
                  pointerEvents: 'none',
                  '& button': { pointerEvents: 'auto' },
                }}
              >
                <MemberHeader loadoutDatum={loadoutDatum} />
              </Box>
            </CardThemed>

            <EquipmentRow loadoutDatum={loadoutDatum} />
            {loadoutDatum.buildType !== 'tc' && <ArtifactSetPicker />}
            <MemberWeapon loadoutDatum={loadoutDatum} />
            <CharWeaponEffects />
            <CharArtifactEffects />
            <TeamBuffDisplay />
            <CharTalentEffects />
          </Suspense>
        </CharacterContext.Provider>
      </DataContext.Provider>
    </TeamCharacterContext.Provider>
  )
}
function EquipmentRow({
  loadoutDatum,
  loadoutDatum: { buildType },
}: {
  loadoutDatum: LoadoutDatum
}) {
  if (buildType !== 'tc') return <CharacterCardEquipmentRow hideWeapon />
  else return <TcEquipmentRow loadoutDatum={loadoutDatum} />
}
function TcEquipmentRow({
  loadoutDatum: { buildTcId },
}: {
  loadoutDatum: LoadoutDatum
}) {
  const { t } = useTranslation('page_team')
  const {
    artifact: { sets },
  } = useBuildTc(buildTcId)!
  return (
    <CardThemed bgt="light" sx={{ flexGrow: 1 }}>
      <Box
        sx={{
          p: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        <SqBadge color="info">{t('teamComponents.tcBadge')}</SqBadge>
        {Object.entries(sets).map(([setKey, number]) => (
          <Box
            key={setKey}
            sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <ImgIcon size={2} src={artifactAsset(setKey, 'flower')} />
            <span>
              <ArtifactSetName setKey={setKey} />
            </span>
            <SqBadge>x{number}</SqBadge>
          </Box>
        ))}
      </Box>
    </CardThemed>
  )
}
/** Everything the weapon does, with the conditions to turn on and off */
function CharWeaponEffects() {
  const {
    character: { key: charKey },
  } = useContext(CharacterContext)
  const { teamData } = useContext(DataContext)
  return <Effects sections={teamData[charKey]!.weaponSheet.document} />
}
/** The same for each artifact set bonus that is active */
function CharArtifactEffects() {
  const { data } = useContext(DataContext)
  const setEffects = useMemo(() => dataSetEffects(data), [data])
  return Object.entries(setEffects).flatMap(([setKey, setNums]) =>
    setNums.map((setNum) => (
      <Effects
        key={setKey + setNum}
        sections={getArtSheet(setKey).setEffectDocument(setNum) ?? []}
      />
    ))
  )
}
function titleKey({ header }: DocumentSection): string | undefined {
  const title = header?.title
  return isValidElement<{ key18?: string }>(title)
    ? title.props.key18
    : undefined
}
function Effects({ sections }: { sections: DocumentSection[] }) {
  const { data } = useContext(DataContext)
  // Some sets only have a title here, because their bonus isn't calculated
  const shown = sections.filter(
    (s) =>
      ('fields' in s || 'states' in s || 'text' in s) &&
      (!s.canShow || data.get(s.canShow).value)
  )
  // The same title again, right below, takes space and says nothing new
  const repeated = new Set(
    shown.filter((s, i) => i && titleKey(s) === titleKey(shown[i - 1]))
  )
  return (
    <DocumentDisplay
      bgt="light"
      sections={shown}
      hideHeader={(section) => repeated.has(section)}
    />
  )
}
/**
 * The talents' team buffs, and every condition to turn on or off. The numbers
 * of the talents themselves are on the character's own page.
 */
function CharTalentEffects() {
  const {
    character: { key: charKey },
  } = useContext(CharacterContext)
  const { data, teamData } = useContext(DataContext)
  const characterSheet = teamData[charKey]!.characterSheet as CharacterSheet
  const charRegion = getCharStat(charKey).region
  const asc = data.get(input.asc).value
  const constellation = data.get(input.constellation).value

  const unlocked = (talentKey: string) => {
    if (talentKey === 'passive1') return asc >= 1
    if (talentKey === 'passive2') return asc >= 4
    if (talentKey.startsWith('constellation'))
      return constellation >= Number(talentKey.slice(-1))
    return true
  }
  const sections = Object.entries(characterSheet.talent).flatMap(
    ([talentKey, { sections }]) =>
      sections.filter(
        (section) =>
          section.teamBuff || ('states' in section && unlocked(talentKey))
      )
  )
  return (
    <Effects
      sections={[
        ...(charRegion === 'nodKrai'
          ? []
          : [MoonsignConditionalSection(charKey, characterSheet)]),
        ...sections,
      ]}
    />
  )
}
