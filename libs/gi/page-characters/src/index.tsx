import {
  useDataEntryBase,
  useDataManagerKeys,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import { ImgIcon, StarsDisplay } from '@genshin-optimizer/common/ui'
import {
  catTotal,
  filterFunction,
  sortFunction,
} from '@genshin-optimizer/common/util'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  allCharacterRarityKeys,
  allElementKeys,
  allWeaponTypeKeys,
  isCharacterKey,
} from '@genshin-optimizer/gi/consts'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import {
  getCharEle,
  getCharStat,
  getWeaponStat,
} from '@genshin-optimizer/gi/stats'
import { ElementIcon } from '@genshin-optimizer/gi/svgicons'
import type { CharacterSortKey } from '@genshin-optimizer/gi/ui'
import {
  CharacterCard,
  CharacterEditor,
  CharacterSingleSelectionModal,
  characterFilterConfigs,
  characterSortConfigs,
  characterSortMap,
  EmptyState,
  FilterLayout,
  FilterSection,
  InfiniteGrid,
  isRestricted,
  OptionChips,
  PageHeader,
  SearchField,
  SortControl,
  useCharSelectionCallback,
} from '@genshin-optimizer/gi/ui'
import AddIcon from '@mui/icons-material/Add'
import PersonIcon from '@mui/icons-material/Person'
import { Box, Button, Typography } from '@mui/material'
import { Suspense, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useMatch, useNavigate } from 'react-router-dom'

const sortKeys = (Object.keys(characterSortMap) as CharacterSortKey[]).filter(
  (key) => key !== 'new'
)

