import { CheckIcon, CloseIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed, ModalWrapper } from '@genshin-optimizer/common/ui'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import type { IArtifact } from '@genshin-optimizer/gi/good'
import { ArtifactCard, MenuSymbol } from '@genshin-optimizer/gi/ui'
import { Alert, Box, Button, IconButton, Typography } from '@mui/material'
import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ErrorKey } from './Choose'
import { FileDrop } from './Choose'
import { LineUp } from './LineUp'
import { useCustomNames } from './Names'
import type { Question } from './Questions'
import { ArtifactForm } from './Questions'
import { allRenamed, nameOf, noNames } from './scan/custom'
import type { ReadItem } from './scan/item'
import { wornBy } from './scan/item'
import { Reader } from './scan/ocr'
import { cardAt } from './scan/preview'
import type { Place } from './scan/scan'
import type { Kept } from './scan/single'
import { addSingle, keepBoth } from './scan/single'

type ShotError = Exclude<ErrorKey, 'none' | 'notVideo'> | 'notPicture'

/**
 * Adds one artifact from a screenshot: the player lines up the frame with the
 * card, META reads it, and the player has a last look before it is added.
 */
export function ArtifactShot({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('page_scanner')
  const { database } = useContext(DatabaseContext)
  const [names] = useCustomNames()
  const [file, setFile] = useState<File>()
  const [question, setQuestion] = useState<Question>()
  const [kept, setKept] = useState<Kept>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ShotError>()
  const reader = useRef<Promise<Reader>>()
  const open = useRef(true)

  /** Loads the text reader while the player is still choosing a picture */
  const getReader = useCallback(() => {
    reader.current ??= Reader.start(
      1,
      allRenamed.map((who) => nameOf(names ?? noNames, who))
    )
    return reader.current
  }, [names])
  useEffect(() => {
    open.current = true
    // What went wrong shows when it is needed
    getReader().catch(() => (reader.current = undefined))
    return () => {
      open.current = false
      reader.current?.then((r) => r.stop()).catch(() => {})
      reader.current = undefined
    }
  }, [getReader])

  const choose = useCallback((next?: File | null) => {
    if (!next) return
    const isPicture = next.type.startsWith('image/')
    setError(isPicture ? undefined : 'notPicture')
    if (isPicture) setFile(next)
  }, [])
  useEffect(() => {
    if (file) return
    const onPaste = (e: ClipboardEvent) => choose(e.clipboardData?.files[0])
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [file, choose])
  const again = (error?: ShotError) => {
    setFile(undefined)
    setQuestion(undefined)
    setKept(undefined)
    setError(error)
  }

  const read = async (place: Place | undefined, canvas: HTMLCanvasElement) => {
    if (!place) return
    setBusy(true)
    setError(undefined)
    try {
      const { card, pixels } = cardAt(canvas, place)
      const image = card.toDataURL('image/jpeg', 0.9)
      const { layout, read } = await (await getReader()).card(pixels)
      if (!open.current) return
      const known = read && withWearer(read)
      const base = { id: 0, time: 0, image }
      setQuestion({
        ...base,
        issues: known?.issues ?? [],
        ...(known && { read: { ...base, ...known } }),
        ...(layout && { card: { ...base, layout } }),
      })
    } catch (e) {
      if (!open.current) return
      console.error(e)
      reader.current = undefined
      setError('failed')
    } finally {
      setBusy(false)
    }
  }
  /**
   * Puts it on the Traveler or the Wanderer if it has the name of one. Any
   * other name may be theirs too, or a Manekin's, so the player has a look.
   */
  const withWearer = (read: ReadItem): ReadItem => {
    const who = allRenamed.find(
      (who) => read.nickname === nameOf(names ?? noNames, who)
    )
    if (who) return { ...read, ...wornBy(read, who) }
    return read.nickname
      ? { ...read, issues: [...new Set([...read.issues, 'location' as const])] }
      : read
  }
  const save = (item: IArtifact) => setKept(addSingle(database, item))

  return (
    <ModalWrapper
      open
      onClose={onClose}
      containerProps={{
        maxWidth: 'md',
        // In the middle it would move under the player's hand when it grows
        sx: { justifyContent: 'flex-start', p: { xs: 1 }, pt: { sm: 6 } },
      }}
    >
      <CardThemed
        data-tour="shot"
        sx={{
          p: { xs: 2, sm: 3 },
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Box sx={{ display: 'flex', fontSize: 28 }}>
            <MenuSymbol name="artifacts" />
          </Box>
          <Typography variant="h5" component="h1" sx={{ flexGrow: 1 }}>
            {t('shot.title')}
          </Typography>
          <IconButton onClick={onClose} aria-label={t('shot.close')}>
            <CloseIcon />
          </IconButton>
        </Box>
        {error && <Alert severity="error">{t(`shot.error.${error}`)}</Alert>}
        {!file && (
          <>
            <Typography sx={{ color: 'text.secondary' }}>
              {t('shot.how')}
            </Typography>
            <FileDrop
              accept="image/*"
              icon={<MenuSymbol name="artifacts" />}
              title={t('shot.drop')}
              text={t('shot.browse')}
              onFile={choose}
            />
            <Typography
              variant="body2"
              sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}
            >
              <CheckIcon color="success" sx={{ fontSize: 20 }} />
              {t('shot.private')}
            </Typography>
          </>
        )}
        {file && (
          // Stays, so the frame is still in its place when the player returns
          <Box hidden={!!question}>
            <LineUp
              still
              file={file}
              busy={busy}
              onStart={(place, canvas) => void read(place, canvas)}
              onBack={(error) =>
                again(error === 'unplayable' ? error : error && 'failed')
              }
            />
          </Box>
        )}
        {question && !kept && (
          <>
            <Typography variant="h6" component="h2">
              {t('shot.check')}
            </Typography>
            <ArtifactForm
              question={question}
              texts={{
                good: t('shot.good'),
                save: t('shot.save'),
                skip: t('shot.adjust'),
              }}
              onAnswer={(answer) =>
                answer ? save(answer.item) : setQuestion(undefined)
              }
            />
          </>
        )}
        {kept && (
          <>
            <Alert
              severity={kept.how === 'same' ? 'info' : 'success'}
              role="status"
            >
              {t(`shot.${kept.how}`, { level: kept.before?.level })}
            </Alert>
            <Box sx={{ width: '100%', maxWidth: 340, mx: 'auto' }}>
              <ArtifactCard artifactId={kept.id} />
            </Box>
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 1,
              }}
            >
              <Button color="accent" onClick={onClose}>
                {t('shot.done')}
              </Button>
              <Button onClick={() => again()}>{t('shot.another')}</Button>
              {kept.before && (
                <Button onClick={() => setKept(keepBoth(database, kept))}>
                  {t('shot.both')}
                </Button>
              )}
            </Box>
          </>
        )}
      </CardThemed>
    </ModalWrapper>
  )
}
