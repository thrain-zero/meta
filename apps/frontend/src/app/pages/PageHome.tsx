import {
  useDataManagerKeys,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import { CardThemed, ImgIcon, ModalWrapper } from '@genshin-optimizer/common/ui'
import { timeString } from '@genshin-optimizer/common/util'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import {
  addSampleData,
  RESIN_MAX,
  sampleInventoryName,
} from '@genshin-optimizer/gi/db'
import {
  DatabaseContext,
  useDatabase,
  useDBMeta,
} from '@genshin-optimizer/gi/db-ui'
import {
  CharacterAvatar,
  PageHeader,
  UploadCard,
  useConfirm,
  useResin,
} from '@genshin-optimizer/gi/ui'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import UploadIcon from '@mui/icons-material/Upload'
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
import { brand } from '../brand'
import { ScannerLink } from '../ScannerLink'
import { artifacts, characters, teams, weapons } from '../shell/nav'
import { useInventoryCounts } from '../shell/useNavState'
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
        pt: { xs: 1, lg: 6 },
      }}
    >
      <Box>
        <Typography sx={{ color: 'accent.main', fontWeight: 650, mb: 1.5 }}>
          {brand.name}: {brand.longName}
        </Typography>
        <Typography
          component="h1"
          sx={{
            fontSize: { xs: '2rem', sm: '2.75rem' },
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: '-0.025em',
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
    </Box>
  )
}

function Dashboard() {
  const { t } = useTranslation(['shell', 'ui', 'charNames_gen'])
  const database = useDatabase()
  const index = useDatabaseIndex()
  const { name: dbName } = useDBMeta()
  const [importing, setImporting] = useState(false)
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
      <Snackbar
        open={!!message}
        autoHideDuration={3500}
        onClose={() => setMessage('')}
        message={message}
      />
      <PageHeader
        title={t('shell:home.title')}
        actions={
          <Button startIcon={<UploadIcon />} onClick={() => setImporting(true)}>
            {t('shell:home.update')}
          </Button>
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
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            lg: 'minmax(0, 1fr) 340px',
          },
          gap: 3,
          alignItems: 'start',
        }}
      >
        <RecentTeams />
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Inventory />
          <ScannerLink />
          <Resin />
        </Box>
      </Box>
    </Box>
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
          mb: 1.25,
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
              gridAutoColumns: '76px',
              gridTemplateColumns: {
                sm: 'repeat(auto-fill, minmax(76px, 1fr))',
              },
              gridTemplateRows: { sm: 'auto' },
              gridAutoRows: { sm: 0 },
              rowGap: 0,
              columnGap: 1,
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
                sx={{
                  flexDirection: 'column',
                  gap: 0.75,
                  p: 0.5,
                  overflow: 'hidden',
                  borderRadius: 1.5,
                  color: 'text.primary',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <CharacterAvatar characterKey={key} size={64} />
                <Typography
                  variant="caption"
                  noWrap
                  sx={{ maxWidth: '100%', fontWeight: 600 }}
                >
                  {t(
                    `charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`
                  )}
                </Typography>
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

function Inventory() {
  const { t } = useTranslation(['shell', 'ui'])
  const counts = useInventoryCounts()
  return (
    <Section title={t('shell:nav.inventory')}>
      <CardThemed sx={{ p: 0.75 }}>
        {[characters, artifacts, weapons, teams].map(
          ({ to, icon, i18nKey, count }) => (
            <ButtonBase
              key={to}
              component={RouterLink}
              to={to}
              sx={{
                width: '100%',
                gap: 1.5,
                px: 1.25,
                py: 1,
                borderRadius: 1,
                color: 'text.primary',
                '& svg': { color: 'text.secondary' },
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              {icon}
              <Typography sx={{ flexGrow: 1, textAlign: 'left' }}>
                {t(i18nKey as 'ui:tabs.teams')}
              </Typography>
              <Typography sx={{ fontWeight: 650 }}>{counts[count!]}</Typography>
            </ButtonBase>
          )
        )}
      </CardThemed>
    </Section>
  )
}

function Resin() {
  const { t } = useTranslation('shell')
  const { resin, nextAt, fullAt, now } = useResin()
  return (
    <CardThemed>
      <ButtonBase
        component={RouterLink}
        to="/tools"
        sx={{
          width: '100%',
          p: 1.75,
          gap: 1.5,
          color: 'text.primary',
          textAlign: 'left',
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        <ImgIcon src={imgAssets.resin.fragile} size={2} />
        <Box sx={{ flexGrow: 1 }}>
          <Typography sx={{ fontWeight: 650 }}>
            {resin} / {RESIN_MAX}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {nextAt === undefined
              ? t('tools.resinFull')
              : t('tools.resinFullIn', { time: timeString(fullAt - now) })}
          </Typography>
        </Box>
      </ButtonBase>
    </CardThemed>
  )
}
