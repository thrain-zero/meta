import { InfoTooltipInline, StarsDisplay } from '@genshin-optimizer/common/ui'
import { bulkCatTotal, objKeyMap } from '@genshin-optimizer/common/util'
import {
  allArtifactRarityKeys,
  allArtifactSetKeys,
  allArtifactSlotKeys,
  allLocationCharacterKeys,
  allMainStatKeys,
  allSubstatKeys,
} from '@genshin-optimizer/gi/consts'
import { useDatabase, useDisplayArtifact } from '@genshin-optimizer/gi/db-ui'
import type { FilterOption } from '@genshin-optimizer/gi/schema'
import { SlotIcon } from '@genshin-optimizer/gi/svgicons'
import LockIcon from '@mui/icons-material/Lock'
import LockOpenIcon from '@mui/icons-material/LockOpen'
import { Box, Typography } from '@mui/material'
import { Suspense, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { ExcludeIcon, OptimizationIcon } from '../../consts'
import { LocationFilterMultiAutocomplete } from '../character/LocationFilterMultiAutocomplete'
import { FilterSection, isRestricted, OptionChips } from '../page'
import { SubstatMultiAutocomplete } from '../SubstatMultiAutocomplete'
import { ArtifactLevelSlider } from './ArtifactLevelSlider'
import { ArtifactMainStatMultiAutocomplete } from './ArtifactMainStatMultiAutocomplete'
import { ArtifactSetMultiAutocomplete } from './ArtifactSetMultiAutocomplete'
import { RVSlide } from './RVSlide'
import { SubstatToggle } from './SubstatToggle'

const lockedValues = ['locked', 'unlocked'] as const
const excludedValues = ['excluded', 'included'] as const

interface ArtifactFilterDisplayProps {
  filterOption: FilterOption
  filterOptionDispatch: (option: Partial<FilterOption>) => void
  disableSlotFilter?: boolean
  filteredIds: string[]
  enableExclusionFilter?: boolean
  excludedIds?: string[]
}
export function ArtifactFilterDisplay({
  filterOption,
  filterOptionDispatch,
  filteredIds,
  disableSlotFilter = false,
  enableExclusionFilter = false,
  excludedIds = [],
}: ArtifactFilterDisplayProps) {
  const { t } = useTranslation(['artifact', 'ui'])
  const { t: ts } = useTranslation('shell')

  const filteredIdMap = useMemo(
    () => objKeyMap(filteredIds, (_) => true),
    [filteredIds]
  )

  const {
    artSetKeys = [],
    mainStatKeys = [],
    rarity = [],
    slotKeys = [],
    levelLow = 0,
    levelHigh = 20,
    substats = [],
    locations,
    showEquipped,
    showInventory,
    locked = [...lockedValues],
    rvLow = 0,
    rvHigh = 900,
    useMaxRV = false,
    lines = [],
    excluded = [...excludedValues],
  } = filterOption

  const database = useDatabase()

  const {
    rarityTotal,
    slotTotal,
    lockedTotal,
    linesTotal,
    equippedTotal,
    setTotal,
    mainStatTotal,
    subStatTotal,
    locationTotal,
    excludedTotal,
  } = useMemo(() => {
    const catKeys = {
      rarityTotal: allArtifactRarityKeys,
      slotTotal: allArtifactSlotKeys,
      lockedTotal: ['locked', 'unlocked'],
      linesTotal: [0, 1, 2, 3, 4],
      equippedTotal: ['equipped', 'unequipped'],
      setTotal: allArtifactSetKeys,
      mainStatTotal: allMainStatKeys,
      subStatTotal: allSubstatKeys,
      locationTotal: [...allLocationCharacterKeys, ''],
      excludedTotal: ['excluded', 'included'],
    } as const
    return bulkCatTotal(catKeys, (ctMap) =>
      database.arts.entries.forEach(([id, art]) => {
        const { rarity, slotKey, location, setKey, mainStatKey, substats } = art
        const lock = art.lock ? 'locked' : 'unlocked'
        const lns = art.substats.filter((s) => s.value).length
        const equipped = location ? 'equipped' : 'unequipped'
        const excluded = excludedIds.includes(id) ? 'excluded' : 'included'
        // The slot filter is disabled during artifact swapping, in which case our artifact total displayed by
        // the filter should reflect only the slot being swapped.
        if (!disableSlotFilter || art.slotKey === filterOption.slotKeys[0]) {
          ctMap['rarityTotal'][rarity].total++
          ctMap['slotTotal'][slotKey].total++
          ctMap['lockedTotal'][lock].total++
          ctMap['linesTotal'][lns].total++
          ctMap['equippedTotal'][equipped].total++
          ctMap['setTotal'][setKey].total++
          ctMap['mainStatTotal'][mainStatKey].total++
          substats.forEach((sub) => {
            const subKey = sub.key
            if (!subKey) return
            ctMap['subStatTotal'][subKey].total++
            if (filteredIdMap[id]) ctMap['subStatTotal'][subKey].current++
          })
          ctMap['locationTotal'][location].total++
          ctMap['excludedTotal'][excluded].total++
        }

        if (filteredIdMap[id]) {
          ctMap['rarityTotal'][rarity].current++
          ctMap['slotTotal'][slotKey].current++
          ctMap['lockedTotal'][lock].current++
          ctMap['linesTotal'][lns].current++
          ctMap['equippedTotal'][equipped].current++
          ctMap['setTotal'][setKey].current++
          ctMap['mainStatTotal'][mainStatKey].current++
          // substats handled above
          // substats handled above
          ctMap['locationTotal'][location].current++
          ctMap['excludedTotal'][excluded].current++
        }
      })
    )
  }, [database, disableSlotFilter, excludedIds, filteredIdMap, filterOption])

  const { effFilter } = useDisplayArtifact()

  const showing = [
    ...(showInventory ? (['unequipped'] as const) : []),
    ...(showEquipped ? (['equipped'] as const) : []),
  ]

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))',
        columnGap: 4,
      }}
    >
      {!disableSlotFilter && (
        <FilterSection title={ts('filters.slot')}>
          <OptionChips
            value={slotKeys}
            onChange={(slotKeys) => filterOptionDispatch({ slotKeys })}
            options={allArtifactSlotKeys.map((slotKey) => ({
              value: slotKey,
              label: (
                <SlotIcon slotKey={slotKey} iconProps={{ fontSize: 'small' }} />
              ),
              name: t(`slotName.${slotKey}`),
              count: slotTotal[slotKey],
            }))}
          />
        </FilterSection>
      )}
      <FilterSection title={ts('filters.set')}>
        <ArtifactSetMultiAutocomplete
          totals={setTotal}
          artSetKeys={artSetKeys}
          setArtSetKeys={(artSetKeys) => filterOptionDispatch({ artSetKeys })}
        />
      </FilterSection>
      <FilterSection title={ts('filters.mainStat')}>
        <ArtifactMainStatMultiAutocomplete
          totals={mainStatTotal}
          mainStatKeys={mainStatKeys}
          setMainStatKeys={(mainStatKeys) =>
            filterOptionDispatch({ mainStatKeys })
          }
        />
      </FilterSection>
      <FilterSection title={ts('filters.substats')}>
        <SubstatMultiAutocomplete
          fullWidth
          totals={subStatTotal}
          substatKeys={substats}
          setSubstatKeys={(substats) => filterOptionDispatch({ substats })}
          allSubstatKeys={[...allSubstatKeys]}
        />
      </FilterSection>
      <FilterSection title={ts('filters.level')}>
        <ArtifactLevelSlider
          levelLow={levelLow}
          levelHigh={levelHigh}
          setLow={(levelLow) => filterOptionDispatch({ levelLow })}
          setHigh={(levelHigh) => filterOptionDispatch({ levelHigh })}
          setBoth={(levelLow, levelHigh) =>
            filterOptionDispatch({ levelLow, levelHigh })
          }
        />
      </FilterSection>
      <FilterSection title={ts('filters.rarity')}>
        <OptionChips
          value={rarity}
          onChange={(rarity) => filterOptionDispatch({ rarity })}
          options={allArtifactRarityKeys.map((star) => ({
            value: star,
            label: <StarsDisplay stars={star} inline colored />,
            name: `${star}`,
            count: rarityTotal[star],
          }))}
        />
      </FilterSection>
      <FilterSection title={ts('filters.where')}>
        <OptionChips
          value={locations.length ? [] : showing}
          onChange={(value) =>
            filterOptionDispatch({
              showInventory: value.includes('unequipped'),
              showEquipped: value.includes('equipped'),
              locations: [],
            })
          }
          options={[
            {
              value: 'unequipped' as 'unequipped' | 'equipped',
              label: ts('filters.unequipped'),
              count: equippedTotal['unequipped'],
            },
            {
              value: 'equipped',
              label: ts('filters.equipped'),
              count: equippedTotal['equipped'],
            },
          ]}
        />
        <Suspense fallback={null}>
          <LocationFilterMultiAutocomplete
            totals={locationTotal}
            locations={locations}
            setLocations={(locations) =>
              filterOptionDispatch({
                locations,
                // Naming someone narrows the list to them; clearing widens it.
                showEquipped: !locations.length,
                showInventory: !locations.length,
              })
            }
          />
        </Suspense>
      </FilterSection>
      <FilterSection title={ts('filters.lock')}>
        <OptionChips
          value={locked}
          onChange={(locked) => filterOptionDispatch({ locked })}
          options={lockedValues.map((value) => ({
            value,
            icon:
              value === 'locked' ? (
                <LockIcon fontSize="small" />
              ) : (
                <LockOpenIcon fontSize="small" />
              ),
            label: t(`ui:${value}`),
            count: lockedTotal[value],
          }))}
        />
      </FilterSection>
      {enableExclusionFilter && (
        <FilterSection title={ts('filters.exclusion')}>
          <OptionChips
            value={excluded}
            onChange={(excluded) => filterOptionDispatch({ excluded })}
            options={excludedValues.map((value) => ({
              value,
              icon:
                value === 'excluded' ? <ExcludeIcon /> : <OptimizationIcon />,
              label: t(`ui:${value}`),
              count: excludedTotal[value],
            }))}
          />
        </FilterSection>
      )}
      <FilterSection title={ts('filters.substatCount')}>
        <OptionChips
          value={lines}
          onChange={(lines) =>
            filterOptionDispatch({ lines: lines as Array<1 | 2 | 3 | 4> })
          }
          options={([1, 2, 3, 4] as number[]).map((line) => ({
            value: line,
            label: line,
            count: linesTotal[line as 1],
          }))}
        />
      </FilterSection>
      <FilterSection
        title={
          <>
            {ts('filters.rollValue')}{' '}
            <InfoTooltipInline title={ts('filters.rollValueHelp')} />
          </>
        }
      >
        <RVSlide
          rvLow={rvLow}
          rvHigh={rvHigh}
          useMaxRV={useMaxRV}
          switchFilter={(useMaxRV) => filterOptionDispatch({ useMaxRV })}
          setLow={(rvLow) => filterOptionDispatch({ rvLow })}
          setHigh={(rvHigh) => filterOptionDispatch({ rvHigh })}
          setBoth={(rvLow, rvHigh) => filterOptionDispatch({ rvLow, rvHigh })}
        />
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          {ts('filters.rollValueStats')}
        </Typography>
        <SubstatToggle
          selectedKeys={effFilter}
          onChange={(n) => database.displayArtifact.set({ effFilter: n })}
        />
      </FilterSection>
    </Box>
  )
}

/** How many filter groups currently hide something */
export function countArtifactFilters(option: FilterOption) {
  const {
    artSetKeys,
    mainStatKeys,
    substats,
    locations,
    showEquipped,
    showInventory,
    locked,
    lines,
    rarity,
    slotKeys,
    levelLow,
    levelHigh,
    rvLow,
    rvHigh,
  } = option
  return [
    artSetKeys.length,
    mainStatKeys.length,
    substats.length,
    locations.length || showEquipped !== showInventory,
    isRestricted(locked, 2),
    isRestricted(lines, 4),
    isRestricted(rarity, allArtifactRarityKeys.length),
    isRestricted(slotKeys, allArtifactSlotKeys.length),
    levelLow > 0 || levelHigh < 20,
    rvLow > 0 || rvHigh < 900,
  ].filter(Boolean).length
}
