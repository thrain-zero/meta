import {
  useDataManagerKeys,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import type { CharacterKey, ElementKey } from '@genshin-optimizer/gi/consts'
import {
  allElementKeys,
  charKeyToLocGenderedCharKey,
} from '@genshin-optimizer/gi/consts'
import { useDatabase, useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import { ElementIcon } from '@genshin-optimizer/gi/svgicons'
import {
  CharacterAvatar,
  EmptyState,
  OptionChips,
  PageHeader,
  SearchField,
} from '@genshin-optimizer/gi/ui'
import AddIcon from '@mui/icons-material/Add'
import CloseIcon from '@mui/icons-material/Close'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Typography,
} from '@mui/material'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { createSoloSetup, findSetups, optimizePath } from './setups'

/** Pick a character, then land directly in the optimizer. */
export default function PageOptimize() {
  const { t } = useTranslation(['shell', 'ui', 'charNames_gen'])
  const database = useDatabase()
  const navigate = useNavigate()
  const { characterKey } = useParams<{ characterKey?: string }>()
  const { gender } = useDBMeta()
  const charKeys = useDataManagerKeys(database.chars) as CharacterKey[]
  const charMetas = useDataManagerValues(database.charMeta)
  const [query, setQuery] = useState('')
  const [elements, setElements] = useState<ElementKey[]>([...allElementKeys])
  const picked = charKeys.find((key) => key === characterKey)

  const nameOf = useMemo(
    () => (key: CharacterKey) =>
      t(`charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`),
    [t, gender]
  )

  const start = (key: CharacterKey, replace = false) =>
    navigate(
      optimizePath(
        createSoloSetup(
          database,
          key,
          t('shell:optimize.setupName', { name: nameOf(key) })
        ),
        key
      ),
      { replace }
    )

  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase()
    const rank = (key: CharacterKey) => {
      const { level = 0, ascension = 0 } = database.chars.get(key) ?? {}
      const favorite = database.charMeta.get(key).favorite ? 1 : 0
      return (
        favorite * 1e6 +
        level * 100 +
        ascension * 10 +
        (getCharStat(key).rarity ?? 0)
      )
    }
    return (
      charMetas &&
      charKeys
        .filter((key) => elements.includes(getCharEle(key)))
        .filter(
          (key) =>
            !q ||
            nameOf(key).toLocaleLowerCase().includes(q) ||
            key.toLowerCase().includes(q)
        )
        .sort((a, b) => rank(b) - rank(a) || nameOf(a).localeCompare(nameOf(b)))
    )
  }, [charKeys, charMetas, database, elements, nameOf, query])

  const setups = useMemo(
    () => (picked ? findSetups(database, picked) : []),
    [database, picked]
  )

  // Arriving with a character that has no saved setup needs no questions.
  // biome-ignore lint/correctness/useExhaustiveDependencies: run once per pick
  useEffect(() => {
    if (picked && !setups.length) start(picked, true)
    else if (characterKey && !picked) navigate('/optimize', { replace: true })
  }, [characterKey])

  if (!charKeys.length)
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <PageHeader title={t('ui:tabs.optimize')} />
        <EmptyState
          icon={<PersonAddIcon />}
          title={t('shell:optimize.emptyTitle')}
          actions={
            <>
              <Button color="accent" component={RouterLink} to="/">
                {t('shell:home.importCta')}
              </Button>
              <Button component={RouterLink} to="/characters">
                {t('shell:home.manualCta')}
              </Button>
            </>
          }
        >
          {t('shell:optimize.emptyBody')}
        </EmptyState>
      </Box>
    )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <PageHeader
        title={t('shell:optimize.title')}
        description={t('shell:optimize.desc')}
      />
      <Box
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
      >
        <SearchField
          value={query}
          onChange={setQuery}
          label={t('shell:optimize.search')}
          sx={{ width: { xs: '100%', sm: 260 } }}
        />
        <OptionChips
          value={elements}
          onChange={setElements}
          options={allElementKeys.map((element) => ({
            value: element,
            label: (
              <ElementIcon
                ele={element}
                iconProps={{ fontSize: 'small', color: element }}
              />
            ),
            name: t(`shell:element.${element}`),
            color: element,
          }))}
        />
      </Box>
      {shown.length ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))',
            gap: 1.5,
          }}
        >
          {shown.map((key) => (
            <CharacterTile
              key={key}
              characterKey={key}
              name={nameOf(key)}
              onClick={() =>
                findSetups(database, key).length
                  ? navigate(`/optimize/${key}`)
                  : start(key)
              }
            />
          ))}
        </Box>
      ) : (
        <EmptyState
          title={t('shell:optimize.noMatch')}
          actions={
            <Button
              onClick={() => {
                setQuery('')
                setElements([...allElementKeys])
              }}
            >
              {t('shell:filters.reset')}
            </Button>
          }
        />
      )}

      <Dialog
        open={!!picked && !!setups.length}
        onClose={() => navigate('/optimize')}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: { sx: { m: { xs: 1.5, sm: 4 }, borderRadius: 2 } },
        }}
      >
        {picked && (
          <Box sx={{ p: 2 }}>
            <Box
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}
            >
              <CharacterAvatar characterKey={picked} size={56} />
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="h6" component="h2">
                  {nameOf(picked)}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('shell:optimize.choose')}
                </Typography>
              </Box>
              <IconButton
                onClick={() => navigate('/optimize')}
                aria-label={t('shell:common.close')}
              >
                <CloseIcon />
              </IconButton>
            </Box>
            <List sx={{ maxHeight: '50vh', overflowY: 'auto' }}>
              {setups.map(({ teamId, team, members }) => (
                <ListItemButton
                  key={teamId}
                  onClick={() => navigate(optimizePath(teamId, picked))}
                  sx={{ borderRadius: 1, gap: 1.5, px: 1 }}
                >
                  <ListItemText
                    primary={team.name}
                    secondary={t('shell:common.edited', {
                      date: new Date(team.lastEdit).toLocaleDateString(),
                    })}
                  />
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    {members.map((key) => (
                      <CharacterAvatar key={key} characterKey={key} size={30} />
                    ))}
                  </Box>
                </ListItemButton>
              ))}
            </List>
            <Button
              fullWidth
              startIcon={<AddIcon />}
              onClick={() => start(picked)}
            >
              {t('shell:optimize.newSolo')}
            </Button>
          </Box>
        )}
      </Dialog>
    </Box>
  )
}

function CharacterTile({
  characterKey,
  name,
  onClick,
}: {
  characterKey: CharacterKey
  name: string
  onClick: () => void
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const character = database.chars.get(characterKey)
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'stretch',
        p: 0.75,
        borderRadius: 1.5,
        bgcolor: 'contentNormal.main',
        textAlign: 'center',
        transition: 'background-color 120ms',
        '&:hover': { bgcolor: 'contentLight.main' },
      }}
    >
      <CharacterAvatar
        characterKey={characterKey}
        size="100%"
        sx={{ aspectRatio: '1', height: 'auto' }}
      />
      <Typography
        variant="body2"
        noWrap
        sx={{ fontWeight: 600, mt: 0.75, px: 0.25 }}
      >
        {name}
      </Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {t('common.level', { level: character?.level ?? 1 })}
      </Typography>
    </ButtonBase>
  )
}
