import { Box } from '@mui/material'

const nodes = [
  [8, 23.5],
  [8, 8.5],
  [16, 18],
  [24, 8.5],
  [24, 23.5],
] as const

/** An "M" drawn as linked points, for the matrix in the site's name. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 32 32"
      aria-hidden
      sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}
    >
      <rect width="32" height="32" rx="9" fill="#dcb56b" />
      <polyline
        points={nodes.map((n) => n.join(',')).join(' ')}
        fill="none"
        stroke="#1d1608"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {nodes.map(([cx, cy]) => (
        <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="2.7" fill="#1d1608" />
      ))}
    </Box>
  )
}
