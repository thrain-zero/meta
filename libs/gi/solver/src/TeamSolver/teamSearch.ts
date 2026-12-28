import type {
  ArtifactSetKey,
  ArtifactSlotKey,
} from '@genshin-optimizer/gi/consts'
import { allArtifactSlotKeys } from '@genshin-optimizer/gi/consts'
import type { ArtSetExclusion } from '@genshin-optimizer/gi/db'

/** An artifact as one member would wear it */
export interface Piece {
  id: string
  set: ArtifactSetKey
  /** The stats that matter: place in the list of stats, and how much */
  stats: [stat: number, value: number][]
}
export interface SearchMember {
  /** What this member may wear */
  pieces: Record<ArtifactSlotKey, Piece[]>
  exclusion: ArtSetExclusion
  /** Builds with empty slots are fine */
  allowPartial: boolean
}
/** Artifact id by member and slot. undefined: nothing. */
export type Assignment = (string | undefined)[][]

export interface SearchProblem {
  members: SearchMember[]
  statCount: number
  /** The higher, the better. Differences of 0.01 are about 1%. */
  evaluate: (stats: number[]) => number
  start: Assignment
  random?: () => number
}

const slotCount = allArtifactSlotKeys.length
/** A set that doesn't fit has to weigh more than any damage */
const setPenalty = 0.8
const emptyPenalty = 0.3
/** Between equals, everybody keeps what they have */
const keepBonus = 1e-7

/**
 * Hands out artifacts to a team, every artifact to one member at most.
 *
 * Trying everything is out of the question: with 50 artifacts per slot, a team
 * has more than 10^30 ways to wear them. This starts from the current gear and
 * makes random changes: other artifacts, swaps between members, other sets. At
 * first it also accepts changes for the worse, later only better ones, and
 * then it starts over from the best one so far (simulated annealing).
 */
export class TeamSearch {
  private random: () => number
  private members: {
    pieces: Piece[][]
    index: Map<string, number>[]
    /** Better ones first, to try them more often */
    order: number[][]
    allowed: (count: number, set: ArtifactSetKey | 'rainbow') => number
    allowPartial: boolean
    sets: { set: ArtifactSetKey; bySlot: number[][] }[]
  }[]
  private stats: number[]
  private worn: number[][]
  private owner: Map<string, number>[]
  private startIds: Assignment
  private current = 0

  best: { value: number; assignment: Assignment }
  tested = 0

  constructor(private problem: SearchProblem) {
    this.random = problem.random ?? Math.random
    this.startIds = problem.start
    this.members = problem.members.map(
      ({ pieces, exclusion, allowPartial }) => {
        const bySlot = allArtifactSlotKeys.map((slot) => pieces[slot])
        const sets = new Map<ArtifactSetKey, number[][]>()
        bySlot.forEach((pieces, slot) =>
          pieces.forEach(({ set }, i) => {
            const list = sets.get(set) ?? bySlot.map(() => [])
            list[slot].push(i)
            sets.set(set, list)
          })
        )
        return {
          pieces: bySlot,
          index: bySlot.map(
            (pieces) => new Map(pieces.map(({ id }, i) => [id, i]))
          ),
          order: bySlot.map((pieces) => pieces.map((_, i) => i)),
          allowed: distanceToAllowed(exclusion),
          allowPartial,
          sets: [...sets]
            .filter(([, slots]) => slots.filter((s) => s.length).length >= 2)
            .map(([set, bySlot]) => ({ set, bySlot })),
        }
      }
    )
    this.stats = []
    this.worn = []
    this.owner = []
    this.load(problem.start)
    this.best = { value: this.current, assignment: this.assignment() }
    this.sortPieces()
  }

  /** Whether the sets of the best one are the ones that were asked for */
  membersWithWrongSets(): number[] {
    this.load(this.best.assignment)
    return this.members.flatMap((_, m) => (this.wrongSets(m) ? [m] : []))
  }

