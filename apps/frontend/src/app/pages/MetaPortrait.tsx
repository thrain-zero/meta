import { Box } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { playCutout } from './cutout'
import styles from './Home.module.css'
import idle from './meta-idle.mp4'
import poster from './meta-idle.webp'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

/**
 * META from the chest up, breathing in a loop. The still picture shows until
 * the video runs, and stays when it can't or when motion is unwanted.
 */
export function MetaPortrait() {
  const { t } = useTranslation('shell')
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(!calm.matches)
  const [drawn, setDrawn] = useState(false)

  useEffect(() => {
    if (!playing || !video.current || !canvas.current) return
    return playCutout(video.current, canvas.current, () => setDrawn(true))
  }, [playing])

  return (
    <>
      <div className={styles.portrait}>
        <img src={poster} alt="" hidden={drawn} />
        <canvas ref={canvas} hidden={!drawn} aria-hidden />
        <video
          ref={video}
          src={idle}
          preload={playing ? 'auto' : 'none'}
          muted
          loop
          playsInline
          aria-hidden
        />
      </div>
      <button
        type="button"
        className={styles.motion}
        aria-label={t(playing ? 'welcome.pause' : 'welcome.play')}
        onClick={() => setPlaying(!playing)}
      >
        <Box component="svg" viewBox="0 0 16 16" aria-hidden>
          <path d={playing ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M5 3l8 5-8 5z'} />
        </Box>
      </button>
    </>
  )
}
