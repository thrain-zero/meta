import { PageHeader } from '@genshin-optimizer/gi/ui'
import { Box, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Link as RouterLink, useParams } from 'react-router-dom'
import type { ErrorKey } from './Choose'
import { HowTo, VideoDrop } from './Choose'
import { LineUp } from './LineUp'
import { NamesCard, useCustomNames } from './Names'
import { Results } from './Results'
import { Running } from './Running'
import { allRenamed, nameOf, noNames } from './scan/custom'
import { UnplayableError } from './scan/frames'
import type { Kind, Place, ScanProgress, ScanResult } from './scan/scan'
import { scanVideo } from './scan/scan'

type State =
  | { step: 'choose'; error?: ErrorKey }
  | { step: 'line' }
  | { step: 'scan'; progress?: ScanProgress }
  | { step: 'done'; result: ScanResult }
/** A recording, and where the player put the frame when that was needed */
type Recording = { file: File; place?: Place | undefined }

const videoName = /\.(mp4|m4v|mov|webm|mkv)$/i
const kinds = { artifacts: 'artifact', weapons: 'weapon' } as const
type Page = keyof typeof kinds

/** `/scanner/artifacts` and `/scanner/weapons`, each with a scan of its own */
export default function PageScanner() {
  const { page } = useParams()
  // One recording may show both, so it can go along to the other scanner
  const [next, setNext] = useState<Recording>()
  if (page !== 'artifacts' && page !== 'weapons')
    return <Navigate to="/scanner/artifacts" replace />
  return <Scanner key={page} page={page} recording={next} onPassOn={setNext} />
}

function Scanner({
  page,
  recording,
  onPassOn,
}: {
  page: Page
  recording: Recording | undefined
  onPassOn: (recording: Recording | undefined) => void
}) {
  const { t } = useTranslation('page_scanner')
  const kind: Kind = kinds[page]
  const [state, setState] = useState<State>(
    recording ? { step: 'scan' } : { step: 'choose' }
  )
  const [names, setNames] = useCustomNames()
  const current = useRef(recording)
  const running = useRef<AbortController | null>(null)

  const scan = async (from: Recording) => {
    current.current = from
    running.current?.abort()
    const controller = new AbortController()
    running.current = controller
    const { signal } = controller
    const show = (next: State) => {
      if (!signal.aborted) setState(next)
    }
    show({ step: 'scan' })
    try {
      const result = await scanVideo(
        from.file,
        kind,
        from.place,
        allRenamed.map((who) => nameOf(names ?? noNames, who)),
        signal,
        (progress) => show({ step: 'scan', progress })
      )
      show(
        result.items.length || result.unread.length
          ? { step: 'done', result }
          : { step: 'choose', error: 'none' }
      )
    } catch (e) {
      if (signal.aborted) return
      console.error(e)
      show({
        step: 'choose',
        error: e instanceof UnplayableError ? 'unplayable' : 'failed',
      })
    }
  }
  const begin = useRef(scan)
  useEffect(() => {
    // Passed on from the other scanner, so go straight on
    if (current.current) {
      onPassOn(undefined)
      void begin.current(current.current)
    }
    return () => running.current?.abort()
  }, [onPassOn])

  const choose = (file?: File | null) => {
    if (!file) return
    if (!file.type.startsWith('video/') && !videoName.test(file.name))
      return setState({ step: 'choose', error: 'notVideo' })
    current.current = { file }
    setState({ step: 'line' })
  }
  const reset = (error?: ErrorKey) => {
    running.current?.abort()
    current.current = undefined
    setState({ step: 'choose', ...(error && { error }) })
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      <PageHeader title={t(`${kind}.title`)} description={t(`${kind}.desc`)} />
      <ToggleButtonGroup
        exclusive
        value={page}
        aria-label={t('which')}
        sx={{ alignSelf: 'flex-start' }}
      >
        <ToggleButton
          value="artifacts"
          component={RouterLink}
          to="/scanner/artifacts"
        >
          {t('artifact.tab')}
        </ToggleButton>
        <ToggleButton
          value="weapons"
          component={RouterLink}
          to="/scanner/weapons"
        >
          {t('weapon.tab')}
        </ToggleButton>
      </ToggleButtonGroup>
      {state.step === 'choose' && (
        <NamesCard names={names} onChange={setNames} />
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
          <VideoDrop onFile={choose} error={state.error} kind={kind} />
          <HowTo kind={kind} />
        </Box>
      )}
      {state.step === 'line' && current.current && (
        <LineUp
          file={current.current.file}
          kind={kind}
          onStart={(place) => {
            if (current.current)
              void scan({ file: current.current.file, place })
          }}
          onBack={reset}
        />
      )}
      {state.step === 'scan' && (
        <Running
          progress={state.progress}
          onCancel={() => reset()}
          kind={kind}
        />
      )}
      {state.step === 'done' && (
        <Results
          result={state.result}
          kind={kind}
          names={names ?? noNames}
          onNames={setNames}
          onAgain={() => reset()}
          onOther={() => onPassOn(current.current)}
        />
      )}
    </Box>
  )
}
