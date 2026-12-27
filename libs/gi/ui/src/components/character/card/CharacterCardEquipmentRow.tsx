import type { ArtifactSlotKey } from '@genshin-optimizer/gi/consts'
import { allArtifactSlotKeys } from '@genshin-optimizer/gi/consts'
import type { ICachedArtifact, ICachedWeapon } from '@genshin-optimizer/gi/db'
import { CharacterContext, useDatabase } from '@genshin-optimizer/gi/db-ui'
import { getCharStat } from '@genshin-optimizer/gi/stats'
import { input } from '@genshin-optimizer/gi/wr'
import { Box, Card, Grid, Typography } from '@mui/material'
import { useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { DataContext } from '../../../context'
import { ArtifactCardPico } from '../../artifact'
import { WeaponCardPico, WeaponCardPicoObj } from '../../weapon'

export function CharacterCardEquipmentRow({
  hideWeapon = false,
}: {
  hideWeapon?: boolean
}) {
  const { data } = useContext(DataContext)
  const {
    character: { key: characterKey },
  } = useContext(CharacterContext)
  return (
    <Box sx={{ containerType: 'inline-size', width: '100%' }}>
      <Box
        sx={{
          display: 'grid',
          gap: 0.5,
          gridTemplateColumns: `repeat(${hideWeapon ? 5 : 3}, minmax(0, 1fr))`,
          '@container (min-width: 260px)': {
            gridTemplateColumns: `repeat(${hideWeapon ? 5 : 6}, minmax(0, 1fr))`,
          },
        }}
      >
        {!hideWeapon && (
          <WeaponCardPico
            weaponId={data.get(input.weapon.id).value?.toString() ?? ''}
            weaponTypeKey={getCharStat(characterKey).weaponType}
          />
        )}
        <Artifacts />
      </Box>
    </Box>
  )
}
function Artifacts() {
  const database = useDatabase()
  const { data } = useContext(DataContext)
  const artifacts: Array<[ArtifactSlotKey, ICachedArtifact | undefined]> =
    allArtifactSlotKeys.map((k) => [
      k,
      database.arts.get(data.get(input.art[k].id).value?.toString() ?? ''),
    ])

  return (
    <>
      {artifacts.map(
        ([key, art]: [ArtifactSlotKey, ICachedArtifact | undefined]) => (
          <ArtifactCardPico key={key} artifactObj={art} slotKey={key} />
        )
      )}
    </>
  )
}
export function CharacterCardEquipmentRowTC({
  weapon,
}: {
  weapon: ICachedWeapon
}) {
  const { t } = useTranslation('page_weapon')
  return (
    <Box>
      <Grid container columns={weapon ? 6 : 5} spacing={0.5} sx={{}}>
        {weapon && (
          <Grid
            size={1}
            sx={{
              height: '100%',
            }}
          >
            <WeaponCardPicoObj weapon={weapon} />
          </Grid>
        )}
        <Grid size={5}>
          <Card
            sx={{
              backgroundColor: 'secondary.main',
              height: '100%',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Typography>
              <strong>{t('tcBuild')}</strong>
            </Typography>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
