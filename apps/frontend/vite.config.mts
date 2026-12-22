// viteStaticCopy contains some `require`, so we need to have our config as .mts instead of .ts.
// https://vitejs.dev/guide/troubleshooting.html#this-package-is-esm-only

import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin'
/// <reference types="vitest" />
import react from '@vitejs/plugin-react'
import { defineConfig, normalizePath, type Plugin } from 'vite'
import { viteStaticCopy } from 'vite-plugin-static-copy'
import pkg from '../../package.json' with { type: 'json' }

/**
 * Tidies the copied translations: compacts every file, and adds an empty file
 * where a language has no translation yet. Missing text falls back to English
 * either way; the empty file only avoids a failed request.
 */
function finishLocales(dir: string): Plugin {
  return {
    name: 'finish-locales',
    apply: 'build',
    enforce: 'post',
    closeBundle: {
      sequential: true,
      order: 'post',
      handler() {
        if (!existsSync(join(dir, 'en', 'shell.json')))
          throw new Error(`Translations were not copied to ${dir}`)
        const names = readdirSync(join(dir, 'en')).filter((f) =>
          f.endsWith('.json')
        )
        for (const lang of readdirSync(dir)) {
          const folder = join(dir, lang)
          for (const file of readdirSync(folder))
            if (!file.endsWith('.json')) rmSync(join(folder, file))
          for (const name of names) {
            const path = join(folder, name)
            const data = existsSync(path)
              ? JSON.parse(readFileSync(path, 'utf8'))
              : {}
            writeFileSync(path, JSON.stringify(data))
          }
        }
      },
    },
  }
}

export default defineConfig(({ mode }) => ({
  base: '',
  root: __dirname,
  cacheDir: '../../node_modules/.vite/apps/frontend',

  server: {
    port: 4200,
    host: 'localhost',
  },

  preview: {
    port: 4300,
    host: 'localhost',
  },

  plugins: [
    react(),
    nxViteTsPaths(),
    // Nx executor for vite does not support `assets` prop for copying files.
    // So we need to do it with this plugin. This works for both `build` and `serve`.
    viteStaticCopy({
      targets: [
        {
          src: normalizePath(
            resolve(__dirname, '../../libs/common/localization/assets/locales')
          ),
          dest: 'assets',
        },
        {
          src: normalizePath(
            resolve(__dirname, '../../libs/gi/localization/assets/locales')
          ),
          dest: 'assets',
        },
        {
          src: normalizePath(
            resolve(__dirname, '../../libs/gi/dm-localization/assets/locales')
          ),
          dest: 'assets',
        },
        {
          src: normalizePath(
            resolve(__dirname, '../../apps/frontend/assets/*')
          ),
          dest: 'assets',
        },
      ],
      // Force page to reload if we change any of the above files
      watch: {
        reloadPageOnChange: true,
      },
    }),
    finishLocales(
      resolve(__dirname, '../../dist/apps/frontend/assets/locales')
    ),
  ],

  define: {
    // Only ever expose the variables the app reads, never the whole environment.
    'process.env': {
      NODE_ENV: mode,
      NX_URL_KQM_MULTI_GUIDE:
        'https://keqingmains.com/misc/multi-optimization/',
    },
    __VERSION__: `"${pkg.version}"`,
  },

  // Uncomment this if you are using workers.
  worker: {
    // https://vitejs.dev/guide/migration#worker-plugins-is-now-a-function
    plugins: () => [nxViteTsPaths()],
  },

  build: {
    outDir: '../../dist/apps/frontend',
    emptyOutDir: true,
    // Keep artwork out of the scripts, so it only downloads when it is shown.
    assetsInlineLimit: 0,
    reportCompressedSize: false,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },

  test: {
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/apps/frontend',
      provider: 'v8',
    },
  },
}))
