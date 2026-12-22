// Downloads the wish artwork of characters and weapons that do not have it yet
// and lists it in the index files. Needs curl and ImageMagick.
// Run it after adding a character or weapon: node tools/scripts/splash-art.mjs
// Then add the character's face position to libs/gi/assets/src/splash/focus.ts
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const assets = join(import.meta.dirname, '../../libs/gi/assets/src')
const tmp = mkdtempSync(join(tmpdir(), 'splash-'))
const kinds = [
  {
    dir: 'chars',
    icon: /UI_AvatarIcon_(?!Side_)(\w+)\.webp/,
    source: 'UI_Gacha_AvatarImg_',
    convert: [
      '-resize',
      '1280x640',
      '-gravity',
      'south',
      '-background',
      'none',
      '-extent',
      '1280x640',
      '-quality',
      '80',
    ],
  },
  {
    dir: 'weapons',
    icon: /icon from '\.\/UI_EquipIcon_(\w+)\.webp/,
    source: 'UI_Gacha_EquipIcon_',
    convert: ['-resize', '440x560', '-quality', '82'],
    trim: true,
  },
]

for (const { dir, icon, source, convert, trim } of kinds) {
  const out = join(assets, 'splash', dir)
  for (const key of readdirSync(join(assets, 'gen', dir))) {
    const index = join(assets, 'gen', dir, key, 'index.ts')
    const file = join(out, `${key}.webp`)
    if (existsSync(file) || !existsSync(index)) continue
    const name = readFileSync(index, 'utf8').match(icon)?.[1]
    if (!name) continue
    const png = join(tmp, 'art.png')
    try {
      execFileSync(
        'curl',
        [
          '-sSf',
          '-m',
          '60',
          '-o',
          png,
          `https://enka.network/ui/${source}${name}.png`,
        ],
        { stdio: 'pipe' }
      )
      // Faint glow pixels would keep "-trim" from finding the weapon itself
      const box = trim
        ? execFileSync('convert', [
            png,
            ...['-alpha', 'extract', '-threshold', '12%'],
            ...['-format', '%@', 'info:'],
          ]).toString()
        : ''
      const crop = box ? ['-crop', box, '+repage'] : []
      execFileSync('convert', [png, ...crop, ...convert, file])
      console.log(`Added ${dir}/${key}`)
    } catch {
      console.log(`No artwork for ${dir}/${key}`)
    }
  }
  const keys = readdirSync(out)
    .filter((f) => f.endsWith('.webp'))
    .map((f) => f.slice(0, -5))
    .sort()
  writeFileSync(
    join(out, 'index.ts'),
    `// This is a generated index file. See tools/scripts/splash-art.mjs\n${keys
      .map((k) => `import ${k} from './${k}.webp'\n`)
      .join(
        ''
      )}\nexport default {\n${keys.map((k) => `  ${k},\n`).join('')}} as const\n`
  )
}
rmSync(tmp, { recursive: true })
