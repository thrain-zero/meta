import type { ArtCharDatabase, ICachedArtifact } from '@genshin-optimizer/gi/db'
import type { IArtifact } from '@genshin-optimizer/gi/good'

/** What became of an artifact the player added by itself */
export type Kept = {
  how: 'added' | 'same' | 'upgraded'
  id: string
  item: IArtifact
  /** What it was like before it was leveled up in the game */
  before?: ICachedArtifact
}

/** Adds an artifact. One that is there already is updated, not doubled. */
export function addSingle({ arts }: ArtCharDatabase, item: IArtifact): Kept {
  const { duplicated, upgraded } = arts.findDups(item)
  const worn = (a: ICachedArtifact) =>
    !!item.location && a.location === item.location
  const same = duplicated.find(worn) ?? duplicated[0]
  const before = upgraded.find(worn) ?? (same ? undefined : upgraded[0])
  if (before) {
    arts.set(before.id, {
      totalRolls: undefined, // Counted anew
      ...item,
      location: item.location || before.location,
    })
    return { how: 'upgraded', id: before.id, item, before }
  }
  if (!same) return { how: 'added', id: arts.new(item), item }
  arts.set(same.id, {
    lock: item.lock,
    location: item.location || same.location,
  })
  return { how: 'same', id: same.id, item }
}

/** For when the one that was updated turns out to be another artifact */
export function keepBoth({ arts }: ArtCharDatabase, kept: Kept): Kept {
  const { item, before } = kept
  if (!before) return kept
  arts.set(before.id, before)
  return { how: 'added', id: arts.new(item), item }
}
