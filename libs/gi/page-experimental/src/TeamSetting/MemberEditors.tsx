import { ImgIcon, NumberInputLazy, tokens } from '@genshin-optimizer/common/ui'
import { clamp, range } from '@genshin-optimizer/common/util'
import type { AscensionKey } from '@genshin-optimizer/gi/consts'
import {
  allRefinementKeys,
  allTravelerKeys,
  ascensionMaxLevel,
  ascensionMaxLevelLow,
  charKeyToLocCharKey,
  charMaxLevel,
  maxLevel,
  maxLevelLow,
  milestoneLevels,
  milestoneLevelsLow,
  talentLimits,
} from '@genshin-optimizer/gi/consts'
import type { LoadoutDatum } from '@genshin-optimizer/gi/db'
import {
  CharacterContext,
  useBuildTc,
  useDatabase,
  useDBMeta,
} from '@genshin-optimizer/gi/db-ui'
import type { ICharacter, IWeapon } from '@genshin-optimizer/gi/good'
import { getCharSheet } from '@genshin-optimizer/gi/sheets'
import { getCharStat, weaponHasRefinement } from '@genshin-optimizer/gi/stats'
import type {
  CharacterCardPart,
  WeaponCardPart,
} from '@genshin-optimizer/gi/ui'
import {
  AscendedLegend,
  BuildEditContext,
  CharacterCardHeader,
  CharacterCardHeaderContent,
  DataContext,
  LevelText,
  talentIconSx,
  WeaponFullCardObj,
  WeaponSelectionModal,
  WeaponSwapCard,
  WeaponSwapModal,
} from '@genshin-optimizer/gi/ui'
import type { NumNode } from '@genshin-optimizer/gi/wr'
import { input } from '@genshin-optimizer/gi/wr'
import { Box, ButtonBase, Popover, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { Suspense, useContext, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

type Opened<Part> = { part: Part; anchor: HTMLElement }
type LevelAsc = { level: number; ascension: AscensionKey }

/** Portrait, level, constellation and talents. The last three can be changed. */
export function MemberHeader({
  loadoutDatum,
  children,
}: {
  loadoutDatum: LoadoutDatum
  /** Another look. It gets what opens the editor of a part. */
  children?: (
    edit: (part: CharacterCardPart, anchor: HTMLElement) => void
  ) => ReactNode
}) {
  const { t } = useTranslation('page_team')
  const database = useDatabase()
  const { gender } = useDBMeta()
  const { data } = useContext(DataContext)
  const { character: baseCharacter } = useContext(CharacterContext)
  const { key: characterKey } = baseCharacter
  const { buildType, buildTcId } = loadoutDatum
  const buildTc = useBuildTc(buildTcId)
  // A theorycraft build can have its own level, constellation and talents
  const override = buildType === 'tc' ? buildTc?.character : undefined
  const { level, ascension, constellation, talent } = override ?? baseCharacter

  const [opened, setOpened] = useState<Opened<CharacterCardPart>>()
  const close = () => setOpened(undefined)

  const setCharacter = (
    change: Partial<Omit<ICharacter, 'key'>>,
    allElements = false
  ) => {
    if (override)
      database.buildTcs.set(buildTcId, (build) => {
        if (build.character) build.character = { ...build.character, ...change }
      })
    // The Traveler has one level for all elements
    else if (allElements && allTravelerKeys.some((k) => k === characterKey))
      allTravelerKeys.forEach((k) => database.chars.set(k, change))
    else database.chars.set(characterKey, change)
  }

  const part = opened?.part
  const boost =
    part === 'auto' || part === 'skill' || part === 'burst'
      ? data.get(input.total[`${part}Boost`] as NumNode).value
      : 0

  return (
    <>
      {children ? (
        children((part, anchor) => setOpened({ part, anchor }))
      ) : (
        <CharacterCardHeader characterKey={characterKey}>
          <CharacterCardHeaderContent
            characterKey={characterKey}
            tcOverride={!!override}
            onEdit={(part, anchor) => setOpened({ part, anchor })}
          />
        </CharacterCardHeader>
      )}
      <EditPopover
        opened={opened}
        onClose={close}
        icon={
          (part === 'auto' || part === 'skill' || part === 'burst') && (
            <ImgIcon
              src={getCharSheet(characterKey, gender).getTalentOfKey(part)?.img}
              sx={talentIconSx}
              size={1.75}
            />
          )
        }
      >
        {part === 'level' && (
          <LevelPicker
            level={level}
            ascension={ascension}
            onChange={(change) => setCharacter(change, true)}
            onClose={close}
            kind="character"
          />
        )}
        {part === 'constellation' && (
          <Choices
            columns={7}
            options={range(0, 6).map((c) => ({
              key: c,
              text: `C${c}`,
              selected: c === constellation,
              onClick: () => setCharacter({ constellation: c }),
            }))}
            onClose={close}
          />
        )}
        {(part === 'auto' || part === 'skill' || part === 'burst') && (
          <>
            <Choices
              columns={5}
              options={range(1, talentLimits[ascension]).map((lv) => ({
                key: lv,
                text: `${lv + boost}`,
                selected: lv === talent[part],
                onClick: () =>
                  setCharacter({ talent: { ...talent, [part]: lv } }),
              }))}
              onClose={close}
            />
            {!!boost && <Note>{t('cardEdit.boost', { boost })}</Note>}
            {ascension < 6 && (
              <Note>
                {t('cardEdit.limit', { max: talentLimits[ascension] })}
              </Note>
            )}
          </>
        )}
      </EditPopover>
    </>
  )
}

/** The weapon in use. A click swaps it, its level and refinement can be changed. */
export function MemberWeapon({
  loadoutDatum,
  children,
}: {
  loadoutDatum: LoadoutDatum
  /** Another look. Without a weapon, there is only one to choose. */
  children?: (
    weapon: IWeapon | undefined,
    edit: (part: WeaponCardPart, anchor: HTMLElement) => void
  ) => ReactNode
}) {
  const database = useDatabase()
  const { data } = useContext(DataContext)
  const {
    character: { key: characterKey },
  } = useContext(CharacterContext)
  const { buildType, buildId, buildTcId } = loadoutDatum
  const isTc = buildType === 'tc'
  const weaponTypeKey = getCharStat(characterKey).weaponType

  const [opened, setOpened] = useState<Opened<WeaponCardPart>>()
  const close = () => setOpened(undefined)

  // `data` is renewed with every change of the weapon
  const weapon = useMemo(() => {
    if (!data) return undefined
    const weapon = database.teams.getLoadoutWeapon(loadoutDatum)
    return weapon.id ? weapon : undefined // no id: empty weapon slot
  }, [database, data, loadoutDatum])

  const setWeapon = (change: Partial<IWeapon>) => {
    if (isTc)
      database.buildTcs.set(buildTcId, (build) => {
        build.weapon = { ...build.weapon, ...change }
      })
    else if (weapon) database.weapons.set(weapon.id, change)
  }
  const swapTo = (weaponId: string) => {
    if (buildType === 'real') database.builds.set(buildId, { weaponId })
    else
      database.weapons.set(weaponId, {
        location: charKeyToLocCharKey(characterKey),
      })
  }

  const part = opened?.part
  const swapping = part === 'weapon'
  return (
    <BuildEditContext.Provider
      value={buildType === 'real' ? buildId : 'equipped'}
    >
      {children ? (
        children(weapon, (part, anchor) => setOpened({ part, anchor }))
      ) : weapon ? (
        <WeaponFullCardObj
          weapon={weapon}
          bgt="light"
          onEdit={(part, anchor) => setOpened({ part, anchor })}
        />
      ) : (
        <WeaponSwapCard
          weaponId=""
          weaponTypeKey={weaponTypeKey}
          onChangeId={swapTo}
        />
      )}
      {(weapon || children) && swapping && (
        <Suspense fallback={null}>
          {isTc && weapon ? (
            <WeaponSelectionModal
              ascension={weapon.ascension}
              show
              onHide={close}
              onSelect={(key) => setWeapon({ key })}
              weaponTypeFilter={weaponTypeKey}
            />
          ) : (
            <WeaponSwapModal
              weaponId={weapon?.id ?? ''}
              weaponTypeKey={weaponTypeKey}
              onChangeId={swapTo}
              show
              onClose={close}
            />
          )}
        </Suspense>
      )}
      {weapon && (
        <EditPopover opened={swapping ? undefined : opened} onClose={close}>
          {part === 'weaponLevel' && (
            <LevelPicker
              level={weapon.level}
              ascension={weapon.ascension}
              onChange={setWeapon}
              onClose={close}
              kind={weaponHasRefinement(weapon.key) ? 'weapon' : 'lowWeapon'}
            />
          )}
          {part === 'refinement' && (
            <Choices
              columns={5}
              options={allRefinementKeys.map((r) => ({
                key: r,
                text: `R${r}`,
                selected: r === weapon.refinement,
                onClick: () => setWeapon({ refinement: r }),
              }))}
              onClose={close}
            />
          )}
        </EditPopover>
      )}
    </BuildEditContext.Provider>
  )
}

function EditPopover({
  opened,
  onClose,
  icon,
  children,
}: {
  opened?: Opened<CharacterCardPart | WeaponCardPart>
  onClose: () => void
  icon?: ReactNode
  children: ReactNode
}) {
  const { t } = useTranslation('page_team')
  const title = opened && t(`cardEdit.${opened.part}`)
  return (
    <Popover
      open={!!opened}
      anchorEl={opened?.anchor}
      onClose={onClose}
      // The content goes with the part that was open, so don't fade it out
      transitionDuration={{ enter: 150, exit: 0 }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-label': title,
          sx: {
            mt: 0.75,
            p: 1.5,
            width: 320,
            maxWidth: 'calc(100vw - 32px)',
            border: `1px solid ${tokens.lineStrong}`,
            boxShadow: tokens.shadowStrong,
          },
        },
      }}
    >
      <Typography
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontWeight: 650,
          mb: 1,
        }}
      >
        {icon}
        {title}
      </Typography>
      {children}
    </Popover>
  )
}

