import type { TypedMove } from '../combos/notation'

/** Moves in a row that are done several times, such as 3[N2 C] */
export interface MoveGroup {
  moves: TypedMove[]
  times: number
}
const same = (a: TypedMove, b: TypedMove) =>
  a.key === b.key &&
  a.hits === b.hits &&
  a.spins === b.spins &&
  a.final === b.final &&
  a.weight === b.weight

/** Dashes only cancel an animation, so beginners don't have to read them */
export function groupMoves(all: TypedMove[]): MoveGroup[] {
  const attacks = all.filter(({ key }) => key !== 'D')
  const moves = attacks.length ? attacks : all
  const groups: MoveGroup[] = []
  let at = 0
  while (at < moves.length) {
    let best: MoveGroup = { moves: [moves[at]], times: 1 }
    for (let length = 1; length <= 4; length++) {
      let times = 1
      while (
        moves.slice(at, at + length).every((move, i) => {
          const next = moves[at + times * length + i]
          return next && same(move, next)
        })
      )
        times++
      if (times > 1 && times * length > best.times * best.moves.length)
        best = { moves: moves.slice(at, at + length), times }
    }
    groups.push(best)
    at += best.moves.length * best.times
  }
  return groups
}
