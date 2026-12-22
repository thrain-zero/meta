import {
  useDataManagerKeys,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import {
  ArrowForwardIcon,
  UidIcon,
  UploadIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed, ModalWrapper } from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import { addSampleData, sampleInventoryName } from '@genshin-optimizer/gi/db'
import {
  DatabaseContext,
  useDatabase,
  useDBMeta,
} from '@genshin-optimizer/gi/db-ui'
import {
  CharacterAvatar,
  CharacterTile,
  DatabaseCard,
  PageHeader,
  SplashArt,
  UidImportCard,
  UidScopeNotice,
  UploadCard,
  useConfirm,
} from '@genshin-optimizer/gi/ui'
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Link,
  Snackbar,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { useContext, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { ScannerLink } from '../ScannerLink'
import { useInventoryCounts } from '../shell/useNavState'
import { uidRelayUrl } from '../uidRelay'
import { findSetups } from './setups'

const recentTeams = 6
const quickCharacters = 14

export default function PageHome() {
  const counts = useInventoryCounts()
  const isNew = !counts.chars && !counts.arts && !counts.weapons
  return isNew ? <Welcome /> : <Dashboard />
}

function useDatabaseIndex() {
  const { databases, database } = useContext(DatabaseContext)
  return Math.max(0, databases.indexOf(database))
}

function Welcome() {
  const { t } = useTranslation(['shell', 'ui'])
  const database = useDatabase()
  const index = useDatabaseIndex()
  const navigate = useNavigate()
  const [importingUid, setImportingUid] = useState(false)
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          lg: 'minmax(0, 5fr) minmax(0, 6fr)',
        },
        gap: { xs: 4, lg: 8 },
        alignItems: 'start',
        maxWidth: 1240,
        mx: 'auto',
        pt: { xs: 0, lg: 3 },
      }}
    >
      <Box>
        <Box
          sx={{
            position: 'relative',
            overflow: 'hidden',
            height: { xs: 230, sm: 320 },
            mb: 3,
            borderRadius: 2,
            boxShadow: 'inset 0 0 0 1px #cdb98f',
            '&::after': {
              content: '""',
              position: 'absolute',
              inset: 0,
              borderRadius: 'inherit',
              boxShadow: 'inset 0 0 0 5px #333c54, inset 0 0 0 6px #cdb98f',
            },
          }}
        >
          <SplashArt characterKey="Columbina" height="150%" at={[52, 48]} />
        </Box>
        <Typography
          component="h1"
          sx={{
            fontSize: { xs: '2.375rem', sm: '3.25rem' },
            fontWeight: 700,
            lineHeight: 1.08,
            textWrap: 'balance',
          }}
        >
          {t('shell:welcome.title')}
        </Typography>
        <Typography
          sx={{
            color: 'text.secondary',
            fontSize: '1.0625rem',
            mt: 2,
            maxWidth: '48ch',
          }}
        >
          {t('shell:welcome.desc')}
        </Typography>
        <Box
          component="ol"
          sx={{
            listStyle: 'none',
            p: 0,
            m: 0,
            mt: 4,
            display: 'flex',
            flexDirection: 'column',
            gap: 2.5,
          }}
        >
          {(['import', 'pick', 'generate'] as const).map((step, i) => (
            <Box
              component="li"
              key={step}
              sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}
            >
              <Box
                aria-hidden
                sx={{
                  width: 32,
                  height: 32,
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '50%',
                  fontWeight: 700,
                  bgcolor: i ? 'contentLight.main' : 'accent.main',
                  color: i ? 'text.primary' : 'accent.contrastText',
                }}
              >
                {i + 1}
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 650 }}>
                  {t(`shell:welcome.${step}.title`)}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t(`shell:welcome.${step}.desc`)}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Button
          color="accent"
          size="large"
          startIcon={<UidIcon />}
          onClick={() => setImportingUid(true)}
          sx={{ py: 1.5, fontSize: '1.125rem' }}
        >
          {t('shell:home.uid')}
        </Button>
        <UidScopeNotice />
        <UidImport
          open={importingUid}
          onClose={() => setImportingUid(false)}
          onDone={() => navigate('/optimize')}
        />
        <UploadCard index={index} onReplace={() => navigate('/optimize')} />
        <ScannerLink />
        <Typography sx={{ color: 'text.secondary', mt: 1 }}>
          {t('shell:welcome.noFile')}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Button
            onClick={() => {
              addSampleData(database)
              navigate('/optimize')
            }}
          >
            {t('shell:welcome.sample')}
          </Button>
          <Button component={RouterLink} to="/characters">
            {t('shell:home.manualCta')}
          </Button>
        </Box>
      </Box>
      <Box sx={{ gridColumn: '1 / -1' }}>
        <DatabaseSection />
      </Box>
    </Box>
  )
}

