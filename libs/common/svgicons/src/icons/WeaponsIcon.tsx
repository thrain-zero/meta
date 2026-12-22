import { createSvgIcon } from '@mui/material'

/** Two crossed swords */
export const WeaponsIcon = createSvgIcon(
  <g transform="scale(0.09375)">
    <path
      d="M40 40H80L168 128 128 168 40 80ZM216 40H176L88 128 128 168 216 80Z"
      opacity="0.2"
    />
    <path
      d="M117 157 40 80V40H80L157 117M139 157 216 80V40H176L139 77M172 212 212 172M192 192 220 220M84 212 44 172M64 192 36 220M150 190 190 150M106 190 66 150"
      fill="none"
      stroke="currentColor"
      strokeWidth="16"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>,
  'Weapons'
)
