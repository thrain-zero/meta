import { Route, Routes } from 'react-router-dom'

export { Guide } from './Guide'

import { Team } from './Team'
import { TeamList } from './TeamList'

/** A copy of the Teams pages to try new things in. See the README. */
export default function PageExperimental() {
  return (
    <Routes>
      <Route index element={<TeamList />} />
      <Route path=":teamId/*" element={<Team />} />
    </Routes>
  )
}