export default function PageCharacter() {
  const { t } = useTranslation([
    'shell',
    'ui',
    'page_weapon',
    // Loaded up front so that searching and sorting by name works
    'charNames_gen',
  ])
  const database = useDatabase()
  const navigate = useNavigate()
  const editCharacter = useCharSelectionCallback()
  const [adding, setAdding] = useState(false)

  const rawKey =
    useMatch({ path: '/characters/:characterKey', end: false })?.params
      .characterKey ?? ''
  const characterKey = isCharacterKey(rawKey) ? rawKey : undefined
  useEffect(() => {
    if (rawKey && !characterKey) navigate('/characters', { replace: true })
    // A link to someone not in the inventory adds them
    if (characterKey && !database.chars.get(characterKey))
      database.chars.getWithInitWeapon(characterKey)
  }, [rawKey, characterKey, navigate, database])

  const display = useDataEntryBase(database.displayCharacter)
  const { element, weaponType, rarity, sortType, ascending } = display
  const [searchTerm, setSearchTerm] = useState('')
  const name = useDeferredValue(searchTerm)
  const metaDirty = useDataManagerValues(database.charMeta)
  const chars = useDataManagerValues(database.chars)
  const charKeys = useDataManagerKeys(database.chars)

  const shownKeys = useMemo(
    () =>
      metaDirty &&
      chars &&
      charKeys
        .filter(
          filterFunction(
            { element, weaponType, rarity, name },
            characterFilterConfigs(database, false)
          )
        )
        .sort(
          sortFunction(
            characterSortMap[sortType] ?? [],
            ascending,
            characterSortConfigs(database, false),
            ['new', 'favorite']
          )
        ),
    [
      metaDirty,
      chars,
      charKeys,
      element,
      weaponType,
      rarity,
      name,
      sortType,
      ascending,
      database,
    ]
  )

  const totals = useMemo(() => {
    const owned = chars.map(({ key, equippedWeapon }) => ({
      element: getCharEle(key),
      rarity: getCharStat(key).rarity as 4 | 5,
      weaponKey: database.weapons.get(equippedWeapon)?.key,
    }))
    return {
      element: catTotal(allElementKeys, (ct) =>
        owned.forEach(({ element }) => {
          ct[element].total++
        })
      ),
      rarity: catTotal(allCharacterRarityKeys, (ct) =>
        owned.forEach(({ rarity }) => {
          ct[rarity].total++
        })
      ),
      weapon: catTotal(allWeaponTypeKeys, (ct) =>
        owned.forEach(({ weaponKey }) => {
          if (weaponKey) ct[getWeaponStat(weaponKey).weaponType].total++
        })
      ),
    }
  }, [chars, database])

  const activeCount = [
    isRestricted(element, allElementKeys.length),
    isRestricted(weaponType, allWeaponTypeKeys.length),
    isRestricted(rarity, allCharacterRarityKeys.length),
  ].filter(Boolean).length
  const reset = () =>
    database.displayCharacter.set({
      element: [...allElementKeys],
      weaponType: [...allWeaponTypeKeys],
      rarity: [...allCharacterRarityKeys],
    })
  const label = t('shell:list.characters', { count: shownKeys.length })
  const addButton = (
    <Button startIcon={<AddIcon />} onClick={() => setAdding(true)}>
      {t('shell:characters.add')}
    </Button>
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {characterKey && database.chars.get(characterKey) && (
        <CharacterEditor
          characterKey={characterKey}
          onClose={() => navigate('/characters')}
        />
      )}
      <Suspense fallback={false}>
        <CharacterSingleSelectionModal
          newFirst
          show={adding}
          onHide={() => setAdding(false)}
          onSelect={editCharacter}
        />
      </Suspense>
      <PageHeader
        title={t('ui:tabs.characters')}
        description={t('shell:characters.desc')}
        actions={addButton}
      />
      {charKeys.length ? (
        <FilterLayout
          activeCount={activeCount}
          onReset={reset}
          resultLabel={label}
          filters={
            <>
              <FilterSection title={t('shell:filters.element')}>
                <OptionChips
                  value={element}
                  onChange={(element) =>
                    database.displayCharacter.set({ element })
                  }
                  options={allElementKeys.map((value) => ({
                    value,
                    color: value,
                    icon: (
                      <ElementIcon
                        ele={value}
                        iconProps={{ fontSize: 'small', color: value }}
                      />
                    ),
                    label: t(`shell:element.${value}`),
                    count: totals.element[value],
                  }))}
                />
              </FilterSection>
              <FilterSection title={t('shell:filters.weaponType')}>
                <OptionChips
                  value={weaponType}
                  onChange={(weaponType) =>
                    database.displayCharacter.set({ weaponType })
                  }
                  options={allWeaponTypeKeys.map((value) => ({
                    value,
                    icon: (
                      <ImgIcon src={imgAssets.weaponTypes[value]} size={1.6} />
                    ),
                    label: t(`page_weapon:weaponType.${value}`),
                    count: totals.weapon[value],
                  }))}
                />
              </FilterSection>
              <FilterSection title={t('shell:filters.rarity')}>
                <OptionChips
                  value={rarity}
                  onChange={(rarity) =>
                    database.displayCharacter.set({ rarity })
                  }
                  options={allCharacterRarityKeys.map((value) => ({
                    value,
                    name: `${value}`,
                    label: <StarsDisplay stars={value} inline colored />,
                    count: totals.rarity[value],
                  }))}
                />
              </FilterSection>
            </>
          }
          toolbar={
            <>
              <SearchField
                value={searchTerm}
                onChange={setSearchTerm}
                label={t('shell:optimize.search')}
                sx={{ flexGrow: 1, maxWidth: { sm: 320 } }}
              />
              <Typography
                variant="body2"
                aria-live="polite"
                sx={{ color: 'text.secondary', flexGrow: 1 }}
              >
                {label}
              </Typography>
              <SortControl
                sortKeys={sortKeys}
                value={sortType as CharacterSortKey}
                onChange={(sortType) =>
                  sortType !== 'new' &&
                  database.displayCharacter.set({ sortType })
                }
                ascending={ascending}
                onChangeAsc={(ascending) =>
                  database.displayCharacter.set({ ascending })
                }
              />
            </>
          }
        >
          {shownKeys.length ? (
            <InfiniteGrid
              ids={shownKeys as CharacterKey[]}
              minWidth={270}
              itemHeight={200}
              renderItem={(charKey) => (
                <CharacterCard
                  characterKey={charKey}
                  onClick={() => navigate(`/characters/${charKey}`)}
                  hideStats
                />
              )}
            />
          ) : (
            <EmptyState
              title={t('shell:list.none')}
              actions={
                <Button
                  onClick={() => {
                    reset()
                    setSearchTerm('')
                  }}
                >
                  {t('shell:filters.reset')}
                </Button>
              }
            >
              {t('shell:list.noneBody')}
            </EmptyState>
          )}
        </FilterLayout>
      ) : (
        <EmptyState
          icon={<PersonIcon />}
          title={t('shell:characters.empty')}
          actions={
            <>
              <Button color="accent" component={RouterLink} to="/">
                {t('shell:home.importCta')}
              </Button>
              {addButton}
            </>
          }
        >
          {t('shell:characters.emptyBody')}
        </EmptyState>
      )}
    </Box>
  )
}