  run(milliseconds: number, onProgress?: () => void) {
    const start = performance.now()
    const time = () => (performance.now() - start) / milliseconds
    let lastReport = 0
    for (let round = 0; ; round++) {
      // Later rounds only shake up the best one a bit
      const hot = round ? 0.02 + 0.06 * this.random() : 0.15
      const steps = 40_000
      this.load(this.best.assignment)
      for (let step = 0; step < steps; step++) {
        this.step(hot * (0.002 / hot) ** (step / steps))
        if (step % 1000 === 999) {
          if (time() >= 1) return
          if (onProgress && time() - lastReport > 0.02) {
            lastReport = time()
            onProgress()
          }
          this.load(this.assignment())
        }
      }
      this.climb(() => time() >= 1)
      if (time() >= 1) return
      this.sortPieces()
    }
  }

  private assignment(): Assignment {
    return this.worn.map((slots, m) =>
      slots.map((piece, slot) => this.members[m].pieces[slot][piece]?.id)
    )
  }

  private load(assignment: Assignment) {
    this.stats = Array(this.problem.statCount).fill(0)
    this.owner = allArtifactSlotKeys.map(() => new Map())
    this.worn = this.members.map(() => Array(slotCount).fill(-1))
    assignment.forEach((slots, m) =>
      slots.forEach((id, slot) => {
        if (!id || this.owner[slot].has(id)) return
        const piece = this.members[m].index[slot].get(id)
        if (piece !== undefined) this.wear(m, slot, piece)
      })
    )
    this.current = this.value()
  }

  private wear(m: number, slot: number, piece: number) {
    const { pieces } = this.members[m]
    const old = pieces[slot][this.worn[m][slot]]
    if (old) {
      for (const [stat, value] of old.stats) this.stats[stat] -= value
      this.owner[slot].delete(old.id)
    }
    this.worn[m][slot] = piece
    const next = pieces[slot][piece]
    if (next) {
      for (const [stat, value] of next.stats) this.stats[stat] += value
      this.owner[slot].set(next.id, m)
    }
  }

  /** Puts on an artifact. Whoever has it gets the old one, if they may. */
  private take(m: number, slot: number, piece: number, undo: Undo) {
    const { id } = this.members[m].pieces[slot][piece]
    const other = this.owner[slot].get(id)
    if (other === m) return
    const oldPiece = this.worn[m][slot]
    undo.push([m, slot, oldPiece])
    if (other !== undefined) {
      undo.push([other, slot, this.worn[other][slot]])
      this.wear(other, slot, -1)
    }
    this.wear(m, slot, piece)
    if (other !== undefined && oldPiece >= 0) {
      const old = this.members[m].pieces[slot][oldPiece].id
      this.wear(other, slot, this.members[other].index[slot].get(old) ?? -1)
    }
  }
  /** Every slot is in one change at most, so the order doesn't matter */
  private undo(changes: Undo) {
    for (const [m, slot] of changes) this.wear(m, slot, -1)
    for (const [m, slot, piece] of changes) this.wear(m, slot, piece)
  }

  private wrongSets(m: number): number {
    const { pieces, allowed } = this.members[m]
    const counts = new Map<ArtifactSetKey, number>()
    this.worn[m].forEach((piece, slot) => {
      const set = pieces[slot][piece]?.set
      if (set) counts.set(set, (counts.get(set) ?? 0) + 1)
    })
    let wrong = 0
    let rainbow = 0
    for (const [set, count] of counts) {
      if (count === 1) rainbow++
      wrong += allowed(count, set)
    }
    return wrong + allowed(rainbow, 'rainbow')
  }

  private value(): number {
    this.tested++
    let value = this.problem.evaluate(this.stats)
    this.members.forEach(({ pieces, allowPartial }, m) => {
      value -= setPenalty * this.wrongSets(m)
      this.worn[m].forEach((piece, slot) => {
        if (piece < 0) {
          if (!allowPartial && pieces[slot].length) value -= emptyPenalty
        } else if (pieces[slot][piece].id === this.startIds[m]?.[slot])
          value += keepBonus
      })
    })
    return value
  }

