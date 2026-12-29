import { SandboxStorage } from '@genshin-optimizer/common/database'
import { CloseIcon, UidIcon } from '@genshin-optimizer/common/svgicons'
import { CardThemed, tokens } from '@genshin-optimizer/common/ui'
import type { CharacterKey } from '@genshin-optimizer/gi/consts'
import { charKeyToLocGenderedCharKey } from '@genshin-optimizer/gi/consts'
import { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import { DatabaseContext } from '@genshin-optimizer/gi/db-ui'
import type { Profile } from '@genshin-optimizer/gi/good'
import {
  isEnkaProfile,
  isUid,
  profileToGOOD,
  readEnkaProfile,
} from '@genshin-optimizer/gi/good'
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Checkbox,
  CircularProgress,
  IconButton,
  TextField,
  Typography,
} from '@mui/material'
import type { FormEvent } from 'react'
import { useContext, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AscendedStar } from '../AscendedStar'
import { CharacterAvatar } from '../character'
import { UidScopeNotice } from './UidScopeNotice'

const uidStorageKey = 'meta_uid'
const profileUrl = (uid: string) => `https://enka.network/api/uid/${uid}`

type ErrorKey =
  | 'hidden'
  | 'notFound'
  | 'maintenance'
  | 'busy'
  | 'network'
  | 'failed'
const errorByStatus: Record<number, ErrorKey> = {
  400: 'notFound',
  404: 'notFound',
  424: 'maintenance',
  429: 'busy',
}

/**
 * Imports the characters on a player's in-game profile. The profile service
 * does not answer other websites directly, so requests go through `relayUrl`
 * (see /relay). Without a relay, the player copies the profile data over.
 */
