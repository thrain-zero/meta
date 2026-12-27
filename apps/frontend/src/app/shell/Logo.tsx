import { displayFont } from '@genshin-optimizer/common/ui'
import { Box } from '@mui/material'
import { useId } from 'react'
import { brand } from '../brand'

/**
 * Celestia's floating island under a thinking star: the star is an open eye
 * and its orbits are the paths of an atom or a neural network.
 * Keep in step with public/favicon.svg.
 */
export function Logo({ size = 28 }: { size?: number }) {
  // Several logos can be on the page, and hidden ones cannot share gradients
  const id = useId()
  return (
    <Box
      component="svg"
      viewBox="0 0 64 64"
      aria-hidden
      sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}
    >
      <defs>
        <radialGradient id={`${id}sky`} cx=".5" cy=".36" r=".72">
          <stop offset="0" stopColor="#5468c8" />
          <stop offset=".5" stopColor="#243072" />
          <stop offset="1" stopColor="#0d1235" />
        </radialGradient>
        <linearGradient id={`${id}gold`} x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor="#fff1c9" />
          <stop offset=".5" stopColor="#f2cb7c" />
          <stop offset="1" stopColor="#bd873c" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30.5" fill={`url(#${id}sky)`} />
      <circle
        cx="32"
        cy="32"
        r="29.2"
        fill="none"
        stroke={`url(#${id}gold)`}
        strokeWidth="2.6"
      />
      <g fill="none" stroke="#a9dcff" strokeWidth="1.7">
        <ellipse
          cx="32"
          cy="24.5"
          rx="19"
          ry="7"
          transform="rotate(-24 32 24.5)"
        />
        <ellipse
          cx="32"
          cy="24.5"
          rx="19"
          ry="7"
          transform="rotate(24 32 24.5)"
        />
      </g>
      <path
        d="M32 7.5 35.2 21.3 45 24.5 35.2 27.7 32 41.5 28.8 27.7 19 24.5 28.8 21.3Z"
        fill="#fffaf0"
      />
      <circle cx="32" cy="24.5" r="2.6" fill="#243072" />
      <path
        d="M13.5 41.5 20 39.5 25 41 32 39.5 39 41 44 39.5 50.5 41.5 45 46.5 40 47.5 36.5 53.5 32 59 28 52.5 23.5 48 18.5 46.5Z"
        fill={`url(#${id}gold)`}
      />
      <path
        d="M32 39.5V59L28 52.5 23.5 48 18.5 46.5 13.5 41.5 20 39.5 25 41Z"
        fill="#fff"
        opacity=".25"
      />
    </Box>
  )
}

export function Wordmark() {
  return (
    <>
      <Logo size={40} />
      <Box component="span" sx={{ minWidth: 0 }}>
        <Box
          component="span"
          sx={{
            display: 'block',
            fontFamily: displayFont,
            fontWeight: 600,
            fontSize: { xs: 22, lg: 25 },
            letterSpacing: '0.09em',
            lineHeight: 1,
          }}
        >
          {brand.name}
        </Box>
        <Box
          component="span"
          sx={{
            display: 'block',
            mt: 0.5,
            fontSize: 12,
            lineHeight: 1.2,
            color: 'text.secondary',
            // Two lines on computers, to leave room for the pages
            width: { md: 150 },
          }}
        >
          {brand.longName}
        </Box>
      </Box>
    </>
  )
}
