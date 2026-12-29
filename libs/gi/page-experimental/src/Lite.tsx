import {
  useDataManagerKeys,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import {
  AddIcon,
  CheckIcon,
  ContentPasteIcon,
  SportsEsportsIcon,
  UploadFileIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed, ModalWrapper, tokens } from '@genshin-optimizer/common/ui'
import { addSampleData } from '@genshin-optimizer/gi/db'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import {
  AddEverythingButton,
  MenuSymbol,
  PageHeader,
  TeamCard,
  tour,
  UploadCard,
} from '@genshin-optimizer/gi/ui'
import { Box, Button, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { lazy, Suspense, useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useForgetOldCombos } from './combos/hooks'
import { QuickTeam } from './quick/QuickTeam'

const ArtifactShot = lazy(() =>
  import('@genshin-optimizer/gi/page-scanner').then(({ ArtifactShot }) => ({
    default: ArtifactShot,
  }))
)

const words = [
  'main',
  'combo',
  'sets',
  'crit',
  'copies',
  'star',
  'lock',
] as const

/**
 * META for players who want a good team without the details: their teams, each
 * in the small window, and for new players the way to a first build.
 */
export function Lite() {
  const { t } = useTranslation(['shell', 'ui'])
  const { databases, database } = useContext(DatabaseContext)
  const artifacts = useDataManagerKeys(database.arts).length
  const weapons = useDataManagerKeys(database.weapons).length
  const characters = useDataManagerKeys(database.chars).length
  useDataManagerValues(database.teams)
  useForgetOldCombos()
  const teams = database.teams.keys
    .map((id) => ({ id, team: database.teams.get(id) }))
    .filter(({ team }) => team?.loadoutData.some((datum) => datum))
    .sort((a, b) => (b.team?.lastEdit ?? 0) - (a.team?.lastEdit ?? 0))
  const [importing, setImporting] = useState<'file' | 'text'>()
  const [quick, setQuick] = useState<{ teamId?: string }>()
  const [adding, setAdding] = useState(false)
  const closeImport = () => setImporting(undefined)

  const hasArtifacts = !!artifacts
  const hasRoster = !!characters && !!weapons
  const next = !hasArtifacts ? 1 : !hasRoster ? 2 : !teams.length ? 3 : 0

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        maxWidth: 1180,
        width: '100%',
        mx: 'auto',
      }}
    >
      <PageHeader
        title={t('lite.title')}
        description={t('lite.desc')}
        actions={
          <>
            <Button startIcon={<SportsEsportsIcon />} onClick={tour.start}>
              {t('lite.tour')}
            </Button>
            <Button
              data-tour="add-artifact"
              startIcon={<MenuSymbol name="artifacts" />}
              onClick={() => setAdding(true)}
            >
              {t('lite.addArtifact')}
            </Button>
            <Button
              data-tour="new"
              color={next === 3 || !next ? 'accent' : undefined}
              startIcon={<AddIcon />}
              onClick={() => setQuick({})}
            >
              {t('experimental.quick.new')}
            </Button>
          </>
        }
      />
      <ModalWrapper
        open={!!importing}
        onClose={closeImport}
        containerProps={{ maxWidth: 'sm' }}
      >
        <UploadCard
          index={Math.max(0, databases.indexOf(database))}
          startPasting={importing === 'text'}
          onClose={closeImport}
          onReplace={closeImport}
        />
      </ModalWrapper>
      {adding && (
        <Suspense fallback={null}>
          <ArtifactShot onClose={() => setAdding(false)} />
        </Suspense>
      )}
      {quick && (
        <Suspense fallback={null}>
          <QuickTeam
            teamId={quick.teamId}
            onClose={() => setQuick(undefined)}
          />
        </Suspense>
      )}
      {!!teams.length && (
        <Box component="section" data-tour="teams">
          <Typography variant="h5" component="h2" sx={{ mb: 0.5 }}>
            {t('lite.teams')}
          </Typography>
          <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>
            {t('lite.lockHelp')}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns:
                'repeat(auto-fill, minmax(min(100%, 270px), 1fr))',
              gap: 1.5,
            }}
          >
            {teams.map(({ id }) => (
              <TeamCard
                key={id}
                teamId={id}
                lockBelow
                onClick={() => setQuick({ teamId: id })}
              />
            ))}
          </Box>
        </Box>
      )}
      {!!next && (
        <CardThemed>
          <Typography
            variant="h5"
            component="h2"
            sx={{ px: { xs: 2, sm: 3 }, pt: 2.5 }}
          >
            {t('guide.title')}
          </Typography>
          <Box
            component="ol"
            sx={{
              listStyle: 'none',
              m: 0,
              px: { xs: 2, sm: 3 },
              py: 0,
              '& > li + li': { borderTop: `1px solid ${tokens.line}` },
            }}
          >
            <Step
              number={1}
              title={t('guide.artifacts.title')}
              done={
                hasArtifacts && t('guide.artifacts.done', { count: artifacts })
              }
              text={t('guide.artifacts.text')}
              place="artifacts"
            >
              <Button
                component={Link}
                to="/scanner"
                color={next === 1 ? 'accent' : undefined}
              >
                {t('experimental.quick.scan')}
              </Button>
              <Button
                startIcon={<UploadFileIcon />}
                onClick={() => setImporting('file')}
              >
                {t('experimental.quick.upload')}
              </Button>
              <Button
                startIcon={<ContentPasteIcon />}
                onClick={() => setImporting('text')}
              >
                {t('experimental.quick.paste')}
              </Button>
              {!characters && !weapons && (
                <Button variant="text" onClick={() => addSampleData(database)}>
                  {t('welcome.sample')}
                </Button>
              )}
            </Step>
            <Step
              number={2}
              title={t('guide.roster.title')}
              done={
                hasRoster &&
                t('guide.roster.done', {
                  characters: t('everything.characters', { count: characters }),
                  weapons: t('everything.weapons', { count: weapons }),
                })
              }
              text={t('guide.roster.text')}
              place="roster"
            >
              <AddEverythingButton color={next === 2 ? 'accent' : undefined} />
            </Step>
            <Step
              number={3}
              title={t('guide.team.title')}
              text={t('guide.team.text')}
            >
              <Button
                color={next === 3 || !next ? 'accent' : undefined}
                onClick={() => setQuick({})}
              >
                {t('experimental.quick.new')}
              </Button>
            </Step>
            <Step
              number={4}
              title={t('guide.equip.title')}
              text={t('guide.equip.text')}
            />
            <Step
              number={5}
              title={t('guide.later.title')}
              text={t('guide.later.text')}
            >
              <Button
                startIcon={<MenuSymbol name="artifacts" />}
                onClick={() => setAdding(true)}
              >
                {t('lite.addArtifact')}
              </Button>
            </Step>
          </Box>
        </CardThemed>
      )}
      <Box component="section">
        <Typography variant="h5" component="h2" sx={{ mb: 1.5 }}>
          {t('guide.words.title')}
        </Typography>
        <Box
          component="dl"
          sx={{
            m: 0,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            columnGap: 4,
            rowGap: 2,
          }}
        >
          {words.map((word) => (
            <div key={word}>
              <Typography component="dt" sx={{ fontWeight: 650 }}>
                {t(`guide.words.${word}.word`)}
              </Typography>
              <Typography component="dd" sx={{ m: 0, color: 'text.secondary' }}>
                {t(`guide.words.${word}.text`)}
              </Typography>
            </div>
          ))}
        </Box>
      </Box>
      <Box component="section">
        <Typography variant="h5" component="h2" sx={{ mb: 0.5 }}>
          {t('guide.more.title')}
        </Typography>
        <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>
          {t('guide.more.text')}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button component={Link} to="/teams">
            {t('ui:tabs.teams')}
          </Button>
          <Button component={Link} to="/experimental">
            {t('nav.experimental')}
          </Button>
          <Button component={Link} to="/help">
            {t('nav.help')}
          </Button>
        </Box>
      </Box>
    </Box>
  )
}

