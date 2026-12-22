import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { ActionMenu, type useConfirm } from '@genshin-optimizer/gi/ui'
import DeleteIcon from '@mui/icons-material/Delete'
import DifferenceIcon from '@mui/icons-material/Difference'
import LockIcon from '@mui/icons-material/Lock'
import LockOpenIcon from '@mui/icons-material/LockOpen'
import PersonOffIcon from '@mui/icons-material/PersonOff'
import { useTranslation } from 'react-i18next'

export function ArtifactBulkMenu({
  artifactIds,
  confirm,
  onShowDuplicates,
}: {
  artifactIds: string[]
  confirm: ReturnType<typeof useConfirm>[0]
  onShowDuplicates: () => void
}) {
  const { t } = useTranslation('shell')
  const database = useDatabase()
  const arts = artifactIds.flatMap((id) => database.arts.get(id) ?? [])
  const lockable = arts.filter(({ lock }) => !lock)
  const unlockable = arts.filter(({ lock }) => lock)
  const equipped = arts.filter(({ location }) => location)
  const items = (count: number) => t('list.artifacts', { count })

  return (
    <ActionMenu
      label={t('bulk.menu')}
      hint={t('bulk.hint', { items: items(arts.length) })}
      actions={[
        {
          key: 'lock',
          icon: <LockIcon />,
          label: t('bulk.lock'),
          hint: items(lockable.length),
          disabled: !lockable.length,
          onClick: () =>
            confirm({
              title: t('bulk.lockTitle', { items: items(lockable.length) }),
              confirmLabel: t('bulk.confirmLock'),
              onConfirm: () =>
                lockable.forEach(({ id }) =>
                  database.arts.set(id, { lock: true })
                ),
            }),
        },
        {
          key: 'unlock',
          icon: <LockOpenIcon />,
          label: t('bulk.unlock'),
          hint: items(unlockable.length),
          disabled: !unlockable.length,
          onClick: () =>
            confirm({
              title: t('bulk.unlockTitle', {
                items: items(unlockable.length),
              }),
              confirmLabel: t('bulk.confirmUnlock'),
              onConfirm: () =>
                unlockable.forEach(({ id }) =>
                  database.arts.set(id, { lock: false })
                ),
            }),
        },
        {
          key: 'unequip',
          icon: <PersonOffIcon />,
          label: t('bulk.unequip'),
          hint: items(equipped.length),
          disabled: !equipped.length,
          onClick: () =>
            confirm({
              title: t('bulk.unequipTitle', { items: items(equipped.length) }),
              body: t('bulk.unequipBody'),
              confirmLabel: t('bulk.confirmUnequip'),
              onConfirm: () =>
                equipped.forEach(({ id }) =>
                  database.arts.set(id, { location: '' })
                ),
            }),
        },
        {
          key: 'duplicates',
          icon: <DifferenceIcon />,
          label: t('artifacts.duplicates'),
          divider: true,
          onClick: onShowDuplicates,
        },
        {
          key: 'delete',
          icon: <DeleteIcon />,
          label: t('bulk.delete'),
          hint: items(lockable.length),
          disabled: !lockable.length,
          danger: true,
          divider: true,
          onClick: () =>
            confirm({
              title: t('bulk.deleteTitle', { items: items(lockable.length) }),
              body: t('bulk.deleteBody'),
              confirmLabel: t('bulk.confirmDelete'),
              danger: true,
              onConfirm: () =>
                lockable.forEach(({ id }) => database.arts.remove(id)),
            }),
        },
      ]}
    />
  )
}
