import { SandboxStorage } from '@genshin-optimizer/common/database'
import { ArtCharDatabase } from '@genshin-optimizer/gi/db'
import type { IArtifact } from '@genshin-optimizer/gi/good'
import { addSingle, keepBoth } from './single'

const artifact: IArtifact = {
  setKey: 'GladiatorsFinale',
  slotKey: 'flower',
  rarity: 5,
  level: 0,
  mainStatKey: 'hp',
  lock: false,
  location: '',
  substats: [
    { key: 'critRate_', value: 3.9 },
    { key: 'critDMG_', value: 7.8 },
    { key: 'atk', value: 19 },
    { key: 'def', value: 23 },
  ],
}
const leveled: IArtifact = {
  ...artifact,
  level: 4,
  substats: [{ key: 'critRate_', value: 7.8 }, ...artifact.substats.slice(1)],
}
const start = () => new ArtCharDatabase(1, new SandboxStorage())

describe('Adding a single artifact', () => {
  it('adds a new one', () => {
    const database = start()
    const { how, id } = addSingle(database, artifact)
    expect(how).toBe('added')
    expect(database.arts.get(id)?.substats).toHaveLength(4)
  })
  it('does not double it, and keeps who wears it', () => {
    const database = start()
    const id = database.arts.new({ ...artifact, location: 'Furina' })
    const kept = addSingle(database, { ...artifact, lock: true })
    expect(kept).toMatchObject({ how: 'same', id })
    expect(database.arts.keys).toEqual([id])
    expect(database.arts.get(id)).toMatchObject({
      location: 'Furina',
      lock: true,
    })
  })
  it('updates one that was leveled up, unless it is another one', () => {
    const database = start()
    const id = database.arts.new(artifact)
    const kept = addSingle(database, leveled)
    expect(kept).toMatchObject({ how: 'upgraded', id, before: { level: 0 } })
    expect(database.arts.get(id)?.level).toBe(4)

    const both = keepBoth(database, kept)
    expect(both.id).not.toBe(id)
    expect(database.arts.get(id)?.level).toBe(0)
    expect(database.arts.get(id)?.substats[0].value).toBe(3.9)
    expect(database.arts.get(both.id)?.level).toBe(4)
  })
})
