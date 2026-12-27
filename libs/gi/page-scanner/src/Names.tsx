import { CheckIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed } from '@genshin-optimizer/common/ui'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import { CharIconSide } from '@genshin-optimizer/gi/ui'
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
  Typography,
} from '@mui/material'
import type { FormEvent } from 'react'
import { useContext, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CustomNames } from './scan/custom'
import { allRenamed, nameOf, noNames } from './scan/custom'

/** Kept on this device, for each of the player's inventories */
export function useCustomNames() {
  const { databases, database } = useContext(DatabaseContext)
  const key = `meta_scanner_names_${Math.max(0, databases.indexOf(database))}`
  const [saved, setSaved] = useState<CustomNames | undefined>(() => {
    try {
      const { Traveler, Wanderer, noWanderer } = JSON.parse(
        localStorage.getItem(key) ?? ''
      )
      return {
        Traveler: String(Traveler ?? ''),
        Wanderer: String(Wanderer ?? ''),
        noWanderer: !!noWanderer,
      }
    } catch {
      return undefined
    }
  })
  const save = (names: CustomNames) => {
    setSaved(names)
    try {
      localStorage.setItem(key, JSON.stringify(names))
    } catch {
      // Without storage the names last until the page is closed
    }
  }
  return [saved, save] as const
}

const portrait = { Traveler: 'TravelerAnemo', Wanderer: 'Wanderer' } as const

/** Asks for the names the player gave to characters, before the first scan */
export function NamesCard({
  names: saved,
  onChange,
}: {
  names: CustomNames | undefined
  onChange: (names: CustomNames) => void
}) {
  const { t } = useTranslation('page_scanner')
  const [open, setOpen] = useState(!saved)
  const names = saved ?? noNames
  const text = (who: (typeof allRenamed)[number]) =>
    nameOf(names, who) ||
    t(who === 'Wanderer' && names.noWanderer ? 'names.notOwned' : 'names.empty')

  return (
    <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h5" component="h2">
        {t('names.title')}
      </Typography>
      {open ? (
        <Box
          component="form"
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            // Also when nothing was filled in, so it is not asked every time
            onChange(names)
            setOpen(false)
          }}
        >
          <Typography sx={{ color: 'text.secondary', mb: 2 }}>
            {t('names.desc')}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr' },
              columnGap: 2.5,
              rowGap: 1.5,
              alignItems: 'start',
            }}
          >
            {allRenamed.map((who) => (
              <Box key={who}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    opacity: who === 'Wanderer' && names.noWanderer ? 0.5 : 1,
                  }}
                >
                  <CharIconSide characterKey={portrait[who]} />
                  <TextField
                    fullWidth
                    size="small"
                    label={t(`names.${who}`)}
                    value={
                      who === 'Wanderer' && names.noWanderer ? '' : names[who]
                    }
                    disabled={who === 'Wanderer' && names.noWanderer}
                    onChange={(e) =>
                      onChange({ ...names, [who]: e.target.value })
                    }
                    slotProps={{
                      htmlInput: {
                        maxLength: 30,
                        autoComplete: 'off',
                        spellCheck: false,
                      },
                    }}
                  />
                </Box>
                {who === 'Wanderer' && (
                  <FormControlLabel
                    sx={{ ml: 4.5 }}
                    control={
                      <Checkbox
                        checked={names.noWanderer}
                        onChange={(_, noWanderer) =>
                          onChange({ ...names, noWanderer })
                        }
                      />
                    }
                    label={t('names.notOwned')}
                  />
                )}
              </Box>
            ))}
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', my: 1.5 }}>
            {t('names.manekin')}
          </Typography>
          <Button type="submit" color="accent" startIcon={<CheckIcon />}>
            {t('names.save')}
          </Button>
        </Box>
      ) : (
        <>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              columnGap: 3,
              rowGap: 1,
              mt: 1,
            }}
          >
            {allRenamed.map((who) => (
              <Box
                key={who}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  minWidth: 0,
                }}
              >
                <CharIconSide characterKey={portrait[who]} />
                <Typography sx={{ overflowWrap: 'anywhere' }}>
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    {t(`wearer.${who}`)}:
                  </Box>{' '}
                  {text(who)}
                </Typography>
              </Box>
            ))}
            <Button size="small" onClick={() => setOpen(true)}>
              {t('names.edit')}
            </Button>
          </Box>
          <Typography
            variant="body2"
            sx={{ color: 'text.secondary', mt: 1.25 }}
          >
            {t('names.manekin')}
          </Typography>
        </>
      )}
    </CardThemed>
  )
}