  private pick(length: number) {
    return Math.floor(this.random() * length)
  }
  private step(temperature: number) {
    const undo: Undo = []
    const m = this.pick(this.members.length)
    const { order, sets, pieces } = this.members[m]
    const kind = this.random()
    // Better ones more often
    const good = (slot: number) =>
      order[slot][Math.floor(order[slot].length * this.random() ** 2)]
    if (kind < 0.85 || !sets.length) {
      const slots = kind < 0.6 ? 1 : 2
      const first = this.pick(slotCount)
      for (let i = 0; i < slots; i++) {
        const slot = i
          ? (first + 1 + this.pick(slotCount - 1)) % slotCount
          : first
        if (pieces[slot].length) this.take(m, slot, good(slot), undo)
      }
    } else if (kind < 0.95) {
      // Swap a slot with another member
      const slot = this.pick(slotCount)
      const other = this.pick(this.members.length)
      const id = this.members[other].pieces[slot][this.worn[other][slot]]?.id
      const piece = id ? this.members[m].index[slot].get(id) : undefined
      if (piece !== undefined) this.take(m, slot, piece, undo)
    } else {
      // A few pieces of one set at once
      const { bySlot } = sets[this.pick(sets.length)]
      const count = this.random() < 0.5 ? 2 : 4
      let left = count
      const first = this.pick(slotCount)
      for (let i = 0; i < slotCount && left; i++) {
        const slot = (first + i) % slotCount
        const list = bySlot[slot]
        if (!list.length) continue
        this.take(m, slot, list[this.pick(list.length)], undo)
        left--
      }
    }
    if (!undo.length) return
    this.judge(undo, temperature)
  }
  /** Keeps the change or takes it back */
  private judge(undo: Undo, temperature: number): boolean {
    const value = this.value()
    const gain = value - this.current
    if (
      gain > 0 ||
      (temperature && this.random() < Math.exp(gain / temperature))
    ) {
      this.current = value
      if (value > this.best.value + 1e-9)
        this.best = { value, assignment: this.assignment() }
      return true
    }
    this.undo(undo)
    return false
  }

  /** Every change of one artifact, and of two for the better ones */
  private climb(stop: () => boolean) {
    this.load(this.best.assignment)
    const pairs = 25
    for (let better = true; better; ) {
      better = false
      for (let m = 0; m < this.members.length; m++) {
        const { order } = this.members[m]
        for (let a = 0; a < slotCount; a++)
          for (const piece of order[a]) {
            const undo: Undo = []
            this.take(m, a, piece, undo)
            if (undo.length && this.judge(undo, 0)) better = true
          }
        for (let a = 0; a < slotCount; a++)
          for (let b = a + 1; b < slotCount; b++)
            for (const first of order[a].slice(0, pairs)) {
              if (stop()) return
              for (const second of order[b].slice(0, pairs)) {
                const undo: Undo = []
                this.take(m, a, first, undo)
                this.take(m, b, second, undo)
                if (undo.length && this.judge(undo, 0)) better = true
              }
            }
      }
    }
  }

  /** Ranks the artifacts by what they would do in the best one so far */
  private sortPieces() {
    this.load(this.best.assignment)
    this.members.forEach(({ pieces, order }, m) =>
      pieces.forEach((list, slot) => {
        const values = list.map((_, piece) => {
          const undo: Undo = []
          this.take(m, slot, piece, undo)
          const value = undo.length ? this.value() : this.current
          this.undo(undo)
          return value
        })
        order[slot] = list
          .map((_, i) => i)
          .sort((a, b) => values[b] - values[a])
      })
    )
    this.load(this.best.assignment)
  }
}
type Undo = [member: number, slot: number, piece: number][]

/** How many artifacts have to change until this many of a set are allowed */
function distanceToAllowed(exclusion: ArtSetExclusion) {
  const table = (excluded: (2 | 4)[] | undefined) =>
    Array.from({ length: slotCount + 1 }, (_, count) => {
      const fits = (n: number) => n < 2 || !excluded?.includes(n >= 4 ? 4 : 2)
      for (let distance = 0; ; distance++)
        if (
          fits(count - distance) ||
          (count + distance <= slotCount && fits(count + distance))
        )
          return distance
    })
  const free = table(undefined)
  const tables = Object.fromEntries(
    Object.entries(exclusion).map(([set, excluded]) => [set, table(excluded)])
  )
  return (count: number, set: ArtifactSetKey | 'rainbow') =>
    (tables[set] ?? free)[count]
}
