import { useDataManagerKeys } from '@genshin-optimizer/common/database-ui'
import {
  GroupsIcon,
  SearchIcon,
  TrendingUpIcon,
} from '@genshin-optimizer/common/svgicons'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import { useDatabase, useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { iconAsset, matchesCharacterAlias } from '@genshin-optimizer/gi/ui'
import {
  Box,
  Dialog,
  InputBase,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material'
import type { KeyboardEvent, ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { allNavItems } from './nav'

type Result = { id: string; icon: ReactNode; text: string; to: string }
const maxResults = 9

/** Jump anywhere: pages, characters (to view or optimize), teams. */
export function QuickSearch({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      sx={{ '& .MuiDialog-container': { alignItems: 'flex-start' } }}
      slotProps={{
        paper: { sx: { mt: { xs: 2, sm: '12vh' }, borderRadius: 3 } },
      }}
    >
      {open && <SearchBody onClose={onClose} />}
    </Dialog>
  )
}

function SearchBody({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation(['shell', 'ui', 'charNames_gen'])
  const navigate = useNavigate()
  const database = useDatabase()
  const { gender } = useDBMeta()
  const charKeys = useDataManagerKeys(database.chars)
  const teamIds = useDataManagerKeys(database.teams)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLocaleLowerCase()
    const pages: Result[] = allNavItems.map(({ to, icon, i18nKey }) => ({
      id: to,
      icon,
      text: t(i18nKey as 'shell:nav.home'),
      to,
    }))
    if (!q) return pages
    const has = (text: string) => text.toLocaleLowerCase().includes(q)
    const charResults = (charKeys as CharacterKey[])
      .map((key) => ({
        key,
        name: t(`charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`),
      }))
      .filter(
        ({ key, name }) =>
          has(name) || has(key) || matchesCharacterAlias(key, q)
      )
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 4)
      .flatMap(({ key, name }) => [
        {
          id: `char-${key}`,
          icon: (
            <Box
              component="img"
              src={iconAsset(key, gender)}
              alt=""
              sx={{ width: 32, height: 32, borderRadius: 1 }}
            />
          ),
          text: name,
          to: `/characters/${key}`,
        },
        {
          id: `opt-${key}`,
          icon: <TrendingUpIcon />,
          text: t('shell:search.optimize', { name }),
          to: `/optimize/${key}`,
        },
      ])
    const teamResults = teamIds
      .map((id) => ({ id, name: database.teams.get(id)?.name ?? '' }))
      .filter(({ name }) => has(name))
      .slice(0, 4)
      .map(({ id, name }) => ({
        id: `team-${id}`,
        icon: <GroupsIcon />,
        text: name,
        to: `/teams/${id}`,
      }))
    return [
      ...charResults,
      ...teamResults,
      ...pages.filter(({ text }) => has(text)),
    ].slice(0, maxResults)
  }, [query, t, charKeys, teamIds, gender, database])

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const go = (result?: Result) => {
    if (!result) return
    onClose()
    navigate(result.to)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!results.length) return
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((a) => (a + step + results.length) % results.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      go(results[active])
    }
  }

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 2,
          py: 1.25,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <SearchIcon sx={{ color: 'text.secondary' }} />
        <InputBase
          autoFocus
          fullWidth
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          placeholder={t('shell:search.placeholder')}
          inputProps={{
            'aria-label': t('shell:search.placeholder'),
            role: 'combobox',
            'aria-expanded': true,
            'aria-controls': 'quick-search-results',
            'aria-activedescendant': results[active]
              ? `quick-${results[active].id}`
              : undefined,
          }}
          sx={{
            fontSize: '1.0625rem',
            '& :focus-visible': { outline: 'none' },
          }}
        />
      </Box>
      <List
        ref={listRef}
        id="quick-search-results"
        role="listbox"
        sx={{ overflowY: 'auto', maxHeight: '55vh', px: 1 }}
      >
        {results.map((result, i) => (
          <ListItemButton
            key={result.id}
            id={`quick-${result.id}`}
            role="option"
            aria-selected={i === active}
            data-active={i === active}
            selected={i === active}
            tabIndex={-1}
            onMouseMove={() => setActive(i)}
            onClick={() => go(result)}
            sx={{ borderRadius: 1, minHeight: 48 }}
          >
            <ListItemIcon sx={{ minWidth: 48 }}>{result.icon}</ListItemIcon>
            <ListItemText primary={result.text} />
          </ListItemButton>
        ))}
        {!results.length && (
          <Typography sx={{ p: 2, color: 'text.secondary' }}>
            {t('shell:search.none', { query })}
          </Typography>
        )}
      </List>
    </>
  )
}
