import type { ButtonProps } from '@mui/material'
import { Button, styled } from '@mui/material'

const DisabledButton = styled(Button)(({ theme }) => ({
  '&.Mui-disabled': {
    backgroundColor: 'rgba(236, 231, 220, 0.07)',
    color: theme.palette.text.primary,
  },
}))

export function TextButton({ children, disabled, ...props }: ButtonProps) {
  return (
    <DisabledButton {...props} disabled>
      {children}
    </DisabledButton>
  )
}
