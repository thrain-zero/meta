import { useBoolState } from '@genshin-optimizer/common/react-util'
import { AddIcon, SwapHorizIcon } from '@genshin-optimizer/common/svgicons'
import { ImgIcon, tokens } from '@genshin-optimizer/common/ui'
import { imgAssets } from '@genshin-optimizer/gi/assets'
import type {
  ArtifactSlotKey,
  WeaponTypeKey,
} from '@genshin-optimizer/gi/consts'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { SlotIcon } from '@genshin-optimizer/gi/svgicons'
import {
  Box,
  Button,
  ButtonBase,
  Grid,
  Tooltip,
  Typography,
} from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArtifactCard, ArtifactEditor } from '../artifact'
import { ArtifactSwapModal } from '../artifact/ArtifactSwapModal'
import { WeaponCard } from '../weapon/WeaponCard'
import { WeaponEditor } from '../weapon/WeaponEditor'
import { WeaponSwapModal } from '../weapon/WeaponSwapModal'

const columns = {
  xs: 1,
  sm: 2,
  md: 3,
  lg: 3,
  xl: 3,
} as const
export function EquippedGrid({
  weaponTypeKey,
  weaponId,
  artifactIds,
  setWeapon,
  setArtifact,
}: {
  weaponTypeKey: WeaponTypeKey
  weaponId?: string
  artifactIds?: Record<ArtifactSlotKey, string | undefined>
  setWeapon: (id: string) => void
  setArtifact: (slotKey: ArtifactSlotKey, id: string | null) => void
}) {
  const database = useDatabase()

  const [editorWeaponId, setEditorWeaponId] = useState('')
  const [artifactIdToEdit, setArtifactIdToEdit] = useState<string | undefined>()

  //triggers when character swap weapons
  if (weaponId && editorWeaponId && editorWeaponId !== weaponId)
    setEditorWeaponId(weaponId)

  const showWeapon = useCallback(
    () => weaponId && setEditorWeaponId(weaponId),
    [weaponId]
  )
  const hideWeapon = useCallback(() => setEditorWeaponId(''), [])

  return (
    <Box>
      <Suspense fallback={false}>
        <WeaponEditor
          weaponId={editorWeaponId}
          footer
          onClose={hideWeapon}
          extraButtons={
            <LargeWeaponSwapButton
              weaponId={weaponId || ''}
              weaponTypeKey={weaponTypeKey}
              onChangeId={setWeapon}
            />
          }
        />
      </Suspense>
      <Suspense fallback={false}>
        <ArtifactEditor
          artifactIdToEdit={artifactIdToEdit}
          cancelEdit={() => setArtifactIdToEdit(undefined)}
        />
      </Suspense>
      <Grid columns={columns} container spacing={1}>
        <Grid
          size={1}
          sx={{
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {weaponId ? (
            <WeaponCard
              weaponId={weaponId}
              onEdit={showWeapon}
              extraButtons={
                <WeaponSwapButton
                  weaponId={weaponId}
                  weaponTypeKey={weaponTypeKey}
                  onChangeId={setWeapon}
                />
              }
            />
          ) : (
            <WeaponSwapCard
              weaponId=""
              weaponTypeKey={weaponTypeKey}
              onChangeId={setWeapon}
            />
          )}
        </Grid>
        {!!artifactIds &&
          Object.entries(artifactIds).map(([slotKey, id]) => (
            <Grid key={id || slotKey} size={1}>
              {id ? (
                <ArtifactCard
                  artifactId={id}
                  extraButtons={
                    <ArtifactSwapButton
                      artifactId={id}
                      slotKey={slotKey}
                      onChangeId={(id) => setArtifact(slotKey, id)}
                    />
                  }
                  onEdit={() => setArtifactIdToEdit(id)}
                  onLockToggle={() =>
                    database.arts.set(id, ({ lock }) => ({ lock: !lock }))
                  }
                />
              ) : (
                <ArtSwapCard
                  slotKey={slotKey}
                  onChangeId={(id) => setArtifact(slotKey, id)}
                />
              )}
            </Grid>
          ))}
      </Grid>
    </Box>
  )
}
/** Compact stand-in for a slot with nothing in it */
function EmptySlot({
  icon,
  label,
  hint,
  onClick,
}: {
  icon: ReactNode
  label: string
  hint: string
  onClick: () => void
}) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        width: '100%',
        minHeight: 108,
        justifyContent: 'flex-start',
        gap: 1.75,
        p: 1.5,
        borderRadius: 2,
        textAlign: 'left',
        border: `1.5px dashed ${tokens.lineStrong}`,
        bgcolor: 'rgba(20, 24, 38, 0.2)',
        transition: 'border-color 0.15s, background-color 0.15s',
        '&:hover': {
          borderColor: 'accent.main',
          bgcolor: 'rgba(236, 229, 216, 0.08)',
        },
      }}
    >
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 60,
          height: 60,
          flexShrink: 0,
          borderRadius: '50%',
          bgcolor: 'rgba(236, 229, 216, 0.1)',
          fontSize: 32,
          lineHeight: 0,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 650 }}>{label}</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {hint}
        </Typography>
      </Box>
      <AddIcon sx={{ color: 'accent.main' }} />
    </ButtonBase>
  )
}

