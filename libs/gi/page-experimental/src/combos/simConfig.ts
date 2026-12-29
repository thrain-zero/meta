import type { CharacterKey, WeaponTypeKey } from '@genshin-optimizer/gi/consts'
import { getCharEle, getCharStat } from '@genshin-optimizer/gi/stats'
import type { TypedMove, TypedTurn } from './notation'

/**
 * Writes a typed combo in the language of the simulator (see `gcsim/README.md`)
 * that counts how often the team's elements react.
 */

/** Names the simulator has for the characters it knows */
const simNames: Partial<Record<CharacterKey, string>> = {
  Aino: 'aino',
  Albedo: 'albedo',
  Alhaitham: 'alhaitham',
  Aloy: 'aloy',
  Alyosha: 'alyosha',
  Amber: 'amber',
  Anastasya: 'anastasya',
  AratakiItto: 'itto',
  Arlecchino: 'arlecchino',
  Baizhu: 'baizhu',
  Barbara: 'barbara',
  Beidou: 'beidou',
  Bennett: 'bennett',
  Candace: 'candace',
  Charlotte: 'charlotte',
  Chasca: 'chasca',
  Chevreuse: 'chevreuse',
  Chiori: 'chiori',
  Chongyun: 'chongyun',
  Citlali: 'citlali',
  Clorinde: 'clorinde',
  Collei: 'collei',
  Columbina: 'columbina',
  Cyno: 'cyno',
  Dahlia: 'dahlia',
  Danica: 'danica',
  Dehya: 'dehya',
  Diluc: 'diluc',
  Diona: 'diona',
  Dori: 'dori',
  Durin: 'durin',
  Emilie: 'emilie',
  Escoffier: 'escoffier',
  Eula: 'eula',
  Faruzan: 'faruzan',
  Fischl: 'fischl',
  Flins: 'flins',
  Freminet: 'freminet',
  Furina: 'furina',
  Gaming: 'gaming',
  Ganyu: 'ganyu',
  Gorou: 'gorou',
  HuTao: 'hutao',
  Iansan: 'iansan',
  Ifa: 'ifa',
  Illuga: 'illuga',
  Ineffa: 'ineffa',
  Jahoda: 'jahoda',
  Jean: 'jean',
  Kachina: 'kachina',
  KaedeharaKazuha: 'kazuha',
  Kaeya: 'kaeya',
  KamisatoAyaka: 'ayaka',
  KamisatoAyato: 'ayato',
  Kaveh: 'kaveh',
  Keqing: 'keqing',
  Kinich: 'kinich',
  Kirara: 'kirara',
  Klee: 'klee',
  KujouSara: 'sara',
  KukiShinobu: 'kuki',
  LanYan: 'lanyan',
  Lauma: 'lauma',
  Layla: 'layla',
  Linnea: 'linnea',
  Lisa: 'lisa',
  Lohen: 'lohen',
  Lynette: 'lynette',
  Lyney: 'lyney',
  Mavuika: 'mavuika',
  Mika: 'mika',
  Mitya: 'mitya',
  Mona: 'mona',
  Mualani: 'mualani',
  Nahida: 'nahida',
  Navia: 'navia',
  Nefer: 'nefer',
  Neuvillette: 'neuvillette',
  Nicole: 'nicole',
  Nilou: 'nilou',
  Ningguang: 'ningguang',
  Noelle: 'noelle',
  Odette: 'odette',
  Ororon: 'ororon',
  Prune: 'prune',
  Qiqi: 'qiqi',
  RaidenShogun: 'raiden',
  Razor: 'razor',
  Rosaria: 'rosaria',
  SangonomiyaKokomi: 'kokomi',
  Sandrone: 'sandrone',
  Sayu: 'sayu',
  Sethos: 'sethos',
  Shenhe: 'shenhe',
  ShikanoinHeizou: 'heizou',
  Sigewinne: 'sigewinne',
  Skirk: 'skirk',
  Sucrose: 'sucrose',
  Tartaglia: 'tartaglia',
  Thoma: 'thoma',
  Tighnari: 'tighnari',
  TravelerAnemo: 'aetheranemo',
  TravelerCryo: 'luminecryo',
  TravelerDendro: 'aetherdendro',
  TravelerElectro: 'aetherelectro',
  TravelerGeo: 'aethergeo',
  TravelerHydro: 'aetherhydro',
  TravelerPyro: 'luminepyro',
  Valeriy: 'valeriy',
  Varesa: 'varesa',
  Varka: 'varka',
  Venti: 'venti',
  Vesna: 'vesna',
  Vodyanitsa: 'vodyanitsa',
  Wanderer: 'wanderer',
  Wriothesley: 'wriothesley',
  Xiangling: 'xiangling',
  Xianyun: 'xianyun',
  Xiao: 'xiao',
  Xilonen: 'xilonen',
  Xingqiu: 'xingqiu',
  Xinyan: 'xinyan',
  YaeMiko: 'yaemiko',
  Yanfei: 'yanfei',
  Yaoyao: 'yaoyao',
  Yelan: 'yelan',
  Yoimiya: 'yoimiya',
  YumemizukiMizuki: 'mizuki',
  YunJin: 'yunjin',
  Zhongli: 'zhongli',
  Zibai: 'zibai',
}