function Note({ children }: { children: ReactNode }) {
  return (
    <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
      {children}
    </Typography>
  )
}

function Choices({
  columns,
  options,
  onClose,
}: {
  columns: number
  options: {
    key: string | number
    text: ReactNode
    selected: boolean
    onClick: () => void
  }[]
  onClose: () => void
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gap: 0.5,
      }}
    >
      {options.map(({ key, text, selected, onClick }) => (
        <ButtonBase
          key={key}
          aria-pressed={selected}
          onClick={() => {
            if (!selected) onClick()
            onClose()
          }}
          sx={{
            minHeight: 38,
            borderRadius: 1,
            fontWeight: 600,
            bgcolor: selected ? 'accent.main' : tokens.tint,
            color: selected ? 'accent.contrastText' : 'text.primary',
            '&:hover, &:focus-visible': {
              boxShadow: (theme) =>
                `inset 0 0 0 2px ${theme.palette.accent.main}`,
            },
          }}
        >
          {text}
        </ButtonBase>
      ))}
    </Box>
  )
}

function LevelPicker({
  level,
  ascension,
  onChange,
  onClose,
  kind,
}: LevelAsc & {
  onChange: (change: LevelAsc) => void
  onClose: () => void
  kind: 'character' | 'weapon' | 'lowWeapon'
}) {
  const { t } = useTranslation('page_team')
  const low = kind === 'lowWeapon'
  const max = low ? maxLevelLow : kind === 'weapon' ? maxLevel : charMaxLevel
  const maxLevels: readonly number[] = low
    ? ascensionMaxLevelLow
    : ascensionMaxLevel
  const milestones: (readonly [number, AscensionKey])[] = [
    ...(kind === 'character'
      ? ([
          [100, 6],
          [95, 6],
        ] as const)
      : []),
    ...(low ? milestoneLevelsLow : milestoneLevels),
  ]
  return (
    <>
      <NumberInputLazy
        fullWidth
        size="small"
        type="number"
        label={t('cardEdit.exact')}
        value={level}
        onChange={(value) => {
          const newLevel = clamp(value, 1, max)
          if (newLevel === level) return
          const asc = maxLevels.findIndex((maxLv) => newLevel <= maxLv)
          onChange({
            level: newLevel,
            ascension: (asc < 0 ? 6 : asc) as AscensionKey,
          })
        }}
        slotProps={{ htmlInput: { min: 1, max } }}
        sx={{ my: 1 }}
      />
      <Choices
        columns={4}
        options={milestones.map(([lv, asc]) => ({
          key: `${lv}/${asc}`,
          text: <LevelText level={lv} ascension={asc} plain />,
          selected: lv === level && asc === ascension,
          onClick: () => onChange({ level: lv, ascension: asc }),
        }))}
        onClose={onClose}
      />
      <AscendedLegend />
    </>
  )
}
