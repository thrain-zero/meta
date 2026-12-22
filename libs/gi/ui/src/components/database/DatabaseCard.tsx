import {
  useDataEntryBase,
  useDataManagerKeys,
} from '@genshin-optimizer/common/database-ui'
import {
  CheckIcon,
  ContentCopyIcon,
  DatabaseIcon,
  DeleteIcon,
  DownloadIcon,
  GroupsIcon,
} from '@genshin-optimizer/common/svgicons'
import { CardThemed, TextFieldLazy, tokens } from '@genshin-optimizer/common/ui'
import { copyText, range } from '@genshin-optimizer/common/util'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import { Box, Button, ButtonBase, Snackbar, Typography } from '@mui/material'
import { useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MenuSymbol } from '../item/Symbols'
import { ActionMenu, useConfirm } from '../page'

/**
 * The four saves, each holding a separate inventory. Tapping one switches to
 * it. When read only, tapping just shows it, so its backup can be downloaded.
 */
export function DatabaseCard({ readOnly = false }: { readOnly?: boolean }) {
  const { databases, database, setDatabase } = useContext(DatabaseContext)
  const active = Math.max(0, databases.indexOf(database))
  const [viewed, setViewed] = useState(active)
  const shown = readOnly ? viewed : active

  const pick = (index: number) => {
    if (readOnly) return setViewed(index)
    if (index === active) return
    const next = databases[index]
    database.toExtraLocalDB()
    next.swapStorage(database)
    setDatabase(index, next)
  }

  return (
    <CardThemed>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(4, minmax(0, 1fr))',
          },
          gap: 1,
          p: 1.25,
          bgcolor: tokens.surfaceSunken,
        }}
      >
        {range(0, 3).map((i) => (
          <SlotTab
            key={i}
            index={i}
            selected={i === shown}
            onClick={() => pick(i)}
          />
        ))}
      </Box>
      <SlotPanel key={shown} index={shown} readOnly={readOnly} />
    </CardThemed>
  )
}

function SlotTab({
  index,
  selected,
  onClick,
}: {
  index: number
  selected: boolean
  onClick: () => void
}) {
  const { databases } = useContext(DatabaseContext)
  const { t } = useTranslation('shell')
  const database = databases[index]
  const { name } = useDataEntryBase(database.dbMeta)
  const count = useDataManagerKeys(database.chars).length
  const Icon = selected ? CheckIcon : DatabaseIcon
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={selected}
      sx={{
        justifyContent: 'flex-start',
        gap: 1.25,
        px: 1.5,
        py: 1,
        borderRadius: 1.25,
        textAlign: 'left',
        color: 'text.primary',
        bgcolor: selected ? tokens.accentSoft : 'transparent',
        boxShadow: `inset 0 0 0 1px ${selected ? tokens.accent : tokens.line}`,
        '& svg': { color: selected ? 'accent.main' : 'text.secondary' },
        '&:hover': { bgcolor: selected ? undefined : 'action.hover' },
      }}
    >
      <Icon />
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 650, lineHeight: 1.25 }}>
          {name}
        </Typography>
        <Typography
          noWrap
          variant="caption"
          component="div"
          sx={{ color: 'text.secondary', lineHeight: 1.3 }}
        >
          {count ? t('slots.characters', { count }) : t('slots.empty')}
        </Typography>
      </Box>
    </ButtonBase>
  )
}

function SlotPanel({ index, readOnly }: { index: number; readOnly: boolean }) {
  const { databases } = useContext(DatabaseContext)
  const database = databases[index]
  const { name, lastEdit } = useDataEntryBase(database.dbMeta)
  const { t } = useTranslation(['shell', 'ui'])
  const [message, setMessage] = useState('')
  const [confirm, confirmDialog] = useConfirm()

  const counts = [
    [
      'characters',
      <MenuSymbol key="i" name="characters" />,
      useDataManagerKeys(database.chars).length,
    ],
    [
      'artifacts',
      <MenuSymbol key="i" name="artifacts" />,
      useDataManagerKeys(database.arts).length,
    ],
    [
      'weapons',
      <MenuSymbol key="i" name="weapons" />,
      useDataManagerKeys(database.weapons).length,
    ],
    [
      'teams',
      <GroupsIcon key="i" />,
      useDataManagerKeys(database.teams).length,
    ],
  ] as const
  const hasData = counts.some(([, , n]) => n)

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

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        p: { xs: 1.5, sm: 2 },
      }}
    >
      {confirmDialog}
      <Snackbar
        open={!!message}
        autoHideDuration={3500}
        onClose={() => setMessage('')}
        message={message}
      />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(4, minmax(0, 1fr))',
          },
          gap: 0.5,
        }}
      >
        {counts.map(([key, icon, count]) => (
          <ButtonBase
            key={key}
            href={`#/${key}`}
            disabled={readOnly}
            sx={{
              justifyContent: 'flex-start',
              gap: 1.25,
              p: 1,
              borderRadius: 1.25,
              color: 'text.primary',
              '& > svg, & > .menu-symbol': {
                color: 'accent.main',
                fontSize: 28,
              },
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            {icon}
            <Box sx={{ textAlign: 'left', minWidth: 0 }}>
              <Typography
                component="div"
                sx={{ fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.15 }}
              >
                {count}
              </Typography>
              <Typography
                variant="caption"
                component="div"
                noWrap
                sx={{ color: 'text.secondary', lineHeight: 1.25 }}
              >
                {t(`ui:tabs.${key}`)}
              </Typography>
            </Box>
          </ButtonBase>
        ))}
      </Box>
      <Box
        sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}
      >
        <TextFieldLazy
          size="small"
          label={t('shell:slots.name')}
          value={name}
          disabled={readOnly}
          onChange={(name) => {
            database.dbMeta.set({ name })
            database.toExtraLocalDB()
          }}
          sx={{ flex: '1 1 200px', maxWidth: { sm: 300 } }}
        />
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
        {hasData && lastEdit > 0 && (
          <Typography
            variant="caption"
            sx={{ color: 'text.secondary', ml: { sm: 'auto' } }}
          >
            {t('shell:slots.saved', {
              date: new Date(lastEdit).toLocaleString(),
            })}
          </Typography>
        )}
      </Box>
    </Box>
  )
}