const weapons: Record<WeaponTypeKey, string> = {
  sword: 'dullblade',
  claymore: 'wastergreatsword',
  polearm: 'beginnersprotector',
  bow: 'huntersbow',
  catalyst: 'apprenticesnotes',
}

/** Moves that are not simply the action of the same name */
const special: Partial<Record<CharacterKey, Record<string, string>>> = {
  Alyosha: { hE: 'skill[hold=1]' },
  Anastasya: { hE: 'skill[hold=1]' },
  Beidou: { hE: 'skill[counter=2]' },
  Bennett: { hE: 'skill[hold=1]' },
  Candace: { hE: 'skill[hold=1]' },
  Charlotte: { hE: 'skill[hold=90]' },
  Chevreuse: { hE: 'skill[hold=30]' },
  Diona: { hE: 'skill[hold=1]' },
  Eula: { hE: 'skill[hold=1]' },
  Illuga: { hE: 'skill[hold=1]' },
  Jean: { hE: 'skill[hold=60]' },
  Kachina: { hE: 'skill[hold=1]' },
  KaedeharaKazuha: { hE: 'skill[hold=1]' },
  Kirara: { hE: 'skill[hold=100]', shE: 'skill[short_hold=1]' },
  Klee: { E: 'skill[bounce=3]' },
  LanYan: { hE: 'skill[hold=60]' },
  Lauma: { hE: 'skill[hold=1]' },
  Lisa: { hE: 'skill[hold=1]' },
  Lynette: { hE: 'skill[hold=60]' },
  Mavuika: { hE: 'skill[hold=1]' },
  Mika: { hE: 'skill[hold=1]' },
  Mitya: { hE: 'skill[hold=1]' },
  Mona: { hE: 'skill[hold=1]' },
  Nahida: { hE: 'skill[hold=30]' },
  Navia: { hE: 'skill[hold=30]' },
  Razor: { hE: 'skill[hold=1]' },
  Sayu: { hE: 'skill[hold=120]', shE: 'skill[short_hold=1]' },
  Sethos: { A: 'aim[hold=2]' },
  Shenhe: { hE: 'skill[hold=1]' },
  ShikanoinHeizou: { hE: 'skill[hold=1]' },
  Sigewinne: { E: 'skill[hold=2]', hE: 'skill[hold=2]', A: 'aim[hold=2]' },
  Alhaitham: { hE: 'skill[hold=1]' },
  Tighnari: { A: 'aim[hold=2]' },
  TravelerAnemo: { hE: 'skill[hold=1]' },
  TravelerHydro: { hE: 'skill[hold=1, hold_ticks=8]' },
  TravelerPyro: { hE: 'skill[hold=1]' },
  Venti: { hE: 'skill[hold=1]' },
  Yoimiya: { A: 'aim[hold=4]' },
  YunJin: { hE: 'skill[hold=2]' },
  Zhongli: { hE: 'skill[hold=1]' },
}
/** Actions for the moves that are the same for nearly everyone */
const usual: Record<string, string> = {
  E: 'skill',
  hE: 'skill',
  tE: 'skill',
  shE: 'skill',
  sE: 'skill',
  eE: 'skill',
  Q: 'burst',
  sQ: 'burst',
  rQ: 'burst',
  mQ: 'burst',
  D: 'dash',
  P: 'high_plunge',
  HP: 'high_plunge',
  LP: 'low_plunge',
}

export interface SimMember {
  key: CharacterKey
  constellation: number
}

/** Whether the simulator knows this character */
export const isSimulated = (key: CharacterKey) => !!simNames[key]

