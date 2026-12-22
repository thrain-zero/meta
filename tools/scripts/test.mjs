// Runs every library's unit tests, one after another.
import { spawnSync } from 'node:child_process'
import { readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const vitest = join(root, 'node_modules/vitest/vitest.mjs')

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'assets') continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) yield* walk(path)
    else yield path
  }
}

const failed = []
for (const base of ['apps', 'libs']) {
  const files = [...walk(join(root, base))]
  const projects = files
    .filter((f) => /vite(st)?\.config\.m?ts$/.test(f))
    .map(dirname)
  for (const project of projects) {
    const hasTests = files.some(
      (f) => f.startsWith(project) && /\.(test|spec)\.tsx?$/.test(f)
    )
    if (!hasTests) continue
    const { status } = spawnSync(process.execPath, [vitest, 'run'], {
      cwd: project,
      stdio: 'inherit',
    })
    if (status) failed.push(project)
  }
}
console.log(failed.length ? `\nFailed:\n${failed.join('\n')}` : '\nAll passed.')
process.exit(failed.length ? 1 : 0)
