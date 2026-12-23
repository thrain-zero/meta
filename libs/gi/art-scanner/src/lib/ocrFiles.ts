import workerUrl from 'tesseract.js/dist/worker.min.js?url'
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import coreSimdUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url'

/** Trained on the game's own font. The file is in apps/frontend/assets. */
export const ocrLanguage = 'genshin_fast_09_04_21'

// The smallest module that uses a SIMD instruction
const simdProbe = new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8,
  0, 65, 0, 253, 15, 253, 98, 11,
])

/** Every file of the text reader is served by the site itself, never a CDN. */
export const ocrFiles = () => ({
  workerPath: workerUrl,
  workerBlobURL: false,
  corePath: WebAssembly.validate(simdProbe) ? coreSimdUrl : coreUrl,
  langPath: './assets',
})