export function UidImportCard({
  index,
  relayUrl,
  onDone,
  onClose,
}: {
  index: number
  relayUrl: string
  onDone: (count: number) => void
  onClose: () => void
}) {
  const { databases, setDatabase } = useContext(DatabaseContext)
  const database = databases[index]
  const { t } = useTranslation(['shell', 'charNames_gen'])
  const [uid, setUid] = useState(
    () => localStorage.getItem(uidStorageKey) ?? ''
  )
  const [loading, setLoading] = useState(false)
  const [invalid, setInvalid] = useState(false)
  const [manual, setManual] = useState(false)
  const [pasted, setPasted] = useState('')
  const [error, setError] = useState<ErrorKey>()
  const [profile, setProfile] = useState<Profile>()
  const [picked, setPicked] = useState<ReadonlySet<CharacterKey>>(new Set())
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])

  const show = (data: unknown) => {
    const next = isEnkaProfile(data) ? readEnkaProfile(data) : undefined
    if (!next?.characters.length) return setError('hidden')
    setError(undefined)
    setProfile(next)
    setPicked(new Set(next.characters.map(({ character }) => character.key)))
  }

  const find = async (e: FormEvent) => {
    e.preventDefault()
    setError(undefined)
    setInvalid(!isUid(uid))
    if (!isUid(uid)) return
    localStorage.setItem(uidStorageKey, uid)
    if (!relayUrl) return setManual(true)
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    try {
      const res = await fetch(`${relayUrl.replace(/\/$/, '')}/${uid}`, {
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(20000),
        ]),
      })
      if (res.ok) show(await res.json())
      else {
        const key = errorByStatus[res.status] ?? 'network'
        setError(key)
        setManual(key === 'network')
      }
    } catch {
      if (controller.signal.aborted) return
      setError('network')
      setManual(true)
    } finally {
      if (request.current === controller) setLoading(false)
    }
  }

  const onPaste = (text: string) => {
    setPasted(text)
    setError(undefined)
    if (!text.trim()) return
    try {
      const data = JSON.parse(text)
      if (isEnkaProfile(data)) show(data)
    } catch {
      // Not finished yet. The field explains what is expected.
    }
  }

  const confirm = () => {
    if (!profile) return
    const chosen = profile.characters.filter(({ character }) =>
      picked.has(character.key)
    )
    // Work on a copy, so nothing changes if any step fails
    const storage = new SandboxStorage()
    storage.copyFrom(database.storage)
    const imported = new ArtCharDatabase((index + 1) as 1 | 2 | 3 | 4, storage)
    try {
      for (const entry of chosen) {
        const known = database.chars.get(entry.character.key)
        if (!entry.talentsKnown && known)
          entry.character = { ...entry.character, talent: known.talent }
      }
      if (
        !imported.importGOOD(profileToGOOD(chosen) as never, true, true, false)
      )
        throw new Error('Import refused')
      if (profile.gender) imported.dbMeta.set({ gender: profile.gender })
    } catch (e) {
      console.error(e)
      return setError('failed')
    }
    try {
      imported.swapStorage(database)
    } catch (e) {
      // Browser storage is full. Swapping back restores the old inventory.
      console.error(e)
      imported.swapStorage(database)
      return setError('failed')
    }
    setDatabase(index, imported)
    imported.toExtraLocalDB()
    onDone(chosen.length)
  }

  const gender = profile?.gender ?? database.dbMeta.get().gender
  const nameOf = (key: CharacterKey) =>
    t(`charNames_gen:${charKeyToLocGenderedCharKey(key, gender)}`)
  const unknownTalents =
    profile?.characters.filter(({ talentsKnown }) => !talentsKnown) ?? []
  const badPaste = !!pasted.trim() && !profile && !error

  return (
    <CardThemed sx={{ p: { xs: 2, sm: 3 } }}>
      <Box
        sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 2.5 }}
      >
        <UidIcon sx={{ fontSize: 36, color: 'accent.main' }} />
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h5" component="h2">
            {t('shell:uid.title')}
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
            {t('shell:uid.desc')}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label={t('shell:common.close')}>
          <CloseIcon />
        </IconButton>
      </Box>

      {profile ? (
        <>
          <Typography variant="h6">
            {profile.nickname
              ? t('shell:uid.found', {
                  name: profile.nickname,
                  level: profile.level ?? '?',
                })
              : t('shell:uid.foundNoName')}
          </Typography>
          <Typography sx={{ color: 'text.secondary', mb: 1.5 }}>
            {t('shell:uid.pick')}
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: 1,
            }}
          >
            {profile.characters.map(({ character, artifacts }) => {
              const { key } = character
              const on = picked.has(key)
              return (
                <ButtonBase
                  key={key}
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => {
                    const next = new Set(picked)
                    if (!next.delete(key)) next.add(key)
                    setPicked(next)
                  }}
                  sx={{
                    justifyContent: 'flex-start',
                    gap: 1.25,
                    p: 0.75,
                    pr: 0.25,
                    borderRadius: 1.5,
                    textAlign: 'left',
                    opacity: on ? 1 : 0.6,
                    boxShadow: `inset 0 0 0 1px ${on ? tokens.accent : tokens.line}`,
                  }}
                >
                  <CharacterAvatar characterKey={key} size={52} />
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography
                      noWrap
                      sx={{ fontWeight: 650, lineHeight: 1.3 }}
                    >
                      {nameOf(key)}
                    </Typography>
                    <Typography
                      noWrap
                      variant="caption"
                      component="div"
                      sx={{ color: 'text.secondary' }}
                    >
                      {t('shell:common.level', { level: character.level })}
                      <AscendedStar
                        level={character.level}
                        ascension={character.ascension}
                        plain
                      />
                      , C{character.constellation},{' '}
                      {t('shell:uid.gear', { count: artifacts.length })}
                    </Typography>
                  </Box>
                  <Checkbox
                    checked={on}
                    tabIndex={-1}
                    disableRipple
                    aria-hidden
                    sx={{ pointerEvents: 'none' }}
                  />
                </ButtonBase>
              )
            })}
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1.5 }}>
            {t('shell:uid.keeps')}
          </Typography>
          {!!profile.skipped.length && (
            <Alert severity="info" sx={{ mt: 1.5 }}>
              {t('shell:uid.skipped', { items: profile.skipped.join(', ') })}
            </Alert>
          )}
          {!!unknownTalents.length && (
            <Alert severity="info" sx={{ mt: 1.5 }}>
              {t('shell:uid.talentsUnknown', {
                names: unknownTalents
                  .map(({ character }) => nameOf(character.key))
                  .join(', '),
              })}
            </Alert>
          )}
        </>
      ) : (
        <>
          <UidScopeNotice sx={{ mb: 2.5 }} />
          <Box
            component="form"
            onSubmit={find}
            sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
          >
            <TextField
              autoFocus
              label={t('shell:uid.label')}
              value={uid}
              error={invalid}
              helperText={t(invalid ? 'shell:uid.invalid' : 'shell:uid.hint')}
              onChange={(e) => {
                setUid(e.target.value.replace(/\D/g, '').slice(0, 10))
                setInvalid(false)
                setManual(false)
              }}
              slotProps={{
                htmlInput: { inputMode: 'numeric', autoComplete: 'off' },
              }}
              sx={{ flex: '1 1 220px' }}
            />
            <Button
              type="submit"
              color="accent"
              disabled={loading || !uid}
              startIcon={
                loading ? <CircularProgress size={18} color="inherit" /> : null
              }
              sx={{ height: 56, px: 3, flexGrow: { xs: 1, sm: 0 } }}
            >
              {t(loading ? 'shell:uid.loading' : 'shell:uid.fetch')}
            </Button>
          </Box>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1.5 }}>
            {t('shell:uid.setup')}
          </Typography>
          {manual && (
            <Box
              sx={{
                mt: 2.5,
                p: 2,
                borderRadius: 1.5,
                bgcolor: tokens.surfaceSunken,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 1.25,
              }}
            >
              <Typography variant="h6" component="h3">
                {t('shell:uid.manualTitle')}
              </Typography>
              <Typography>{t('shell:uid.manualDesc')}</Typography>
              <Button
                component="a"
                href={profileUrl(uid)}
                target="_blank"
                rel="noreferrer"
              >
                {t('shell:uid.manualOpen')}
              </Button>
              <TextField
                fullWidth
                multiline
                rows={4}
                label={t('shell:uid.manualLabel')}
                value={pasted}
                error={badPaste}
                helperText={badPaste ? t('shell:uid.manualBad') : undefined}
                onChange={(e) => onPaste(e.target.value)}
                slotProps={{ htmlInput: { spellCheck: false } }}
              />
            </Box>
          )}
        </>
      )}
      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {t(`shell:uid.error.${error}`)}
        </Alert>
      )}
      {profile && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            gap: 1,
            mt: 3,
          }}
        >
          <Button
            onClick={() => {
              setProfile(undefined)
              setPasted('')
              setError(undefined)
            }}
          >
            {t('shell:uid.back')}
          </Button>
          <Button color="accent" disabled={!picked.size} onClick={confirm}>
            {t('shell:uid.confirm', { count: picked.size })}
          </Button>
        </Box>
      )}
    </CardThemed>
  )
}
