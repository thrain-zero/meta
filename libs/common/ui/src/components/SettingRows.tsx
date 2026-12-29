import { ChevronRightIcon } from '@genshin-optimizer/common/svgicons'
import { Box, Button, ButtonBase, Switch, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { useId } from 'react'
import { tokens } from '../theme'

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

/** The same as `OptionRow` as a button, for a few choices next to each other */
export function OptionButton({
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
    <Button
      variant="outlined"
      onClick={onClick}
      disabled={disabled}
      sx={{
        flexDirection: 'column',
        justifyContent: 'flex-start',
        gap: 0.25,
        minWidth: 0,
        px: 1,
        py: 1,
        lineHeight: 1.25,
        textAlign: 'center',
        bgcolor: tokens.surface,
      }}
    >
      {title}
      <Typography
        variant="body2"
        component="span"
        sx={{ color: 'text.secondary', lineHeight: 1.3 }}
      >
        {value}
      </Typography>
    </Button>
  )
}

export function SwitchRow({
  title,
  value,
  checked,
  onChange,
  disabled,
  careful = false,
}: {
  title: ReactNode
  value?: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  /** Only the switch itself reacts, not a click beside it */
  careful?: boolean
}) {
  const id = useId()
  const titleId = useId()
  return (
    <Box
      {...(!careful && { component: 'label', htmlFor: id })}
      sx={{ ...rowSx, cursor: careful ? undefined : 'pointer' }}
    >
      <Typography id={titleId} sx={{ flexGrow: 1 }}>
        {title}
      </Typography>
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
        {...(careful && {
          slotProps: { input: { 'aria-labelledby': titleId } },
        })}
      />
    </Box>
  )
}
