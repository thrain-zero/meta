import {
  useDataEntryBase,
  useDataManagerKeys,
} from '@genshin-optimizer/common/database-ui'
import {
  CardThemed,
  ModalWrapper,
  TextFieldLazy,
} from '@genshin-optimizer/common/ui'
import { copyText, range } from '@genshin-optimizer/common/util'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import DeleteIcon from '@mui/icons-material/Delete'
import DownloadIcon from '@mui/icons-material/Download'
import UploadIcon from '@mui/icons-material/Upload'
import { Box, Button, Chip, Snackbar, Typography } from '@mui/material'
import { useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionMenu, useConfirm } from '../page'
import { UploadCard } from './UploadCard'

/** The four save slots, each holding a separate inventory. */
export function DatabaseCard({ readOnly = false }: { readOnly?: boolean }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: 'repeat(auto-fit, minmax(340px, 1fr))',
        },
        gap: 2,
      }}
    >
      {range(0, 3).map((i) => (
        <SaveSlot key={i} index={i} readOnly={readOnly} />
      ))}
    </Box>
  )
}

function SaveSlot({ index, readOnly }: { index: number; readOnly: boolean }) {
  const {
    databases,
    database: mainDB,
    setDatabase,
  } = useContext(DatabaseContext)
  const database = databases[index]
  const { name, lastEdit } = useDataEntryBase(database.dbMeta)
  const current = mainDB === database
  const { t } = useTranslation(['shell', 'ui', 'settings'])
  const [uploadOpen, setUploadOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [confirm, confirmDialog] = useConfirm()

  const counts = [
    ['characters', useDataManagerKeys(database.chars).length],
    ['artifacts', useDataManagerKeys(database.arts).length],
    ['weapons', useDataManagerKeys(database.weapons).length],
    ['teams', useDataManagerKeys(database.teams).length],
  ] as const
  const hasData = counts.some(([, n]) => n)

  const copy = () =>
    copyText(JSON.stringify(database.exportGOOD())).then((ok) =>
      setMessage(t(ok ? 'shell:slots.copied' : 'shell:slots.copyFailed'))
    )

  const download = () => {
    const stamp = new Date()
      .toISOString()
      .split('.')[0]
      .replace('T', '_')
      .replaceAll(':', '-')
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(database.exportGOOD())], {
        type: 'application/json',
      })
    )
    const a = document.createElement('a')
    a.download = `${name.trim().replaceAll(' ', '_')}_${stamp}.json`
    a.href = url
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  const erase = () =>
    confirm({
      title: t('shell:slots.eraseTitle', { name }),
      body: t('shell:slots.eraseBody'),
      confirmLabel: t('shell:slots.erase'),
      danger: true,
      onConfirm: () => {
        database.clear()
        database.toExtraLocalDB()
      },
    })

  const switchTo = () => {
    if (current) return
    mainDB.toExtraLocalDB()
    database.swapStorage(mainDB)
    setDatabase(index, database)
  }

  return (
    <CardThemed
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        p: 2,
        ...(current && {
          boxShadow: (theme) => `inset 0 0 0 2px ${theme.palette.accent.main}`,
        }),
      }}
    >
      {confirmDialog}
      <ModalWrapper open={uploadOpen} onClose={() => setUploadOpen(false)}>
        <UploadCard
          index={index}
          onReplace={() => {
            setUploadOpen(false)
            setMessage(t('shell:import.done'))
          }}
          onClose={() => setUploadOpen(false)}
        />
      </ModalWrapper>
      <Snackbar
        open={!!message}
        autoHideDuration={3500}
        onClose={() => setMessage('')}
        message={message}
      />
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <TextFieldLazy
          size="small"
          fullWidth
          label={t('shell:slots.name', { index: index + 1 })}
          value={name}
          disabled={readOnly}
          onChange={(name) => {
            database.dbMeta.set({ name })
            database.toExtraLocalDB()
          }}
        />
        {current ? (
          <Chip label={t('shell:slots.inUse')} color="primary" />
        ) : (
          <Button disabled={readOnly} onClick={switchTo} sx={{ flexShrink: 0 }}>
            {t('shell:slots.use')}
          </Button>
        )}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {counts.map(([key, count]) => (
          <Box key={key} sx={{ minWidth: 0 }}>
            <Typography variant="h6" component="div">
              {count}
            </Typography>
            <Typography
              variant="caption"
              component="div"
              noWrap
              sx={{ color: 'text.secondary' }}
            >
              {t(`ui:tabs.${key}`)}
            </Typography>
          </Box>
        ))}
      </Box>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {hasData && lastEdit
          ? t('shell:slots.saved', {
              date: new Date(lastEdit).toLocaleString(),
            })
          : t('shell:slots.empty')}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 'auto' }}>
        <Button
          startIcon={<UploadIcon />}
          onClick={() => setUploadOpen(true)}
          disabled={readOnly}
        >
          {t('shell:slots.import')}
        </Button>
        <Button
          startIcon={<DownloadIcon />}
          onClick={download}
          disabled={!hasData}
        >
          {t('shell:slots.backup')}
        </Button>
        <ActionMenu
          label={t('shell:common.more')}
          actions={[
            {
              key: 'copy',
              icon: <ContentCopyIcon />,
              label: t('shell:slots.copy'),
              onClick: copy,
              disabled: !hasData,
            },
            {
              key: 'erase',
              icon: <DeleteIcon />,
              label: t('shell:slots.erase'),
              onClick: erase,
              disabled: !hasData || readOnly,
              danger: true,
              divider: true,
            },
          ]}
        />
      </Box>
    </CardThemed>
  )
}
