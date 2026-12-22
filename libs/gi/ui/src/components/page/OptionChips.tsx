import { SolidColoredToggleButton, tokens } from '@genshin-optimizer/common/ui'
import type { Palette } from '@mui/material'
import { Box, ButtonBase } from '@mui/material'
import type { ReactNode } from 'react'
import { symbolTileSx } from '../item/Symbols'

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
  tiles,
  label: groupLabel,
  center,
}: {
  options: ChipOption<T>[]
  value: readonly T[]
  onChange: (value: T[]) => void
  disabled?: boolean
  /** show only the symbols, on the navy tiles the game's icons are made for */
  tiles?: boolean
  /** spoken name of the group, where no heading names it */
  label?: string
  center?: boolean
}) {
  const all = options.map(({ value }) => value)
  const unrestricted = all.every((v) => value.includes(v)) || !value.length
  const toggle = (v: T) => {
    if (unrestricted) return onChange([v])
    const next = all.filter((x) => (x === v) !== value.includes(x))
    onChange(next.length ? next : all)
  }
  return (
    <Box
      role={groupLabel ? 'group' : undefined}
      aria-label={groupLabel}
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: center ? 'center' : undefined,
        gap: tiles ? { xs: 0.625, sm: 1 } : 0.75,
      }}
    >
      {options.map(({ value: v, label, name, icon, count, color }) => {
        const selected = !unrestricted && value.includes(v)
        if (tiles)
          return (
            <ButtonBase
              key={v}
              aria-pressed={selected}
              aria-label={name}
              title={name}
              disabled={disabled}
              onClick={() => toggle(v)}
              sx={[
                {
                  minWidth: { xs: 38, sm: 44 },
                  height: 44,
                  fontSize: 30,
                  transition: 'background-color 0.15s, border-color 0.15s',
                },
                icon
                  ? symbolTileSx
                  : {
                      px: 1.75,
                      fontSize: '1rem',
                      fontWeight: 700,
                      borderRadius: 1.25,
                      bgcolor: tokens.surface,
                      border: `1px solid ${tokens.lineStrong}`,
                    },
                {
                  '&:hover': { borderColor: tokens.active },
                  '&:focus-visible': { outlineOffset: 2 },
                },
                selected && {
                  bgcolor: tokens.active,
                  borderColor: tokens.active,
                  color: icon ? '#fff' : tokens.text,
                },
              ]}
            >
              {icon ?? label}
            </ButtonBase>
          )
        return (
          <SolidColoredToggleButton
            key={v}
            value={v}
            size="small"
            selected={selected}
            selectedColor={color ?? 'primary'}
            disabled={disabled}
            aria-label={name}
            title={name}
            onClick={() => toggle(v)}
            sx={{
              gap: 0.5,
              minHeight: 34,
              px: 1,
              borderRadius: '8px !important',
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
        )
      })}
    </Box>
  )
}

/** Number of option groups that currently restrict the results */
export const isRestricted = <T,>(
  value: readonly T[] | undefined,
  all: number
) => !!value && value.length > 0 && value.length < all

/** "5★" style options for a rarity filter */
export const rarityOptions = <R extends number>(
  rarities: readonly R[],
  totals: Record<R, ReactNode>
): ChipOption<R>[] =>
  rarities.map((value) => ({
    value,
    name: `${value}★`,
    label: `${value}★`,
    count: totals[value],
  }))
