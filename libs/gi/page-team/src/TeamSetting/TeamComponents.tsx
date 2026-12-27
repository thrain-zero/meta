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
import type { CharacterSheet } from '@genshin-optimizer/gi/sheets'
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
import { Suspense, useContext, useMemo } from 'react'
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
            <MemberWeapon loadoutDatum={loadoutDatum} />
            <TeamBuffDisplay />
            <CharArtifactCondDisplay />
            <CharWeaponCondDisplay />
            <CharTalentCondDisplay />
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
function CharArtifactCondDisplay() {
  const { data } = useContext(DataContext)
  const sections = useMemo(
    () =>
      Object.entries(dataSetEffects(data)).flatMap(([setKey, setNums]) =>
        setNums.flatMap((sn) => getArtSheet(setKey).setEffectDocument(sn) ?? [])
      ),
    [data]
  )
  if (!sections) return null
  return <DocumentDisplay bgt="light" sections={sections} teamBuffOnly={true} />
}
function CharWeaponCondDisplay() {
  const {
    character: { key: charKey },
  } = useContext(CharacterContext)
  const { teamData } = useContext(DataContext)
  const weaponSheet = teamData[charKey]!.weaponSheet
  if (!weaponSheet.document) return null
  return (
    <DocumentDisplay
      bgt="light"
      sections={weaponSheet.document}
      teamBuffOnly={true}
    />
  )
}
function CharTalentCondDisplay() {
  const {
    character: { key: charKey },
  } = useContext(CharacterContext)
  const { teamData } = useContext(DataContext)
  const characterSheet = teamData[charKey]!.characterSheet as CharacterSheet
  const charRegion = getCharStat(charKey).region
  const sections = [
    ...(charRegion === 'nodKrai'
      ? []
      : [MoonsignConditionalSection(charKey, characterSheet)]),
    ...Object.values(characterSheet.talent).flatMap((sts) => sts.sections),
  ]
  if (!sections) return null
  return <DocumentDisplay bgt="light" sections={sections} teamBuffOnly={true} />
}