function Dashboard() {
  const { t } = useTranslation(['shell', 'ui', 'charNames_gen'])
  const database = useDatabase()
  const index = useDatabaseIndex()
  const { name: dbName } = useDBMeta()
  const [importing, setImporting] = useState(false)
  const [importingUid, setImportingUid] = useState(false)
  const [message, setMessage] = useState('')
  const [confirm, confirmDialog] = useConfirm()

  const clearSample = () =>
    confirm({
      title: t('shell:home.sampleClearTitle'),
      body: t('shell:home.sampleClearBody'),
      confirmLabel: t('shell:home.sampleClear'),
      danger: true,
      onConfirm: () => {
        database.clear()
        database.toExtraLocalDB()
      },
    })

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {confirmDialog}
      <ModalWrapper open={importing} onClose={() => setImporting(false)}>
        <UploadCard
          index={index}
          onClose={() => setImporting(false)}
          onReplace={() => {
            setImporting(false)
            setMessage(t('shell:import.done'))
          }}
        />
      </ModalWrapper>
      <UidImport
        open={importingUid}
        onClose={() => setImportingUid(false)}
        onDone={(count) => {
          setImportingUid(false)
          setMessage(t('shell:uid.done', { count }))
        }}
      />
      <Snackbar
        open={!!message}
        autoHideDuration={3500}
        onClose={() => setMessage('')}
        message={message}
      />
      <PageHeader
        title={t('shell:home.title')}
        actions={
          <>
            <Button
              startIcon={<UploadIcon />}
              onClick={() => setImporting(true)}
            >
              {t('shell:home.update')}
            </Button>
            <Button
              color="accent"
              startIcon={<UidIcon />}
              onClick={() => setImportingUid(true)}
            >
              {t('shell:home.uid')}
            </Button>
          </>
        }
      />
      {dbName === sampleInventoryName && (
        <Alert
          severity="info"
          action={
            <Button size="small" variant="text" onClick={clearSample}>
              {t('shell:home.sampleClear')}
            </Button>
          }
        >
          {t('shell:home.sampleNote')}
        </Alert>
      )}
      <QuickOptimize />
      <DatabaseSection />
      <RecentTeams />
      <ScannerLink />
    </Box>
  )
}

function UidImport({
  open,
  onClose,
  onDone,
}: {
  open: boolean
  onClose: () => void
  onDone: (count: number) => void
}) {
  const index = useDatabaseIndex()
  return (
    <ModalWrapper open={open} onClose={onClose}>
      <UidImportCard
        index={index}
        relayUrl={uidRelayUrl}
        onClose={onClose}
        onDone={onDone}
      />
    </ModalWrapper>
  )
}

function DatabaseSection() {
  const { t } = useTranslation('shell')
  return (
    <Section title={t('home.database')}>
      <Typography sx={{ color: 'text.secondary', maxWidth: '72ch', mb: 1.5 }}>
        {t('slots.desc')}
      </Typography>
      <DatabaseCard />
    </Section>
  )
}

function Section({
  title,
  action,
  children,
}: {
  title: ReactNode
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <Box component="section">
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 1,
          mb: 1.25,
          '& > a': { flexShrink: 0 },
        }}
      >
        <Typography variant="h5" component="h2">
          {title}
        </Typography>
        {action}
      </Box>
      {children}
    </Box>
  )
}

