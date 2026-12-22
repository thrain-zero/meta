import { AnvilIcon } from '@genshin-optimizer/common/svgicons'
import { FlowerIcon } from '@genshin-optimizer/gi/svgicons'
import AutoStoriesIcon from '@mui/icons-material/AutoStories'
import BuildIcon from '@mui/icons-material/Build'
import GroupsIcon from '@mui/icons-material/Groups'
import HelpOutlinedIcon from '@mui/icons-material/HelpOutlined'
import HomeIcon from '@mui/icons-material/Home'
import PersonIcon from '@mui/icons-material/Person'
import SettingsIcon from '@mui/icons-material/Settings'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import type { ReactNode } from 'react'

export type NavItem = {
  /** first path segment */
  value: string
  to: string
  i18nKey: string
  icon: ReactNode
  count?: 'arts' | 'weapons' | 'chars' | 'teams'
}

export const home: NavItem = {
  value: '',
  to: '/',
  i18nKey: 'shell:nav.home',
  icon: <HomeIcon />,
}
export const optimize: NavItem = {
  value: 'optimize',
  to: '/optimize',
  i18nKey: 'ui:tabs.optimize',
  icon: <TrendingUpIcon />,
}
export const characters: NavItem = {
  value: 'characters',
  to: '/characters',
  i18nKey: 'ui:tabs.characters',
  icon: <PersonIcon />,
  count: 'chars',
}
export const teams: NavItem = {
  value: 'teams',
  to: '/teams',
  i18nKey: 'ui:tabs.teams',
  icon: <GroupsIcon />,
  count: 'teams',
}
export const artifacts: NavItem = {
  value: 'artifacts',
  to: '/artifacts',
  i18nKey: 'ui:tabs.artifacts',
  icon: <FlowerIcon />,
  count: 'arts',
}
export const weapons: NavItem = {
  value: 'weapons',
  to: '/weapons',
  i18nKey: 'ui:tabs.weapons',
  icon: <AnvilIcon />,
  count: 'weapons',
}
export const archive: NavItem = {
  value: 'archive',
  to: '/archive',
  i18nKey: 'ui:tabs.archive',
  icon: <AutoStoriesIcon />,
}
export const tools: NavItem = {
  value: 'tools',
  to: '/tools',
  i18nKey: 'ui:tabs.tools',
  icon: <BuildIcon />,
}
export const help: NavItem = {
  value: 'help',
  to: '/help',
  i18nKey: 'shell:nav.help',
  icon: <HelpOutlinedIcon />,
}
export const settings: NavItem = {
  value: 'setting',
  to: '/setting',
  i18nKey: 'shell:nav.data',
  icon: <SettingsIcon />,
}

export const navGroups: Array<{ i18nKey?: string; items: NavItem[] }> = [
  { items: [home, optimize] },
  {
    i18nKey: 'shell:nav.inventory',
    items: [characters, artifacts, weapons, teams],
  },
  { i18nKey: 'shell:nav.reference', items: [archive, tools, help] },
]
export const allNavItems = [
  ...navGroups.flatMap(({ items }) => items),
  settings,
]
export const mobileTabs = [home, optimize, characters, artifacts]
