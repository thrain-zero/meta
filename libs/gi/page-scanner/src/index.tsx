import { PageHeader } from '@genshin-optimizer/gi/ui'
import { Box } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ErrorKey } from './Choose'
import { HowTo, VideoDrop } from './Choose'
import { LineUp } from './LineUp'
import { NamesCard, useCustomNames } from './Names'
import { Results } from './Results'
import { Running } from './Running'
import { allRenamed, nameOf, noNames } from './scan/custom'
import { UnplayableError } from './scan/frames'
import { merge } from './scan/merge'
import type { Place, ScanProgress, ScanResult } from './scan/scan'
import { scanVideo } from './scan/scan'

export { ArtifactShot } from './Shot'

type State =
  | { step: 'choose'; error?: ErrorKey }
  | { step: 'line' }
  | { step: 'scan'; progress?: ScanProgress }
  | { step: 'done'; result: ScanResult; extra?: Extra }
/** A second recording, for items that are missing in the first one */
type Extra = { progress?: ScanProgress | undefined; error?: ErrorKey }
/** A recording, and where the player put the frame when that was needed */
type Recording = { file: File; place?: Place | undefined }

const videoName = /\.(mp4|m4v|mov|webm|mkv)$/i
const isVideo = ({ type, name }: File) =>
  type.startsWith('video/') || videoName.test(name)

/** Reads the artifacts in a recording of the bag */
export default function PageScanner() {
  const { t } = useTranslation('page_scanner')
  const [state, setState] = useState<State>({ step: 'choose' })
  const [names, setNames] = useCustomNames()
  const current = useRef<Recording | undefined>(undefined)
  const running = useRef<AbortController | null>(null)

  const start = () => {
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller
    const { signal } = controller
    return {
      signal,
      show: (next: State) => {
        if (!signal.aborted) setState(next)
      },
    }
  }
  const read = (
    { file, place }: Recording,
    signal: AbortSignal,
    onProgress: (progress: ScanProgress) => void
  ) =>
    scanVideo(
      file,
      place,
      allRenamed.map((who) => nameOf(names ?? noNames, who)),
      signal,
      onProgress
    )
  const errorOf = (e: unknown): ErrorKey =>
    e instanceof UnplayableError ? 'unplayable' : 'failed'

  const scan = async (from: Recording) => {
    current.current = from
    const { signal, show } = start()
    show({ step: 'scan' })
    try {
      const result = await read(from, signal, (progress) =>
        show({ step: 'scan', progress })
      )
      show(
        result.items.length || result.unread.length
          ? { step: 'done', result }
          : { step: 'choose', error: 'none' }
      )
    } catch (e) {
      if (signal.aborted) return
      console.error(e)
      show({ step: 'choose', error: errorOf(e) })
    }
  }
  /** Reads another recording and adds what is new in it */
  const scanMore = async (result: ScanResult, file: File) => {
    const { signal, show } = start()
    const showExtra = (extra: Extra) => show({ step: 'done', result, extra })
    if (!isVideo(file)) return showExtra({ error: 'notVideo' })
    showExtra({})
    try {
      const onProgress = (progress: ScanProgress) => showExtra({ progress })
      let more = await read({ file }, signal, onProgress)
      // Where the player had put the frame is the next best guess
      const place = current.current?.place
      if (place && !more.trail.length)
        more = await read({ file, place }, signal, onProgress)
      if (more.trail.length) show({ step: 'done', result: merge(result, more) })
      else showExtra({ error: 'none' })
    } catch (e) {
      if (signal.aborted) return
      console.error(e)
      showExtra({ error: errorOf(e) })
    }
  }
  useEffect(() => () => running.current?.abort(), [])

  const choose = (file?: File | null) => {
    if (!file) return
    if (!isVideo(file)) return setState({ step: 'choose', error: 'notVideo' })
    current.current = { file }
    setState({ step: 'line' })
  }
  const reset = (error?: ErrorKey) => {
    running.current?.abort()
    current.current = undefined
    setState({ step: 'choose', ...(error && { error }) })
  }

  return (
    <Box
      data-tour={`scan-${state.step}`}
      sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}
    >
      <PageHeader title={t('title')} description={t('desc')} />
      {state.step === 'choose' && (
        <div data-tour="scan-names">
          <NamesCard names={names} onChange={setNames} />
        </div>
      )}
      {state.step === 'choose' && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: 'minmax(0, 6fr) minmax(0, 5fr)',
            },
            gap: 2.5,
            alignItems: 'start',
          }}
        >
          <div data-tour="scan-video">
            <VideoDrop onFile={choose} error={state.error} />
          </div>
          <div data-tour="scan-how">
            <HowTo />
          </div>
        </Box>
      )}
      {state.step === 'line' && current.current && (
        <LineUp
          file={current.current.file}
          onStart={(place) => {
            if (current.current)
              void scan({ file: current.current.file, place })
          }}
          onBack={reset}
        />
      )}
      {state.step === 'scan' && (
        <Running progress={state.progress} onCancel={() => reset()} />
      )}
      {state.step === 'done' && state.extra && !state.extra.error && (
        <Running
          progress={state.extra.progress}
          onCancel={() => {
            running.current?.abort()
            setState({ step: 'done', result: state.result })
          }}
        />
      )}
      {state.step === 'done' && (
        <Results
          // What the player filled in so far stays there in the meantime
          hidden={!!state.extra && !state.extra.error}
          error={state.extra?.error}
          onMore={(file) => void scanMore(state.result, file)}
          result={state.result}
          names={names ?? noNames}
          onNames={setNames}
          onAgain={() => reset()}
        />
      )}
    </Box>
  )
}
