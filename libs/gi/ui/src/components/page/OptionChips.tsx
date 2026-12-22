import { SolidColoredToggleButton } from '@genshin-optimizer/common/ui'
import type { Palette } from '@mui/material'
import { Box } from '@mui/material'
import type { ReactNode } from 'react'

export type ChipOption<T extends string | number> = {
  value: T
  label: ReactNode
  /** spoken name when the label is only an icon */
  name?: string
  icon?: ReactNode
  count?: ReactNode
  color?: keyof Palette
}

/**
 * Wrapping multi-select chips. Nothing highlighted means "no restriction";
 * internally that is stored as every value being selected.
 */
export function OptionChips<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: ChipOption<T>[]
  value: readonly T[]
  onChange: (value: T[]) => void
  disabled?: boolean
}) {
  const all = options.map(({ value }) => value)
  const unrestricted = all.every((v) => value.includes(v)) || !value.length
  const toggle = (v: T) => {
    if (unrestricted) return onChange([v])
    const next = all.filter((x) => (x === v) !== value.includes(x))
    onChange(next.length ? next : all)
  }
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
      {options.map(({ value: v, label, name, icon, count, color }) => (
        <SolidColoredToggleButton
          key={v}
          value={v}
          size="small"
          selected={!unrestricted && value.includes(v)}
          selectedColor={color ?? 'primary'}
          disabled={disabled}
          aria-label={name}
          title={name}
          onClick={() => toggle(v)}
          sx={{
            gap: 0.5,
            minHeight: 34,
            px: 1,
            borderRadius: '999px !important',
            color: 'text.primary',
          }}
        >
          {icon}
          {label}
          {count !== undefined && (
            <Box
              component="span"
              sx={{ opacity: 0.65, fontSize: '0.875rem', fontWeight: 500 }}
            >
              {/* totals arrive as "shown/owned"; owned is the stable number */}
              {typeof count === 'string' ? count.split('/').pop() : count}
            </Box>
          )}
        </SolidColoredToggleButton>
      ))}
    </Box>
  )
}

/** Number of option groups that currently restrict the results */
export const isRestricted = <T,>(
  value: readonly T[] | undefined,
  all: number
) => !!value && value.length > 0 && value.length < all
