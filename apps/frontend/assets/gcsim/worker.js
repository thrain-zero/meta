// Counts elemental reactions and follows buffs with gcsim, see libs/gi/page-experimental/gcsim.
// A plain script, because Go's own loader is one as well.
importScripts('wasm_exec.js')

async function load() {
  const go = new Go()
  const response = await fetch(`reactions.wasm.gz${self.location.search}`)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  let bytes = await response.arrayBuffer()
  // Some servers have unpacked it already
  if (new Uint8Array(bytes, 0, 1)[0] === 0x1f)
    bytes = await new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    ).arrayBuffer()
  const { instance } = await WebAssembly.instantiate(bytes, go.importObject)
  go.run(instance)
}
const loaded = load()

onmessage = async ({ data: { id, config, rotations, runs, watched } }) => {
  try {
    await loaded
    const result = JSON.parse(
      watched === undefined
        ? self.countReactions(config, rotations, runs)
        : self.comboTimeline(config, rotations, watched)
    )
    postMessage({ id, result })
  } catch (e) {
    postMessage({ id, broken: String(e) })
  }
}
