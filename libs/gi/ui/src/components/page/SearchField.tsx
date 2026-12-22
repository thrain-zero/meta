import { ClearIcon, SearchIcon } from '@genshin-optimizer/common/svgicons'
import type { SxProps, Theme } from '@mui/material'
import { IconButton, InputAdornment, TextField } from '@mui/material'
import { useTranslation } from 'react-i18next'

export function SearchField({
  value,
  onChange,
  label,
  sx,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  sx?: SxProps<Theme>
}) {
  const { t } = useTranslation('shell')
  return (
    <TextField
      size="small"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={label}
      sx={[{ flexBasis: 180, minWidth: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}
      slotProps={{
        htmlInput: { 'aria-label': label },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: value ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                aria-label={t('filters.clearSearch')}
                onClick={() => onChange('')}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        },
      }}
    />
  )
}
