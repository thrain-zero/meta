import { tour } from '@genshin-optimizer/gi/ui'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { brand } from '../brand'
import styles from './Home.module.css'
import { MetaPortrait } from './MetaPortrait'

/** META among the stars, beside the name her initials spell. */
export function Hero({
  note,
  children,
}: {
  note?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation('shell')
  return (
    <section className={styles.hero}>
      <div className={styles.sky} aria-hidden />
      <MetaPortrait />
      <div className={styles.heroText}>
        <h1 aria-label={brand.longName}>
          {/* Four lines, so the first letters read META from the top down */}
          {brand.longName
            .replace(' of ', '\u00a0of ')
            .split(' ')
            .map((word) => (
              <span key={word} aria-hidden>
                <b>{word[0]}</b>
                {word.slice(1)}
              </span>
            ))}
        </h1>
        <p>{t('welcome.desc')}</p>
        <Link
          className={styles.newHere}
          to="/lite"
          data-tour="start"
          onClick={tour.start}
        >
          {t('welcome.newHere')}
        </Link>
        <div className={styles.actions}>{children}</div>
        {note}
      </div>
    </section>
  )
}
