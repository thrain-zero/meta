import {
  useDataEntryBase,
  useDataManagerValues,
} from '@genshin-optimizer/common/database-ui'
import { ImgIcon, StarsDisplay } from '@genshin-optimizer/common/ui'
import {
  bulkCatTotal,
  filterFunction,
  sortFunction,
} from '@genshin-optimizer/common/util'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import type { WeaponKey } from '@genshin-optimizer/gi/consts'
import {
  allLocationCharacterKeys,
  allRarityKeys,
  allWeaponTypeKeys,
} from '@genshin-optimizer/gi/consts'
import type { WeaponSortKey } from '@genshin-optimizer/gi/db'
import { initialWeapon } from '@genshin-optimizer/gi/db'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { getWeaponStat } from '@genshin-optimizer/gi/stats'
import {
  EmptyState,
  FilterLayout,
  FilterSection,
  InfiniteGrid,
  isRestricted,
  LocationFilterMultiAutocomplete,
  OptionChips,
  PageHeader,
  SearchField,
  SortControl,
  useConfirm,
  WeaponCard,
  WeaponDeleteModal,
  WeaponEditor,
  WeaponSelectionModal,
  weaponFilterConfigs,
  weaponSortConfigs,
  weaponSortMap,
} from '@genshin-optimizer/gi/ui'
import AddIcon from '@mui/icons-material/Add'
import HardwareIcon from '@mui/icons-material/Hardware'
import LockIcon from '@mui/icons-material/Lock'
import LockOpenIcon from '@mui/icons-material/LockOpen'
import { Box, Button, Typography } from '@mui/material'
import {
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { WeaponBulkMenu } from './WeaponBulkMenu'

const sortKeys = Object.keys(weaponSortMap) as WeaponSortKey[]
const lockedValues = ['locked', 'unlocked'] as const

export default function PageWeapon() {
  const { t } = useTranslation([
    'shell',
    'ui',
    'page_weapon',
    'weaponNames_gen',
  ])
  const database = useDatabase()
  const display = useDataEntryBase(database.displayWeapon)
  const {
    editWeaponId,
    sortType,
    ascending,
    weaponType,
    rarity,
    locked,
    showEquipped,
    showInventory,
    locations,
  } = display
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState('')
  const [confirm, confirmDialog] = useConfirm()
  const [searchTerm, setSearchTerm] = useState('')
  const name = useDeferredValue(searchTerm)

  const weapons = useDataManagerValues(database.weapons)
  const weaponIds = useMemo(
    () =>
      weapons
        .filter(
          filterFunction(
            {
              weaponType,
              rarity,
              name,
              locked,
              showInventory,
              showEquipped,
              locations,
            },
            weaponFilterConfigs()
          )
        )
        .sort(
          sortFunction(
            weaponSortMap[sortType] ?? [],
            ascending,
            weaponSortConfigs()
          )
        )
        .map(({ id }) => id),
    [
      weapons,
      weaponType,
      rarity,
      name,
      locked,
      showInventory,
      showEquipped,
      locations,
      sortType,
      ascending,
    ]
  )

  const totals = useMemo(() => {
    const catKeys = {
      type: allWeaponTypeKeys,
      rarity: allRarityKeys,
      lock: lockedValues,
      equipped: ['equipped', 'unequipped'],
      location: [...allLocationCharacterKeys, ''],
    } as const
    const shown = new Set(weaponIds)
    return bulkCatTotal(catKeys, (ct) =>
      weapons.forEach(({ id, key, lock, location }) => {
        const stat = getWeaponStat(key)
        const hits = [
          ct.type[stat.weaponType],
          ct.rarity[stat.rarity],
          ct.lock[lock ? 'locked' : 'unlocked'],
          ct.equipped[location ? 'equipped' : 'unequipped'],
          ct.location[location],
        ]
        for (const hit of hits) {
          hit.total++
          if (shown.has(id)) hit.current++
        }
      })
    )
  }, [weapons, weaponIds])

  // The edited weapon may have been deleted elsewhere
  useEffect(() => {
    if (editWeaponId && !database.weapons.get(editWeaponId))
      database.displayWeapon.set({ editWeaponId: '' })
  }, [editWeaponId, database])

  const editWeapon = useCallback(
    (id = '') => database.displayWeapon.set({ editWeaponId: id }),
    [database]
  )
  const addWeapon = useCallback(
    (key: WeaponKey) => editWeapon(database.weapons.new(initialWeapon(key))),
    [database, editWeapon]
  )
  const removeWeapon = useCallback(
    (id: string) => {
      database.weapons.remove(id)
      if (database.displayWeapon.get().editWeaponId === id) editWeapon('')
    },
    [database, editWeapon]
  )
  const askDelete = useCallback(
    (id: string) => {
      const weapon = database.weapons.get(id)
      if (!weapon) return
      // Weapons used by saved builds get a dialog that lists those builds
      if (database.builds.entriesWithWeapon(id).length) return setDeleting(id)
      confirm({
        title: t('shell:bulk.deleteTitle', {
          items: t(`weaponNames_gen:${weapon.key}`),
        }),
        body: t('shell:bulk.deleteBody'),
        confirmLabel: t('shell:bulk.confirmDelete'),
        danger: true,
        onConfirm: () => removeWeapon(id),
      })
    },
    [database, confirm, t, removeWeapon]
  )

  const activeCount = [
    isRestricted(weaponType, allWeaponTypeKeys.length),
    isRestricted(rarity, allRarityKeys.length),
    isRestricted(locked, lockedValues.length),
    locations.length || showEquipped !== showInventory,
  ].filter(Boolean).length
  const reset = () => {
    database.displayWeapon.set({ action: 'reset' })
    setSearchTerm('')
  }
  const label = t('shell:list.weapons', { count: weaponIds.length })
  const addButton = (
    <Button startIcon={<AddIcon />} onClick={() => setAdding(true)}>
      {t('shell:weapons.add')}
    </Button>
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {confirmDialog}
      <Suspense fallback={false}>
        <WeaponSelectionModal
          show={adding}
          onHide={() => setAdding(false)}
          onSelect={addWeapon}
        />
      </Suspense>
      <Suspense fallback={false}>
        <WeaponEditor
          weaponId={editWeaponId}
          footer
          onClose={() => editWeapon('')}
        />
      </Suspense>
      <Suspense fallback={false}>
        <WeaponDeleteModal
          weaponId={deleting}
          show={!!deleting}
          onHide={() => setDeleting('')}
          onDelete={() => {
            removeWeapon(deleting)
            setDeleting('')
          }}
        />
      </Suspense>
      <PageHeader
        title={t('ui:tabs.weapons')}
        description={t('shell:weapons.desc')}
        actions={
          <>
            {!!weapons.length && (
              <WeaponBulkMenu weaponIds={weaponIds} confirm={confirm} />
            )}
            {addButton}
          </>
        }
      />
      {weapons.length ? (
        <FilterLayout
          activeCount={activeCount}
          onReset={reset}
          resultLabel={label}
          filters={
            <>
              <FilterSection title={t('shell:filters.weaponType')}>
                <OptionChips
                  value={weaponType}
                  onChange={(weaponType) =>
                    database.displayWeapon.set({ weaponType })
                  }
                  options={allWeaponTypeKeys.map((value) => ({
                    value,
                    icon: (
                      <ImgIcon src={imgAssets.weaponTypes[value]} size={1.6} />
                    ),
                    label: t(`page_weapon:weaponType.${value}`),
                    count: totals.type[value],
                  }))}
                />
              </FilterSection>
              <FilterSection title={t('shell:filters.rarity')}>
                <OptionChips
                  value={rarity}
                  onChange={(rarity) => database.displayWeapon.set({ rarity })}
                  options={allRarityKeys.map((value) => ({
                    value,
                    name: `${value}`,
                    label: <StarsDisplay stars={value} inline colored />,
                    count: totals.rarity[value],
                  }))}
                />
              </FilterSection>
              <FilterSection title={t('shell:filters.where')}>
                <OptionChips
                  value={
                    locations.length
                      ? []
                      : [
                          ...(showInventory ? ['unequipped' as const] : []),
                          ...(showEquipped ? ['equipped' as const] : []),
                        ]
                  }
                  onChange={(value) =>
                    database.displayWeapon.set({
                      showInventory: value.includes('unequipped'),
                      showEquipped: value.includes('equipped'),
                      locations: [],
                    })
                  }
                  options={(['unequipped', 'equipped'] as const).map(
                    (value) => ({
                      value,
                      label: t(`shell:filters.${value}`),
                      count: totals.equipped[value],
                    })
                  )}
                />
                <Suspense fallback={null}>
                  <LocationFilterMultiAutocomplete
                    totals={totals.location}
                    locations={locations}
                    setLocations={(locations) =>
                      database.displayWeapon.set({
                        locations,
                        showEquipped: !locations.length,
                        showInventory: !locations.length,
                      })
                    }
                  />
                </Suspense>
              </FilterSection>
              <FilterSection title={t('shell:filters.lock')}>
                <OptionChips
                  value={locked}
                  onChange={(locked) => database.displayWeapon.set({ locked })}
                  options={lockedValues.map((value) => ({
                    value,
                    icon:
                      value === 'locked' ? (
                        <LockIcon fontSize="small" />
                      ) : (
                        <LockOpenIcon fontSize="small" />
                      ),
                    label: t(`ui:${value}`),
                    count: totals.lock[value],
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
                label={t('shell:weapons.search')}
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
                value={sortType}
                onChange={(sortType) =>
                  database.displayWeapon.set({ sortType })
                }
                ascending={ascending}
                onChangeAsc={(ascending) =>
                  database.displayWeapon.set({ ascending })
                }
              />
            </>
          }
        >
          {weaponIds.length ? (
            <InfiniteGrid
              ids={weaponIds}
              minWidth={260}
              itemHeight={250}
              renderItem={(id) => (
                <WeaponCard
                  weaponId={id}
                  onDelete={askDelete}
                  onEdit={editWeapon}
                  canEquip
                />
              )}
            />
          ) : (
            <EmptyState
              title={t('shell:list.none')}
              actions={
                <Button onClick={reset}>{t('shell:filters.reset')}</Button>
              }
            >
              {t('shell:list.noneBody')}
            </EmptyState>
          )}
        </FilterLayout>
      ) : (
        <EmptyState
          icon={<HardwareIcon />}
          title={t('shell:weapons.empty')}
          actions={
            <>
              <Button color="accent" component={RouterLink} to="/">
                {t('shell:home.importCta')}
              </Button>
              {addButton}
            </>
          }
        >
          {t('shell:weapons.emptyBody')}
        </EmptyState>
      )}
    </Box>
  )
}
