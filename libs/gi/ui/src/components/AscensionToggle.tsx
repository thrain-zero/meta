import {
  AscensionStarIcon,
  AscensionStarOutlineIcon,
} from '@genshin-optimizer/common/svgicons'
import { BootstrapTooltip } from '@genshin-optimizer/common/ui'
import { IconButton } from '@mui/material'
import { useTranslation } from 'react-i18next'

/** For levels such as 80, which exist before and after ascending */
export function AscensionToggle({
  ascended,
  onClick,
  disabled,
  warning,
}: {
  ascended: boolean
  onClick: () => void
  disabled: boolean
  warning: boolean
}) {
  const { t } = useTranslation('ui')
  return (
    <BootstrapTooltip
      title={t(ascended ? 'ascended' : 'notAscended')}
      placement="top"
    >
      <span style={{ marginLeft: 'auto' }}>
        <IconButton
          aria-label={t('ascended')}
          aria-pressed={ascended}
          disabled={disabled}
          onClick={onClick}
          color={warning ? 'warning' : 'default'}
          sx={ascended && !warning ? { color: 'accent.main' } : undefined}
        >
          {ascended ? <AscensionStarIcon /> : <AscensionStarOutlineIcon />}
        </IconButton>
      </span>
    </BootstrapTooltip>
  )
}
