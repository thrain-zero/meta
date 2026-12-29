import { useBoolState } from '@genshin-optimizer/common/react-util'
import {
  FavoriteBorderIcon,
  FavoriteIcon,
  PersonAddIcon,
} from '@genshin-optimizer/common/svgicons'
import {
  BootstrapTooltip,
  CardThemed,
  ConditionalWrapper,
  shade,
  tokens,
} from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import {
  useCharacter,
  useCharMeta,
  useDBMeta,
} from '@genshin-optimizer/gi/db-ui'
import { getCharStat } from '@genshin-optimizer/gi/stats'
import { Box, CardActionArea } from '@mui/material'
import type { MouseEvent, ReactNode } from 'react'
import { useCallback, useContext } from 'react'
import { SillyContext } from '../../context'
import { iconAsset } from '../../util/iconAsset'
import { TileLabel, TileLevel } from '../item/TileLabel'

export function CharacterCardPico({
  characterKey,
  onClick,
  onMouseDown,
  onMouseEnter,
  hoverChild,
  hideFav,
}: {
  characterKey: CharacterKey
  onClick?: (characterKey: CharacterKey) => void
  onMouseDown?: (e: MouseEvent) => void
  onMouseEnter?: (e: MouseEvent) => void
  hoverChild?: React.ReactNode
  hideFav?: boolean
}) {
  const character = useCharacter(characterKey)
  const { favorite } = useCharMeta(characterKey)
  const { gender } = useDBMeta()
  const { silly } = useContext(SillyContext)
  const onClickHandler = useCallback(
    () => onClick?.(characterKey),
    [characterKey, onClick]
  )
  const actionWrapperFunc = useCallback(
    (children: ReactNode) => (
      <CardActionArea
        onClick={onClickHandler}
        onMouseDown={onMouseDown}
        onMouseEnter={onMouseEnter}
      >
        {children}
      </CardActionArea>
    ),
    [onClickHandler, onMouseDown, onMouseEnter]
  )
  const [open, onTooltipOpen, onTooltipClose] = useBoolState()

  return (
    <BootstrapTooltip
      enterNextDelay={500}
      enterTouchDelay={500}
      placement="top"
      open={!!hoverChild && open}
      onClose={onTooltipClose}
      onOpen={onTooltipOpen}
      title={hoverChild}
    >
      <CardThemed
        sx={{
          maxWidth: 128,
          borderRadius: 1,
          bgcolor: 'background.paper',
          boxShadow: 'none',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <ConditionalWrapper
          condition={!!onClick || !!onMouseDown || !!onMouseEnter}
          wrapper={actionWrapperFunc}
        >
          <Box
            className={`grad-${getCharStat(characterKey).rarity}star`}
            sx={{ position: 'relative', display: 'flex' }}
          >
            <Box
              component="img"
              src={iconAsset(characterKey, gender, silly)}
              draggable={false}
              sx={{
                width: '100%',
                aspectRatio: '1',
              }}
            />
            {!!character?.constellation && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 2,
                  left: 2,
                  px: 0.5,
                  borderRadius: 1,
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  lineHeight: 1.5,
                  color: '#fff',
                  bgcolor: shade(0.6),
                }}
              >
                C{character.constellation}
              </Box>
            )}
          </Box>
          <TileLabel>
            {character ? (
              <TileLevel
                level={character.level}
                ascension={character.ascension}
              />
            ) : (
              '\u00a0'
            )}
          </TileLabel>
          {!hideFav && (
            <Box
              sx={{
                position: 'absolute',
                top: 1,
                right: 1,
                color: 'accent.main',
                lineHeight: 0,
              }}
            >
              {favorite ? (
                <FavoriteIcon fontSize="small" />
              ) : (
                <FavoriteBorderIcon fontSize="small" />
              )}
            </Box>
          )}
        </ConditionalWrapper>
      </CardThemed>
    </BootstrapTooltip>
  )
}

export function BlankCharacterCardPico(_: { index: number }) {
  return (
    <CardThemed
      sx={{
        display: 'grid',
        placeItems: 'center',
        height: '100%',
        aspectRatio: '1',
        maxWidth: 128,
        boxShadow: 'none',
        border: `1px dashed ${tokens.lineStrong}`,
        bgcolor: tokens.surfaceSunken,
      }}
    >
      <PersonAddIcon sx={{ fontSize: 32, color: 'text.secondary' }} />
    </CardThemed>
  )
}