function Step({
  number,
  title,
  text,
  done,
  place,
  children,
}: {
  number: number
  title: string
  text: string
  /** What there is already. It takes the place of the text and buttons. */
  done?: string | false
  /** For the guided tour */
  place?: string
  children?: ReactNode
}) {
  return (
    <Box
      component="li"
      sx={{ display: 'flex', gap: { xs: 1.5, sm: 2.5 }, py: 2.5 }}
    >
      <Box
        aria-hidden
        sx={{
          flexShrink: 0,
          width: 36,
          height: 36,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          fontWeight: 700,
          border: '1.5px solid',
          borderColor: 'accent.main',
          ...(done
            ? { bgcolor: 'accent.main', color: 'accent.contrastText' }
            : { color: tokens.accentText }),
        }}
      >
        {done ? <CheckIcon fontSize="small" /> : number}
      </Box>
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography variant="h6" component="h2" sx={{ lineHeight: '36px' }}>
          {title}
        </Typography>
        <Typography sx={{ color: 'text.secondary', maxWidth: '64ch' }}>
          {done || text}
        </Typography>
        {!done && !!children && (
          <Box
            data-tour={place}
            sx={{
              width: 'fit-content',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1,
              mt: 1.5,
              '& > *': { flexGrow: { xs: 1, sm: 0 } },
            }}
          >
            {children}
          </Box>
        )}
      </Box>
    </Box>
  )
}
