import type { SxProps, Theme } from '@mui/material'

/** Filter bar: on phones the groups wrap, so none is cut off at the edge. */
export const filterBarSx: SxProps<Theme> = {
  display: 'flex',
  flexWrap: { xs: 'wrap', md: 'nowrap' },
  gap: { xs: 1, md: 2 },
}

/** Tighter cells, so that short columns fit the width of a phone. */
export const compactTableSx: SxProps<Theme> = (theme) => ({
  [theme.breakpoints.down('md')]: {
    '& th, & td': { px: 0.75 },
    // The arrow of an unsorted column takes space without showing anything
    '& .MuiTableSortLabel-root:not(.Mui-active) svg': { display: 'none' },
  },
})

/**
 * On phones each row becomes a block: the first `inline` cells share a line
 * and the rest go below it.
 */
export const stackedTableSx =
  (inline: number, below: 'full' | 'auto'): SxProps<Theme> =>
  (theme) => ({
    [theme.breakpoints.down('md')]: {
      '&, & > tbody, & > thead': { display: 'block' },
      '& tr': {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        borderBottom: `1px solid ${theme.palette.divider}`,
        py: 1,
      },
      '& th, & td': { border: 0, width: 'auto', px: 1.5, py: 0.5 },
      '& td:first-of-type': {
        flex: '1 1 55%',
        minWidth: 0,
      },
      [`& td:nth-of-type(n+${inline + 1})`]: {
        flex: below === 'full' ? '1 0 100%' : '1 0 auto',
      },
    },
  })

/** The table heading, where the stacked cells name themselves instead. */
export const phoneHiddenSx: SxProps<Theme> = (theme) => ({
  [theme.breakpoints.down('md')]: { '&&': { display: 'none' } },
})

/** Names a stacked cell on phones, where the column heading is hidden. */
export const phoneLabelSx: SxProps<Theme> = {
  display: { xs: 'block', md: 'none' },
  color: 'text.secondary',
}
