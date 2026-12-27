const vertex = `
attribute vec2 at;
varying vec2 uv;
void main() {
  uv = vec2(at.x, 1.0 - at.y);
  gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
}`
/** The upper half of the video is the picture, the lower half its outline */
const fragment = `
precision mediump float;
uniform sampler2D frame;
varying vec2 uv;
void main() {
  vec3 color = texture2D(frame, vec2(uv.x, uv.y * 0.5)).rgb;
  float alpha = texture2D(frame, vec2(uv.x, 0.5 + uv.y * 0.5)).r;
  gl_FragColor = vec4(min(color, vec3(alpha)), alpha);
}`

function setUp(gl: WebGLRenderingContext) {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return false
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL, not a React hook
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
    gl.STATIC_DRAW
  )
  const at = gl.getAttribLocation(program, 'at')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, name, value)
  return true
}

/**
 * Plays a video with a see-through background. Browsers don't agree on a
 * format for that, so the outline is packed below the picture in a plain MP4
 * and joined with it here. Rests while it is out of view.
 */
export function playCutout(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  onFirstFrame: () => void
) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true })
  if (!gl || !setUp(gl)) return
  let request = 0
  let drawnTime = -1
  let visible = true

  const draw = () => {
    request = requestAnimationFrame(draw)
    if (video.readyState < 2 || video.currentTime === drawnTime) return
    const width = video.videoWidth
    const height = video.videoHeight / 2
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    if (drawnTime < 0) onFirstFrame()
    drawnTime = video.currentTime
  }
  const stop = () => {
    cancelAnimationFrame(request)
    video.pause()
  }
  const update = () => {
    stop()
    if (!visible || document.hidden) return
    // Refused in some battery savers. The still picture stays then.
    void video.play().catch(() => {})
    request = requestAnimationFrame(draw)
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  })
  observer.observe(canvas.parentElement ?? canvas)
  document.addEventListener('visibilitychange', update)
  return () => {
    observer.disconnect()
    document.removeEventListener('visibilitychange', update)
    stop()
  }
}
