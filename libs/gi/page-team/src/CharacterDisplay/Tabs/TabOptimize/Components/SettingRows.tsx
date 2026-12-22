import { ChevronRightIcon } from '@genshin-optimizer/common/svgicons'
import { tokens } from '@genshin-optimizer/common/ui'
import { Box, ButtonBase, Switch, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useId } from 'react'

const rowSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 1.5,
  width: '100%',
  minHeight: 48,
  px: 1.5,
  py: 0.75,
  borderRadius: 1,
  textAlign: 'left',
} as const

/** Opens a detailed editor; shows the current choice at a glance */
export function OptionRow({
  title,
  value,
  onClick,
  disabled,
}: {
  title: ReactNode
  value?: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <ButtonBase
      onClick={onClick}
      disabled={disabled}
      sx={{
        ...rowSx,
        bgcolor: tokens.tint,
        '&:hover': { bgcolor: tokens.accentSoft },
        '&.Mui-disabled': { opacity: 0.5 },
      }}
    >
      <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
      <Typography
        variant="body2"
        component="div"
        sx={{ color: 'text.secondary', flexGrow: 1, textAlign: 'right' }}
      >
        {value}
      </Typography>
      <ChevronRightIcon fontSize="small" sx={{ color: 'text.secondary' }} />
    </ButtonBase>
  )
}

export function SwitchRow({
  title,
  value,
  checked,
  onChange,
  disabled,
}: {
  title: ReactNode
  value?: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const id = useId()
  return (
    <Box component="label" htmlFor={id} sx={{ ...rowSx, cursor: 'pointer' }}>
      <Typography sx={{ flexGrow: 1 }}>{title}</Typography>
      {value && (
        <Typography
          variant="body2"
          component="div"
          sx={{ color: 'text.secondary' }}
        >
          {value}
        </Typography>
      )}
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onChange={(_, checked) => onChange(checked)}
      />
    </Box>
  )
}
