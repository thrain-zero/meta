import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import { Box, IconButton, MenuItem, TextField, Tooltip } from '@mui/material'
import { useTranslation } from 'react-i18next'

export function SortControl<K extends string>({
  sortKeys,
  value,
  onChange,
  ascending,
  onChangeAsc,
}: {
  sortKeys: readonly K[]
  value: K
  onChange: (value: K) => void
  ascending: boolean
  onChangeAsc: (ascending: boolean) => void
}) {
  const { t } = useTranslation(['shell', 'ui'])
  const direction = ascending
    ? t('shell:list.ascending')
    : t('shell:list.descending')
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      <TextField
        select
        size="small"
        label={t('shell:list.sort')}
        value={value}
        onChange={(e) => onChange(e.target.value as K)}
        sx={{ minWidth: 150 }}
      >
        {sortKeys.map((key) => (
          <MenuItem key={key} value={key}>
            {t(`ui:sortMap.${key as 'name'}`)}
          </MenuItem>
        ))}
      </TextField>
      <Tooltip title={direction}>
        <IconButton
          aria-label={direction}
          onClick={() => onChangeAsc(!ascending)}
        >
          {ascending ? <ArrowUpwardIcon /> : <ArrowDownwardIcon />}
        </IconButton>
      </Tooltip>
    </Box>
  )
}
