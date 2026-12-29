import { useDataManagerKeys } from '@genshin-optimizer/common/database-ui'
import { useDatabase } from '@genshin-optimizer/gi/db-ui'
import { useMatch } from 'react-router-dom'

export function useCurrentPage() {
  const match = useMatch({ path: '/:page', end: false })
  const optimizing = useMatch('/teams/:teamId/:characterKey/optimize')
  const page = match?.params.page ?? ''
  if (optimizing) return 'optimize'
  // The guide, scanner and file format pages are chapters of Help.
  return ['guide', 'scanner', 'doc'].includes(page) ? 'help' : page
}

export function useInventoryCounts() {
  const database = useDatabase()
  return {
    arts: useDataManagerKeys(database.arts).length,
    weapons: useDataManagerKeys(database.weapons).length,
    chars: useDataManagerKeys(database.chars).length,
    teams: useDataManagerKeys(database.teams).length,
  }
}
