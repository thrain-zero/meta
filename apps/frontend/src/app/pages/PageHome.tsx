import {
  useDataManagerKeys,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import {
  ArrowForwardIcon,
  DatabaseIcon,
  ExpandMoreIcon,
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
import type { Added } from '@genshin-optimizer/gi/ui'
import {
  AddEverythingButton,
  CharacterAvatar,
  CharacterTile,
  DatabaseCard,
  UidImportCard,
  UploadCard,
  useConfirm,
} from '@genshin-optimizer/gi/ui'
import {
  Alert,
  Box,
  Button,
  ButtonBase,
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
import { Hero } from './Hero'
import styles from './Home.module.css'
import { artifactsOf, findSetups } from './setups'
import { InventoryTools } from './Welcome'

const recentTeams = 6
const quickCharacters = 14

export default function PageHome() {
  const counts = useInventoryCounts()
  const isNew = !counts.chars && !counts.arts && !counts.weapons
  const { t } = useTranslation('shell')
  // Here, because the first characters turn the welcome into the dashboard
  const [message, setMessage] = useState('')
  const onAdded = (added: Added) =>
    setMessage(
      t('everything.done', {
        characters: t('everything.characters', { count: added.characters }),
        weapons: t('everything.weapons', { count: added.weapons }),
      })
    )
  return (
    <>
      {isNew ? (
        <Welcome onAdded={onAdded} />
      ) : (
        <Dashboard onAdded={onAdded} onMessage={setMessage} />
      )}
      <Snackbar
        open={!!message}
        autoHideDuration={6000}
        onClose={() => setMessage('')}
        message={message}
      />
    </>
  )
}

function useDatabaseIndex() {
  const { databases, database } = useContext(DatabaseContext)
  return Math.max(0, databases.indexOf(database))
}

function Welcome({ onAdded }: { onAdded: (added: Added) => void }) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const index = useDatabaseIndex()
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'file' | 'uid' | null>(null)
  const close = () => setDialog(null)
  const optimize = () => navigate('/optimize')

  return (
    <>
      <Hero>
        <AddEverythingButton color="accent" size="large" onAdded={onAdded} />
        <Button
          variant="outlined"
          size="large"
          startIcon={<UidIcon />}
          onClick={() => setDialog('uid')}
        >
          {t('home.uid')}
        </Button>
      </Hero>
      <div className={styles.content}>
        <InventoryTools
          onImport={() => setDialog('file')}
          onSample={() => {
            addSampleData(database)
            optimize()
          }}
        />
        <DatabaseSection />
      </div>
      <UidImport open={dialog === 'uid'} onClose={close} onDone={optimize} />
      <ModalWrapper
        open={dialog === 'file'}
        onClose={close}
        containerProps={{ maxWidth: 'sm' }}
      >
        <UploadCard index={index} onClose={close} onReplace={optimize} />
      </ModalWrapper>
    </>
  )
}

function Dashboard({
  onAdded,
  onMessage,
}: {
  onAdded: (added: Added) => void
  onMessage: (message: string) => void
}) {
  const { t } = useTranslation(['shell', 'ui', 'charNames_gen'])
  const database = useDatabase()
  const index = useDatabaseIndex()
  const { name: dbName } = useDBMeta()
  const [importing, setImporting] = useState(false)
  const [importingUid, setImportingUid] = useState(false)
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
    <>
      {confirmDialog}
      <ModalWrapper
        open={importing}
        onClose={() => setImporting(false)}
        containerProps={{ maxWidth: 'sm' }}
      >
        <UploadCard
          index={index}
          onClose={() => setImporting(false)}
          onReplace={() => {
            setImporting(false)
            onMessage(t('shell:import.done'))
          }}
        />
      </ModalWrapper>
      <UidImport
        open={importingUid}
        onClose={() => setImportingUid(false)}
        onDone={(count) => {
          setImportingUid(false)
          onMessage(t('shell:uid.done', { count }))
        }}
      />
      <Hero
        note={
          <p className={styles.inventoryName}>
            <DatabaseIcon />
            {dbName}
          </p>
        }
      >
        <Button
          color="accent"
          size="large"
          startIcon={<UidIcon />}
          onClick={() => setImportingUid(true)}
        >
          {t('shell:home.uid')}
        </Button>
        <Button
          variant="outlined"
          size="large"
          startIcon={<UploadIcon />}
          onClick={() => setImporting(true)}
        >
          {t('shell:home.update')}
        </Button>
        <AddEverythingButton
          variant="outlined"
          size="large"
          onAdded={onAdded}
        />
      </Hero>
      <div className={styles.content}>
        <QuickOptimize />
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
        <RecentTeams />
        <DatabaseSection />
        <ScannerLink />
      </div>
    </>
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
    <ModalWrapper
      open={open}
      onClose={onClose}
      containerProps={{ maxWidth: 'sm' }}
    >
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
  const { name } = useDBMeta()
  return (
    <details className={styles.database}>
      <summary>
        <DatabaseIcon />
        {t('home.database')}
        <Typography
          variant="body2"
          noWrap
          sx={{ ml: 'auto', color: 'text.secondary' }}
        >
          {name}
        </Typography>
        <ExpandMoreIcon />
      </summary>
      <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>
        {t('slots.desc')}
      </Typography>
      <DatabaseCard />
    </details>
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
    // With every character in the inventory, those with artifacts matter most
    const rank = (key: CharacterKey) =>
      (database.charMeta.get(key).favorite ? 10000 : 0) +
      artifactsOf(database, key) * 1000 +
      (database.chars.get(key)?.level ?? 0)
    return (
      metas &&
      [...charKeys].sort((a, b) => rank(b) - rank(a)).slice(0, quickCharacters)
    )
  }, [charKeys, metas, database])

  return (
    <div className={styles.panel}>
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
              gridAutoColumns: '132px',
              gridTemplateColumns: {
                sm: 'repeat(auto-fill, minmax(132px, 1fr))',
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
            {t('shell:home.noCharacters')}
          </Typography>
        )}
      </Section>
    </div>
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
