import { ChevronRightIcon } from '@genshin-optimizer/common/svgicons'
import { ButtonBase } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import styles from './Home.module.css'

/** The other ways to fill an inventory, for someone who has none yet. */
export function InventoryTools({
  onImport,
  onSample,
}: {
  onImport: () => void
  onSample: () => void
}) {
  const { t } = useTranslation('shell')
  const tools = [
    {
      id: 'file',
      title: t('welcome.file'),
      description: t('welcome.fileDesc'),
      action: { onClick: onImport },
    },
    {
      id: 'scanner',
      title: t('help.scanner'),
      description: t('welcome.scannerDesc'),
      action: { component: RouterLink, to: '/scanner' },
    },
    {
      id: 'sample',
      title: t('welcome.sample'),
      description: t('welcome.sampleDesc'),
      action: { onClick: onSample },
    },
  ]
  return (
    <section className={styles.panel}>
      <h2>{t('welcome.more')}</h2>
      <div className={styles.tools}>
        {tools.map(({ id, title, description, action }) => (
          <ButtonBase key={id} {...action}>
            <span className={styles.toolIcon} aria-hidden />
            <span>
              <strong>{title}</strong>
              {description}
            </span>
            <ChevronRightIcon />
          </ButtonBase>
        ))}
      </div>
    </section>
  )
}
