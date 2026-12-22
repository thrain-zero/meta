import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { ActionMenu, type useConfirm } from '@genshin-optimizer/gi/ui'
import DeleteIcon from '@mui/icons-material/Delete'
import LockIcon from '@mui/icons-material/Lock'
import LockOpenIcon from '@mui/icons-material/LockOpen'
import { useTranslation } from 'react-i18next'

export function WeaponBulkMenu({
  weaponIds,
  confirm,
}: {
  weaponIds: string[]
  confirm: ReturnType<typeof useConfirm>[0]
}) {
  const { t } = useTranslation(['shell', 'page_weapon'])
  const database = useDatabase()
  const weapons = weaponIds.flatMap((id) => database.weapons.get(id) ?? [])
  const lockable = weapons.filter(({ lock }) => !lock)
  const unlockable = weapons.filter(({ lock }) => lock)
  const deletable = weapons.filter(({ lock, location }) => !lock && !location)
  const items = (count: number) => t('shell:list.weapons', { count })

  const askDelete = () => {
    const ids = new Set(deletable.map(({ id }) => id))
    // Saved builds that use a deleted weapon fall back to a default one
    const builds = database.builds.values.filter(
      ({ weaponId }) => weaponId && ids.has(weaponId)
    ).length
    confirm({
      title: t('shell:bulk.deleteTitle', { items: items(ids.size) }),
      body: [
        t('shell:bulk.deleteBody'),
        builds && t('page_weapon:deleteWeaponsBuilds', { count: builds }),
      ]
        .filter(Boolean)
        .join(' '),
      confirmLabel: t('shell:bulk.confirmDelete'),
      danger: true,
      onConfirm: () => ids.forEach((id) => database.weapons.remove(id)),
    })
  }

  return (
    <ActionMenu
      label={t('shell:bulk.menu')}
      hint={t('shell:bulk.hint', { items: items(weapons.length) })}
      actions={[
        {
          key: 'lock',
          icon: <LockIcon />,
          label: t('shell:bulk.lock'),
          hint: items(lockable.length),
          disabled: !lockable.length,
          onClick: () =>
            confirm({
              title: t('shell:bulk.lockTitle', {
                items: items(lockable.length),
              }),
              confirmLabel: t('shell:bulk.confirmLock'),
              onConfirm: () =>
                lockable.forEach(({ id }) =>
                  database.weapons.set(id, { lock: true })
                ),
            }),
        },
        {
          key: 'unlock',
          icon: <LockOpenIcon />,
          label: t('shell:bulk.unlock'),
          hint: items(unlockable.length),
          disabled: !unlockable.length,
          onClick: () =>
            confirm({
              title: t('shell:bulk.unlockTitle', {
                items: items(unlockable.length),
              }),
              confirmLabel: t('shell:bulk.confirmUnlock'),
              onConfirm: () =>
                unlockable.forEach(({ id }) =>
                  database.weapons.set(id, { lock: false })
                ),
            }),
        },
        {
          key: 'delete',
          icon: <DeleteIcon />,
          label: t('shell:bulk.deleteFree'),
          hint: items(deletable.length),
          disabled: !deletable.length,
          danger: true,
          divider: true,
          onClick: askDelete,
        },
      ]}
    />
  )
}
