import { useMediaQueryUp } from '@genshin-optimizer/common/react-util'
import { useInfScroll } from '@genshin-optimizer/common/ui'
import { Box, Skeleton } from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense } from 'react'

const pageSize = { xs: 8, sm: 12, md: 18, lg: 24, xl: 30 }

/** Responsive card grid that renders more as the player scrolls */
export function InfiniteGrid<K extends string>({
  ids,
  minWidth,
  itemHeight,
  renderItem,
}: {
  ids: readonly K[]
  minWidth: number
  /** rough card height, used for the loading placeholder */
  itemHeight: number
  renderItem: (id: K) => ReactNode
}) {
  const { numShow, setTriggerElement } = useInfScroll(
    pageSize[useMediaQueryUp()],
    ids.length
  )
  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${minWidth}px), 1fr))`,
          gap: 1.5,
        }}
      >
        {ids.slice(0, numShow).map((id) => (
          <Suspense
            key={id}
            fallback={<Skeleton variant="rounded" height={itemHeight} />}
          >
            {renderItem(id)}
          </Suspense>
        ))}
      </Box>
      {numShow < ids.length && (
        <Skeleton
          ref={(node) => {
            if (node) setTriggerElement(node)
          }}
          variant="rounded"
          width="100%"
          height={100}
        />
      )}
    </>
  )
}