function QuickOptimize() {
  const { t } = useTranslation(['shell', 'charNames_gen'])
  const database = useDatabase()
  const { gender } = useDBMeta()
  const charKeys = useDataManagerKeys(database.chars) as CharacterKey[]
  const metas = useDataManagerValues(database.charMeta)
  const top = useMemo(() => {
    const rank = (key: CharacterKey) =>
      (database.charMeta.get(key).favorite ? 1000 : 0) +
      (database.chars.get(key)?.level ?? 0)
    return (
      metas &&
      [...charKeys].sort((a, b) => rank(b) - rank(a)).slice(0, quickCharacters)
    )
  }, [charKeys, metas, database])

  return (
    <CardThemed sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Section
        title={t('shell:home.who')}
        action={
          <Button
            variant="text"
            size="small"
            component={RouterLink}
            to="/optimize"
            endIcon={<ArrowForwardIcon />}
          >
            {t('shell:home.allCharacters')}
          </Button>
        }
      >
        {top.length ? (
          <Box
            sx={{
              display: 'grid',
              gridAutoFlow: { xs: 'column', sm: 'row' },
              gridAutoColumns: '112px',
              gridTemplateColumns: {
                sm: 'repeat(auto-fill, minmax(112px, 1fr))',
              },
              gridTemplateRows: { sm: 'auto' },
              gridAutoRows: { sm: 0 },
              rowGap: 0,
              columnGap: 1.25,
              overflowX: { xs: 'auto', sm: 'hidden' },
              overflowY: 'hidden',
              mx: { xs: -2, sm: 0 },
              px: { xs: 2, sm: 0 },
            }}
          >
            {top.map((key) => (
              <ButtonBase
                key={key}
                component={RouterLink}
                to={`/optimize/${key}`}
                sx={{ overflow: 'hidden', borderRadius: 1.25 }}
              >
                <CharacterTile
                  characterKey={key}
                  label={t(
                    `charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`
                  )}
                />
              </ButtonBase>
            ))}
          </Box>
        ) : (
          <Typography sx={{ color: 'text.secondary' }}>
            {t('shell:home.noCharacters')}{' '}
            <Link component={RouterLink} to="/characters">
              {t('shell:home.manualCta')}
            </Link>
          </Typography>
        )}
      </Section>
    </CardThemed>
  )
}

function RecentTeams() {
  const { t } = useTranslation(['shell', 'ui'])
  const database = useDatabase()
  const dirty = useDataManagerValues(database.teams)
  const setups = useMemo(
    () => dirty && findSetups(database).slice(0, recentTeams),
    [dirty, database]
  )
  return (
    <Section
      title={t('shell:home.recent')}
      action={
        !!setups.length && (
          <Button
            variant="text"
            size="small"
            component={RouterLink}
            to="/teams"
            endIcon={<ArrowForwardIcon />}
          >
            {t('shell:home.allTeams')}
          </Button>
        )
      }
    >
      {setups.length ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              sm: 'repeat(auto-fill, minmax(290px, 1fr))',
            },
            gap: 1.5,
          }}
        >
          {setups.map(({ teamId, team, members }) => (
            <CardThemed key={teamId}>
              <ButtonBase
                component={RouterLink}
                to={`/teams/${teamId}${members[0] ? `/${members[0]}` : ''}`}
                sx={{
                  width: '100%',
                  height: '100%',
                  p: 1.75,
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 1.25,
                  color: 'text.primary',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <Box sx={{ width: '100%' }}>
                  <Typography noWrap sx={{ fontWeight: 650 }}>
                    {team.name}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary' }}
                  >
                    {t('shell:common.edited', {
                      date: new Date(team.lastEdit).toLocaleDateString(),
                    })}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 0.75, minHeight: 48 }}>
                  {members.map((key) => (
                    <CharacterAvatar key={key} characterKey={key} size={48} />
                  ))}
                </Box>
              </ButtonBase>
            </CardThemed>
          ))}
        </Box>
      ) : (
        <CardThemed sx={{ p: 3 }}>
          <Typography sx={{ color: 'text.secondary' }}>
            {t('shell:home.noTeams')}
          </Typography>
        </CardThemed>
      )}
    </Section>
  )
}
