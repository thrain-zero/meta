import { tokens } from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { useDBMeta } from '@genshin-optimizer/gi/db-ui'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import { alpha, Box } from '@mui/material'
import type { ReactNode } from 'react'
import { iconAsset } from '../../util'
import { ElementSymbol, WeaponTypeSymbol } from './Symbols'

/** A portrait lit by the character’s element. */
export function CharacterTile({
  characterKey,
  label,
  detail,
}: {
  characterKey: CharacterKey
  label: ReactNode
  /** short line below the portrait */
  detail?: ReactNode
}) {
  const { gender } = useDBMeta()
  const element = getCharEle(characterKey)
  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        borderRadius: 1.5,
        bgcolor: 'background.paper',
        border: `1px solid ${tokens.lineStrong}`,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'border-color 0.15s',
        'a:hover &, button:hover &': { borderColor: tokens.active },
      }}
    >
      <Box
        sx={(theme) => ({
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          background: `radial-gradient(ellipse at 50% 95%, ${alpha(theme.palette[element].main, 0.42)}, transparent 84%), ${tokens.surfaceSunken}`,
          borderBottom: `1px solid ${tokens.line}`,
          '& > div': {
            position: 'absolute',
            top: 5,
            display: 'flex',
            width: 'min(24%, 30px)',
            aspectRatio: '1',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            background: 'rgba(15,23,42,0.76)',
          },
        })}
      >
        <Box
          component="img"
          src={iconAsset(characterKey, gender)}
          alt=""
          loading="lazy"
          sx={{ width: '92%', maxWidth: 154, aspectRatio: '1' }}
        />
        <Box sx={{ left: 5 }}>
          <ElementSymbol element={element} size="82%" />
        </Box>
        <Box sx={{ right: 5 }}>
          <WeaponTypeSymbol
            type={getCharStat(characterKey).weaponType}
            onTile
            size="78%"
          />
        </Box>
      </Box>
      <Box
        sx={{
          px: 0.5,
          py: 1,
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 0.25,
          fontSize: { xs: '0.875rem', sm: '1rem' },
          fontWeight: 600,
          lineHeight: 1.25,
          textAlign: 'center',
          textWrap: 'balance',
          overflowWrap: 'anywhere',
          color: 'text.primary',
        }}
      >
        {label}
        {detail && (
          <Box
            sx={{
              fontSize: '0.875rem',
              fontWeight: 500,
              color: 'text.secondary',
            }}
          >
            {detail}
          </Box>
        )}
      </Box>
    </Box>
  )
}