/** Nobody has checked how fast these attack against a recording yet */
export const estimatedTimings: ReadonlySet<CharacterKey> = new Set([
  'Anastasya',
  'Danica',
  'Lohen',
  'Mitya',
  'Valeriy',
  'Vesna',
])

/** How often the rotation is repeated. The first one doesn't count. */
export const simRotations = 4

/**
 * The whole combo for the simulator. Moves in brackets, which are done in
 * every other rotation, are done in every other one here as well.
 */
export function simConfig(
  turns: TypedTurn[],
  team: SimMember[],
  seconds: number
): string | undefined {
  const members = team.filter(({ key }) => simNames[key])
  const played = turns.filter(
    ({ character, moves }) =>
      moves.length && members.some(({ key }) => key === character)
  )
  if (!played.length) return undefined
  const first = simNames[played[0].character!]
  const lines = [
    'options swap_delay=12 ignore_burst_energy=true duration=3600;',
    'target lvl=100 resist=0.1 radius=1 pos=0,2.4 hp=1000000000000000;',
  ]
  for (const { key, constellation } of members) {
    const name = simNames[key]
    const weapon = weapons[getCharStat(key).weaponType]
    lines.push(
      `${name} char lvl=90/90 cons=${constellation} talent=9,9,9;`,
      `${name} add weapon="${weapon}" refine=1 lvl=90/90;`
    )
  }
  lines.push(
    `active ${first};`,
    'let r = 0;',
    // The simulator tries other numbers here, see `pauses` in `count.go`
    ...(amplifies(members) ? ['let pause = 0;'] : []),
    `while r < ${simRotations} {`,
    'let start = f();',
    // Ends the attack string of the rotation before
    `${first} walk[rotation=1];`,
    ...played.map(({ character, moves }) =>
      turnActions(character!, moves, amplifies(members)).join('\n')
    ),
    // His stance doesn't end when he starts the next rotation himself
    ...(played[0].character === 'Tartaglia' &&
    played.at(-1)!.character === 'Tartaglia' &&
    played.at(-1)!.moves.filter(({ key }) => key.endsWith('E')).length % 2
      ? ['tartaglia skill;']
      : []),
    `while f() < start + ${Math.round(seconds * 60)} { wait(1); }`,
    'r = r + 1;',
    '}'
  )
  return lines.join('\n')
}

/** Whether the team can Vaporize or Melt */
function amplifies(team: SimMember[]): boolean {
  const elements = new Set<string>(team.map(({ key }) => getCharEle(key)))
  return elements.has('pyro') && (elements.has('hydro') || elements.has('cryo'))
}

function turnActions(
  character: CharacterKey,
  moves: TypedMove[],
  timed: boolean
): string[] {
  const { weaponType } = getCharStat(character)
  const name = simNames[character]
  const lines: string[] = []
  let last: TypedMove | undefined
  const firstAttack = timed
    ? moves.findIndex(({ key }) => /^(N|C|A)$/.test(key))
    : -1
  for (const [i, move] of moves.entries()) {
    const actions = moveActions(
      character,
      weaponType,
      move,
      last,
      moves.slice(0, i)
    ).map((action) =>
      /^(while|wait|if)/.test(action) ? action : `${name} ${action};`
    )
    if (i === firstAttack) lines.push('if pause > 0 { wait(pause); }')
    lines.push(
      ...(move.weight < 1 ? ['if is_even(r) {', ...actions, '}'] : actions)
    )
    last = move
  }
  return lines
}

