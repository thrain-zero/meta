import {
  GroupsIcon,
  HomeIcon,
  ScienceIcon,
  TrendingUpIcon,
} from '@genshin-optimizer/common/svgicons'
import { MenuSymbol } from '@genshin-optimizer/gi/ui'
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
export const lite: NavItem = {
  value: 'lite',
  to: '/lite',
  i18nKey: 'shell:nav.lite',
  icon: <TrendingUpIcon />,
}
export const optimize: NavItem = {
  value: 'optimize',
  to: '/optimize',
  i18nKey: 'ui:tabs.optimize',
  icon: <MenuSymbol name="optimize" />,
}
export const characters: NavItem = {
  value: 'characters',
  to: '/characters',
  i18nKey: 'ui:tabs.characters',
  icon: <MenuSymbol name="characters" />,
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
  icon: <MenuSymbol name="artifacts" />,
  count: 'arts',
}
export const weapons: NavItem = {
  value: 'weapons',
  to: '/weapons',
  i18nKey: 'ui:tabs.weapons',
  icon: <MenuSymbol name="weapons" />,
  count: 'weapons',
}
export const archive: NavItem = {
  value: 'archive',
  to: '/archive',
  i18nKey: 'ui:tabs.archive',
  icon: <MenuSymbol name="archive" />,
}
export const help: NavItem = {
  value: 'help',
  to: '/help',
  i18nKey: 'shell:nav.help',
  icon: <MenuSymbol name="help" />,
}
export const experimental: NavItem = {
  value: 'experimental',
  to: '/experimental',
  i18nKey: 'shell:nav.experimental',
  icon: <ScienceIcon />,
}

export const allNavItems = [
  home,
  lite,
  teams,
  characters,
  artifacts,
  weapons,
  optimize,
  archive,
  help,
  experimental,
]
export const mobileTabs = [home, lite, teams, characters, artifacts]
