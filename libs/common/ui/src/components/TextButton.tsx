import type { ButtonProps } from '@mui/material'
import { Button, styled } from '@mui/material'
import { tokens } from '../theme'

const DisabledButton = styled(Button)(({ theme }) => ({
  '&.Mui-disabled': {
    backgroundColor: tokens.tint,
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