function moveActions(
  character: CharacterKey,
  weapon: WeaponTypeKey,
  { key, hits, spins, final }: TypedMove,
  last: TypedMove | undefined,
  before: TypedMove[]
): string[] {
  const own = special[character]?.[key]
  // Bows that turn into something else after the Skill
  const skills = before.filter(({ key }) => key.endsWith('E')).length
  if (character === 'Tartaglia' && (key === 'C' || key === 'A'))
    return skills % 2 ? ['attack', 'charge'] : ['aim']
  if (character === 'Ifa' && key === 'hE') return ['skill', 'attack:6']
  if (character === 'Ifa' && key === 'P' && skills % 2) return ['skill[hold=1]']
  // The simulator has no plunge for him that reacts
  if (character === 'Wanderer' && /P$/.test(key)) return []
  // The simulator refuses it in his Burst, where every attack is Electro
  if (
    character === 'Cyno' &&
    key === 'C' &&
    before.some(({ key }) => key === 'Q')
  )
    return ['attack:2']
  // Fists that need the time, unless something else is typed
  if (character === 'Dehya' && key === 'Q') return ['burst', 'wait(300);']
  if (character === 'YumemizukiMizuki' && key === 'E')
    return ['skill', 'wait(270);']
  // On the motorcycle every charge is one more spin. On foot F is ignored.
  if (character === 'Mavuika' && key === 'C')
    return [
      ...Array.from({ length: spins ?? 1 }, () => 'charge'),
      ...(final ? ['charge[final=1]'] : []),
    ]
  if (character === 'Anastasya' && before.some(({ key }) => key === 'hE')) {
    // Every Skill after her Burst frees one of the others with a strike. That
    // takes some attacks first.
    if (key === 'E' || key === 'tE')
      return [
        'while .anastasya.sealed > 0 && .anastasya.doom == 0 { wait(1); }',
        'if .anastasya.doom > 0 { anastasya skill[unseal=.anastasya.doom]; }',
      ]
    // Her spear has no Charged Attack
    if (key === 'C' || key === 'A') return []
  }
  // On her Turbo Twirly she can only attack
  if (character === 'Kachina' && before.some(({ key }) => key === 'hE')) {
    if (key === 'C') return ['attack']
    if (key === 'D') return []
  }
  // She slithers until her dance can start
  if (character === 'Nefer' && key === 'C' && skills)
    return ['charge[hold=150]']
  // His cannon fires with the first attack after the Skill or the Burst
  if (character === 'Valeriy' && last && /[EQ]$/.test(last.key)) {
    const cannon =
      'if .valeriy.momentum >= 40 { valeriy charge; } else { valeriy attack; }'
    if (key === 'C') return [cannon]
    if (key === 'N')
      return [cannon, ...((hits ?? 1) > 1 ? [`attack:${(hits ?? 1) - 1}`] : [])]
  }
  if (own) return [own]
  if (key === 'N') {
    // Mualani bites with three stacks, which she gets by surfing
    if (character === 'Mualani')
      return Array.from({ length: hits ?? 1 }).flatMap(() => [
        'while .mualani.nightsoul.state && .mualani.momentum < 3 { mualani walk; }',
        'attack',
      ])
    // The next N3 starts with the first attack again
    return [...(last?.key === 'N' ? ['walk'] : []), `attack:${hits ?? 1}`]
  }
  if (key === 'C' || key === 'A') {
    if (weapon === 'bow') return [special[character]?.['A'] ?? 'aim']
    if (heavySpins.has(character)) return ['wait(100);']
    const needsAttack =
      weapon === 'sword' || weapon === 'polearm' || afterAttack.has(character)
    return needsAttack &&
      last?.key !== 'N' &&
      !(character === 'Iansan' && last?.key === 'E')
      ? ['attack', 'charge']
      : ['charge']
  }
  if (key === 'P' || key === 'HP' || key === 'LP') {
    const jumps = last && /E$/.test(last.key) && ownPlunge.has(character)
    const plunge = onlyLowPlunge.has(character) ? 'low_plunge' : usual[key]
    return [...(jumps ? [] : ['jump[plunge=1]']), plunge]
  }
  if (character === 'Kinich' && key.endsWith('E') && last)
    // The cannon needs 20 points
    return [
      'while .kinich.nightsoul.state && .kinich.nightsoul.points < 20 { wait(1); }',
      'skill',
    ]
  return usual[key] ? [usual[key]] : []
}

/** Physical spins, which the simulator leaves out. They only take time here. */
const heavySpins: ReadonlySet<CharacterKey> = new Set([
  'Aino',
  'Beidou',
  'Danica',
  'Dehya',
  'Dori',
  'Eula',
  'Freminet',
  'Gaming',
  'Navia',
  'Razor',
  'Sayu',
  'Xinyan',
])
/** Catalysts whose Charged Attack follows a Normal Attack */
const afterAttack: ReadonlySet<CharacterKey> = new Set([
  'Prune',
  'ShikanoinHeizou',
  'Wriothesley',
])
/** The simulator has no other plunge for them */
const onlyLowPlunge: ReadonlySet<CharacterKey> = new Set(['Ifa'])
/** Their Skill takes them up */
const ownPlunge: ReadonlySet<CharacterKey> = new Set([
  'Gaming',
  'KaedeharaKazuha',
  'Varesa',
  'Xianyun',
])
