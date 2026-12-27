import { ChevronRightIcon, UidIcon } from '@genshin-optimizer/common/svgicons'
import { allElementKeys } from '@genshin-optimizer/gi/consts'
import {
  CharacterAvatar,
  ElementSymbol,
  SplashArt,
} from '@genshin-optimizer/gi/ui'
import { Box, ButtonBase, Tooltip } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import styles from './Home.module.css'

const featured = [
  'RaidenShogun',
  'Furina',
  'KaedeharaKazuha',
  'Nahida',
  'Zhongli',
] as const

export function WelcomeBanner({
  onImport,
  onSample,
}: {
  onImport: () => void
  onSample: () => void
}) {
  const { t } = useTranslation(['shell', 'charNames_gen'])
  const [character, setCharacter] = useState<(typeof featured)[number]>(
    featured[0]
  )

  return (
    <section className={styles.banner}>
      <div className={styles.scene} aria-hidden>
        <div className={styles.artwork}>
          <SplashArt
            key={character}
            characterKey={character}
            height="var(--splash-height)"
            at={[50, 38]}
          />
        </div>
      </div>
      <div className={styles.intro}>
        <div className={styles.elements} aria-hidden>
          {allElementKeys.map((element) => (
            <ElementSymbol key={element} element={element} size="1em" />
          ))}
        </div>
        <h1>
          {t('shell:welcome.game')}{' '}
          <span>
            {t('shell:welcome.title')}
            <svg viewBox="0 0 42 38" aria-hidden>
              <path d="M13 9Q14 21 25 23Q14 25 13 37Q11 25 1 23Q11 21 13 9ZM29 0Q30 8 37 9Q30 10 29 18Q28 10 21 9Q28 8 29 0Z" />
            </svg>
          </span>
        </h1>
        <p>{t('shell:welcome.desc')}</p>
        <div className={styles.actions}>
          <ButtonBase onClick={onImport}>
            <UidIcon />
            {t('shell:home.uid')}
          </ButtonBase>
          <ButtonBase onClick={onSample}>
            <svg
              aria-hidden
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <circle
                cx="10"
                cy="10"
                r="8.8"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path fill="currentColor" d="M8 5.9v8.2l6-4.1z" />
            </svg>
            <Box
              component="span"
              sx={{ display: { xs: 'none', sm: 'inline' } }}
            >
              {t('shell:welcome.sample')}
            </Box>
            <Box
              component="span"
              sx={{ display: { xs: 'inline', sm: 'none' } }}
            >
              {t('shell:welcome.sampleShort')}
            </Box>
          </ButtonBase>
        </div>
      </div>
      <fieldset
        className={styles.portraits}
        aria-label={t('shell:welcome.artwork')}
      >
        {featured.map((key) => {
          const name = t(`charNames_gen:${key}`)
          return (
            <Tooltip key={key} title={name} placement="top">
              <ButtonBase
                aria-label={t('shell:welcome.show', { name })}
                aria-pressed={key === character}
                onClick={() => setCharacter(key)}
              >
                <CharacterAvatar characterKey={key} size="100%" />
              </ButtonBase>
            </Tooltip>
          )
        })}
      </fieldset>
    </section>
  )
}

export function InventoryTools({ onImport }: { onImport: () => void }) {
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
      id: 'manual',
      title: t('welcome.manual'),
      description: t('welcome.manualDesc'),
      action: { component: RouterLink, to: '/characters' },
    },
  ]
  return (
    <section>
      <h2 className={styles.sectionTitle}>{t('welcome.more')}</h2>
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
