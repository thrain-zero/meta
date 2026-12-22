import { useDataManagerValues } from '@genshin-optimizer/common/database-ui'
import { CardThemed, ModalWrapper } from '@genshin-optimizer/common/ui'
import { filterFunction, sortFunction } from '@genshin-optimizer/common/util'
import type { SubstatKey } from '@genshin-optimizer/gi/consts'
import { useDatabase, useDisplayArtifact } from '@genshin-optimizer/gi/db-ui'
import type { FilterOption } from '@genshin-optimizer/gi/schema'
import { artifactSortKeys } from '@genshin-optimizer/gi/schema'
import { FlowerIcon } from '@genshin-optimizer/gi/svgicons'
import {
  ArtifactCard,
  ArtifactEditor,
  ArtifactFilterDisplay,
  countArtifactFilters,
  EmptyState,
  FilterLayout,
  InfiniteGrid,
  PageHeader,
  SortControl,
  useConfirm,
} from '@genshin-optimizer/gi/ui'
import {
  artifactFilterConfigs,
  artifactSortConfigs,
  artifactSortMap,
} from '@genshin-optimizer/gi/util'
import AddIcon from '@mui/icons-material/Add'
import CloseIcon from '@mui/icons-material/Close'
import {
  Box,
  Button,
  CardContent,
  CardHeader,
  IconButton,
  Skeleton,
  Typography,
} from '@mui/material'
import {
  Suspense,
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { ArtifactBulkMenu } from './ArtifactBulkMenu'
import DupModal from './DupModal'
import ArtifactInfoDisplay from './InfoDisplay'

export default function PageArtifact() {
  const { t } = useTranslation(['shell', 'ui', 'artifact'])
  const database = useDatabase()
  const display = useDisplayArtifact()
  const deferredDisplay = useDeferredValue(display)
  const { sortType, ascending, effFilter, filterOption } = display

  const [editing, setEditing] = useState<string | undefined>()
  const [showDuplicates, setShowDuplicates] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [confirm, confirmDialog] = useConfirm()

  const effFilterSet = useMemo(
    () => new Set<SubstatKey>(effFilter),
    [effFilter]
  )
  const arts = useDataManagerValues(database.arts)
  const artifactIds = useMemo(
    () =>
      arts
        .filter(
          filterFunction(
            deferredDisplay.filterOption,
            artifactFilterConfigs({ effFilterSet })
          )
        )
        .sort(
          sortFunction(
            artifactSortMap[deferredDisplay.sortType] ?? [],
            deferredDisplay.ascending,
            artifactSortConfigs(effFilterSet)
          )
        )
        .map(({ id }) => id),
    [arts, deferredDisplay, effFilterSet]
  )

  const setFilter = useCallback(
    (option: Partial<FilterOption>) =>
      database.displayArtifact.set(({ filterOption }) => ({
        filterOption: { ...filterOption, ...option },
      })),
    [database]
  )
  const reset = () => database.displayArtifact.set({ action: 'reset' })
  const label = t('shell:list.artifacts', { count: artifactIds.length })
  const addButton = (
    <Button startIcon={<AddIcon />} onClick={() => setEditing('new')}>
      {t('shell:artifacts.add')}
    </Button>
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {confirmDialog}
      <Suspense fallback={false}>
        <ArtifactEditor
          artifactIdToEdit={editing}
          cancelEdit={() => setEditing(undefined)}
          allowUpload
          allowEmpty
        />
      </Suspense>
      <Suspense fallback={false}>
        <DupModal
          show={showDuplicates}
          onHide={() => setShowDuplicates(false)}
          setArtifactIdToEdit={setEditing}
        />
      </Suspense>
      <ModalWrapper
        containerProps={{ maxWidth: 'xl' }}
        open={showGuide}
        onClose={() => setShowGuide(false)}
      >
        <CardThemed>
          <CardHeader
            title={t('shell:artifacts.guide')}
            action={
              <IconButton
                onClick={() => setShowGuide(false)}
                aria-label={t('shell:common.close')}
              >
                <CloseIcon />
              </IconButton>
            }
          />
          <CardContent>
            <Suspense fallback={<Skeleton variant="rounded" height={500} />}>
              <ArtifactInfoDisplay />
            </Suspense>
          </CardContent>
        </CardThemed>
      </ModalWrapper>

      <PageHeader
        title={t('ui:tabs.artifacts')}
        description={
          <>
            {t('shell:artifacts.desc')}{' '}
            <Button
              variant="text"
              size="small"
              onClick={() => setShowGuide(true)}
              sx={{ textDecoration: 'underline', py: 0 }}
            >
              {t('shell:artifacts.guide')}
            </Button>
          </>
        }
        actions={
          <>
            {!!arts.length && (
              <ArtifactBulkMenu
                artifactIds={artifactIds}
                confirm={confirm}
                onShowDuplicates={() => setShowDuplicates(true)}
              />
            )}
            {addButton}
          </>
        }
      />
      {arts.length ? (
        <FilterLayout
          activeCount={countArtifactFilters(filterOption)}
          onReset={reset}
          resultLabel={label}
          filters={
            <Suspense fallback={<Skeleton variant="rounded" height={600} />}>
              <ArtifactFilterDisplay
                filterOption={filterOption}
                filterOptionDispatch={setFilter}
                filteredIds={artifactIds}
              />
            </Suspense>
          }
          toolbar={
            <>
              <Typography
                variant="body2"
                aria-live="polite"
                sx={{ color: 'text.secondary', flexGrow: 1 }}
              >
                {label}
              </Typography>
              <SortControl
                sortKeys={artifactSortKeys}
                value={sortType}
                onChange={(sortType) =>
                  database.displayArtifact.set({ sortType })
                }
                ascending={ascending}
                onChangeAsc={(ascending) =>
                  database.displayArtifact.set({ ascending })
                }
              />
            </>
          }
        >
          {artifactIds.length ? (
            <InfiniteGrid
              ids={artifactIds}
              minWidth={260}
              itemHeight={380}
              renderItem={(id) => (
                <ArtifactCard
                  artifactId={id}
                  effFilter={effFilterSet}
                  onDelete={() =>
                    confirm({
                      title: t('shell:bulk.deleteTitle', {
                        items: t('shell:list.artifacts', { count: 1 }),
                      }),
                      body: t('shell:bulk.deleteBody'),
                      confirmLabel: t('shell:bulk.confirmDelete'),
                      danger: true,
                      onConfirm: () => database.arts.remove(id),
                    })
                  }
                  onEdit={() => setEditing(id)}
                  setLocation={(location) =>
                    database.arts.set(id, { location })
                  }
                  onLockToggle={() =>
                    database.arts.set(id, ({ lock }) => ({ lock: !lock }))
                  }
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
          icon={<FlowerIcon />}
          title={t('shell:artifacts.empty')}
          actions={
            <>
              <Button color="accent" component={RouterLink} to="/">
                {t('shell:home.importCta')}
              </Button>
              {addButton}
            </>
          }
        >
          {t('shell:artifacts.emptyBody')}
        </EmptyState>
      )}
    </Box>
  )
}