export function WeaponSwapCard({
  weaponId,
  weaponTypeKey,
  onChangeId,
}: {
  weaponId: string
  weaponTypeKey: WeaponTypeKey
  onChangeId: (id: string) => void
}) {
  const { t } = useTranslation(['page_weapon', 'shell'])
  const [show, onOpen, onClose] = useBoolState()
  return (
    <>
      <WeaponSwapModal
        weaponId={weaponId}
        weaponTypeKey={weaponTypeKey}
        show={show}
        onClose={onClose}
        onChangeId={onChangeId}
      />
      <EmptySlot
        icon={<ImgIcon src={imgAssets.weaponTypes[weaponTypeKey]} alt="" />}
        label={t(`page_weapon:weaponType.${weaponTypeKey}`)}
        hint={t('shell:equip.weapon')}
        onClick={onOpen}
      />
    </>
  )
}

export function ArtSwapCard({
  slotKey,
  onChangeId,
}: {
  slotKey: ArtifactSlotKey
  onChangeId: (id: string | null) => void
}) {
  const [show, onOpen, onClose] = useBoolState()
  const { t } = useTranslation(['artifact', 'shell'])
  return (
    <>
      <ArtifactSwapModal
        artId=""
        slotKey={slotKey}
        show={show}
        onClose={onClose}
        onChangeId={onChangeId}
      />
      <EmptySlot
        icon={
          <SlotIcon iconProps={{ fontSize: 'inherit' }} slotKey={slotKey} />
        }
        label={t(`artifact:slotName.${slotKey}`)}
        hint={t('shell:equip.artifact')}
        onClick={onOpen}
      />
    </>
  )
}
function ArtifactSwapButton({
  artifactId,
  slotKey,
  onChangeId,
}: {
  artifactId: string
  slotKey: ArtifactSlotKey
  onChangeId: (id: string | null) => void
}) {
  const { t } = useTranslation('page_character')
  const [show, onOpen, onClose] = useBoolState()
  return (
    <>
      <Tooltip
        title={<Typography>{t('tabEquip.swapArt')}</Typography>}
        placement="top"
        arrow
      >
        <Button color="info" size="small" onClick={onOpen}>
          <SwapHorizIcon />
        </Button>
      </Tooltip>
      <ArtifactSwapModal
        artId={artifactId}
        slotKey={slotKey}
        show={show}
        onClose={onClose}
        onChangeId={onChangeId}
      />
    </>
  )
}
function WeaponSwapButton({
  weaponId,
  weaponTypeKey,
  onChangeId,
}: {
  weaponId: string
  weaponTypeKey: WeaponTypeKey
  onChangeId: (id: string) => void
}) {
  const { t } = useTranslation('page_character')

  const [show, onOpen, onClose] = useBoolState()
  return (
    <>
      <Tooltip
        title={<Typography>{t('tabEquip.swapWeapon')}</Typography>}
        placement="top"
        arrow
      >
        <Button color="info" size="small" onClick={onOpen}>
          <SwapHorizIcon />
        </Button>
      </Tooltip>
      <WeaponSwapModal
        weaponId={weaponId}
        weaponTypeKey={weaponTypeKey}
        onChangeId={onChangeId}
        show={show}
        onClose={onClose}
      />
    </>
  )
}
function LargeWeaponSwapButton({
  weaponId,
  weaponTypeKey,
  onChangeId,
}: {
  weaponId: string
  weaponTypeKey: WeaponTypeKey
  onChangeId: (id: string) => void
}) {
  const { t } = useTranslation('page_character')
  const [show, onOpen, onClose] = useBoolState()
  return (
    <>
      <Button color="info" onClick={onOpen} startIcon={<SwapHorizIcon />}>
        {t('tabEquip.swapWeapon')}
      </Button>
      <WeaponSwapModal
        weaponId={weaponId}
        weaponTypeKey={weaponTypeKey}
        onChangeId={onChangeId}
        show={show}
        onClose={onClose}
      />
    </>
  )
}
