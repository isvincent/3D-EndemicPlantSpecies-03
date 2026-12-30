import * as T from '../vendor/three.module.min.js'
import { OrbitControls } from '../vendor/OrbitControls.js'
import { stops } from './data.js'
import { tempAt, belts, LAPSE } from './content.js'
import { facilities } from './facilities.js'
const { gsap } = window
const V = (...v) => new T.Vector3(...v),
  { sin, cos, abs, max, min, exp, pow, sqrt, PI } = Math,
  tau = 2 * PI
const clamp = (x, a = 0, b = 1) => max(a, min(x, b)),
  mix = (x, y, a) => x + (y - x) * a
let seed = 129
export function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
function pick(a) {
  return a[Math.floor(rand() * a.length)]
}
function raw(x, z) {
  const a = x - 0.95,
    b = z + 1.45,
    r = Math.hypot(x / 10, z / 5.9),
    r2 = Math.hypot(a / 8.7, b / 6.3)
  const n =
    0.5 * sin(x * 1.32 + z * 1.24) +
    0.32 * cos(z * 2.76 - x * 1.9) +
    0.12 * cos(5 * x + z * 5.8) +
    0.06 * sin(x * 12 - z * 11)
  let y =
    (1.3 - r * 1.4) * 1.9 +
    max(0, 1 - r2) * 3.6 +
    max(0, 1 - Math.hypot((x - 1.55) / 4.8, (z + 2.05) / 4.1)) * 4.95
  y += n * (0.48 + max(0, 1 - r2) * 0.7) + 0.41 * cos(x * 3.6 + z * 2.3) * max(0, 1 - r2)
  y +=
    2.3 * exp(-((x + 3.65) ** 2 + (z + 1.8) ** 2) * 0.37) +
    1.7 * exp(-((x - 5.1) ** 2 + (z + 1.6) ** 2) * 0.46)
  y -= 0.73 * exp(-((x - river(z)) ** 2) * 2.7) * clamp(z) * clamp((6 - z) * 0.5)
  return y
}
export const river = (z) => 0.17 + sin(1.38 * z + 0.5) * 0.63 + 0.14 * z
// 平整地：[x, z, 半徑]。前五個是觀察站，其後為屋舍、氣象站、瞭望塔、溫室、雷達、纜車站
const fields = [
  ...stops.map((s) => s.spot),
  [-5.8, 1.15],
  [5.85, 1.15],
  [-1.2, 2.85],
  [4.25, -1.5],
  [2.75, 4.05, 1.3],
  [6.25, -0.75, 0.8],
  [7.05, 0.3, 0.8],
]
const heights = [0.94, 1.94, 4.16, 5.69, 7.38, 1.85, 2.09, 2.15, 4.88, 0.92, 3.2, 1.75]
/** 新設施與夥伴植物四周保持淨空：[x, z, 半徑, 前方視線深度] */
const clear = [
  [2.75, 4.05, 1.25, 1.2], [-3.45, 3.2, 0.55, 0.9], [-5.6, 4.55, 0.42, 0.9], [3.8, 2.6, 0.5, 1], [4, 1.35, 0.6, 1],
  [-3.8, 0.25, 0.5, 1], [-1.15, 1.05, 0.55, 1.2], [2.02, -0.42, 0.45, 0.8], [3.6, 0.72, 0.3, 1], [-1.25, -0.38, 0.4, 1],
  [-0.3, -0.2, 0.32, 1], [-1.05, -1.0, 0.45, 0.9], [0.98, 1.95, 0.62, 1.1], [-4.7, -0.35, 0.6, 1], [-3.7, -2.4, 0.3, 0.4],
  [6.25, -0.75, 0.7, 1], [7.05, 0.3, 0.7, 1.2], [1.9, 1.35, 0.5, 0.9], [4.75, 0.42, 0.25, 0.4], [-2.05, 2.75, 0.9, 1.4],
  ...stops.map(({ spot: [x, z] }, i) => [x + (i % 2 ? 0.78 : -0.78), z + 0.5, 0.3, 1]),
]
/** 場景高度與示意海拔互換 */
const scaleY = [0, 0.94, 1.94, 4.16, 5.69, 7.38, 9.8],
  scaleA = [0, 250, 800, 2000, 3150, 3650, 3952]
const lerpTable = (v, X, Y) => {
  let i = 1
  while (i < X.length - 1 && v > X[i]) i++
  return Y[i - 1] + ((Y[i] - Y[i - 1]) * (clamp(v, X[0], X[X.length - 1]) - X[i - 1])) / (X[i] - X[i - 1])
}
export const altitude = (y) => lerpTable(y, scaleY, scaleA)
export const levelOf = (alt) => lerpTable(alt, scaleA, scaleY)
export function height(x, z) {
  let y = raw(x, z)
  fields.forEach(([a, b, R = 1.52], i) => {
    let t = clamp((R - Math.hypot(x - a, z - b)) / (R * 0.513))
    y = mix(y, heights[i], t * t * (3 - 2 * t))
  })
  return y
}
const skies = {
  day: [['#a9dcf2', '#dfefea', '#fbf6dd', '#ade2df', '#76c7d2'], '255,255,245', ['#99bbc585', '#79b1bcaa', '#649da7cc', '#558e96'], '#e2f1e900'],
  dusk: [['#5b6fa8', '#d98f8d', '#ffcf8f', '#d99a86', '#5f8199'], '255,214,178', ['#b78a9f85', '#8f7593aa', '#6d6586cc', '#515677'], '#f1b99a00'],
  night: [['#0b1838', '#17305a', '#2c5174', '#1f4a63', '#123448'], '120,150,190', ['#2b4a6e85', '#22405faa', '#1a3451cc', '#142a42'], '#2b4f6d00'],
}
function paintSky(canvas, w, h, mode = 'day') {
  const [stop, puff, hills, haze] = skies[mode]
  let c = canvas.getContext('2d')
  canvas.width = w
  canvas.height = h
  let grad = c.createLinearGradient(0, 0, 0, h)
  ;[
    [0, stop[0]],
    [0.33, stop[1]],
    [0.52, stop[2]],
    [0.64, stop[3]],
    [1, stop[4]],
  ].forEach(([x, y]) => grad.addColorStop(x, y))
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  function cloud(x, y, r, op) {
    c.save()
    c.translate(x, y)
    c.scale(r, r * 0.42)
    let g = c.createRadialGradient(0, 0, 0.1, 0, 0, 1)
    g.addColorStop(0, 'rgba(' + puff + ',' + op * (mode === 'night' ? 0.45 : 1) + ')')
    g.addColorStop(1, 'rgba(' + puff + ',0)')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  const prev = seed
  seed = 27
  if (mode === 'night') {
    for (let i = 0; i < 240; i++) {
      c.fillStyle = 'rgba(255,250,225,' + (0.25 + rand() * 0.7) + ')'
      c.beginPath()
      c.arc(rand() * w, rand() * h * 0.5, 0.4 + rand() * 1.1, 0, tau)
      c.fill()
    }
    c.shadowColor = '#fff6d0'
    c.shadowBlur = 50
    c.fillStyle = '#fff5d4'
    c.beginPath()
    c.arc(w * 0.46, h * 0.16, min(w, h) * 0.034, 0, tau)
    c.fill()
    c.shadowBlur = 0
  }
  cloud(0.12 * w, h * 0.32, w * 0.48, 0.83)
  for (let i = 0; i < 19; i++) {
    let x = rand() * w,
      y = (0.08 + rand() * 0.37) * h
    for (let j = 0; j < 23; j++)
      cloud(x + (rand() - 0.5) * w * 0.24, y + rand() * h * 0.041, (0.02 + rand() * 0.08) * w, 0.26)
  }
  for (let j = 0; j < 4; j++) {
    c.beginPath()
    c.moveTo(0, h)
    for (let u = 0; u <= w; u++) {
      let x = u / h + j * 7.5
      let y =
        0.48 +
        0.043 * j +
        0.056 * sin(x * 8) +
        0.022 * cos(x * 17) +
        0.008 * cos(67 * x) +
        0.004 * sin(x * 130) +
        0.0015 * cos(x * 321) +
        0.002 * rand()
      c.lineTo(u, y * h)
    }
    c.lineTo(w, h)
    c.closePath()
    let g = c.createLinearGradient(0, h * 0.36, 0, h * 0.72)
    g.addColorStop(0, hills[j])
    g.addColorStop(1, haze)
    c.fillStyle = g
    c.fill()
  }
  cloud(0.08 * w, h * 0.59, 0.38 * w, 0.6)
  seed = prev
}
export function world(pickObject, onChange, ui) {
  let W,
    H,
    mobile,
    zoom = 1,
    ox = 0.59,
    oy = 0.49,
    span,
    sel = -1,
    anim,
    tween,
    follow,
    down,
    held,
    mode = 'day',
    play = true
  /** 所有設施共用的環境狀態 */
  const env = { fog: 5, wind: 4, warm: 0, night: 0, t: 0 }
  const canvas = document.querySelector('#gl')
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(min(devicePixelRatio, 1.75))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const gl = renderer.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info')
  const soft = ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  if (soft) renderer.setPixelRatio(1)
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-10, 10, 8, -8, 0.1, 160)
  const controls = new OrbitControls(cam, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.dampingFactor = 0.12
  controls.rotateSpeed = 0.56
  controls.minPolarAngle = 0.31
  controls.maxPolarAngle = 1.47
  controls.minZoom = 0.78
  controls.maxZoom = 30
  controls.touches.TWO = T.TOUCH.DOLLY_ROTATE
  const sun = new T.DirectionalLight(0xfff1cb, 2.26)
  sun.position.set(-10, 17, 8)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.5, far: 45 })
  sun.shadow.mapSize.set(soft ? 1024 : 2048, soft ? 1024 : 2048)
  sun.shadow.bias = -0.00022
  sun.shadow.normalBias = 0.019
  const sky = new T.HemisphereLight(0xfffdef, 0x80979e, 1.77)
  scene.add(sun, sky)
  const fill = new T.DirectionalLight(0xbee6ff, 0.58)
  fill.position.set(3, 6, -8)
  scene.add(fill)
  scene.fog = new T.FogExp2(0xd7edee, 0.004)
  // 氣溫帶：依示意海拔與增溫量，在地形和森林上著色
  const zone = { uZone: { value: 0 }, uWarm: { value: 0 }, uNight: { value: 0 } }
  const cut = belts.slice(1).map((b) => tempAt(b.from).toFixed(3))
  const tint = belts.map((b) => 'vec3(' + new T.Color(b.color).toArray().map((v) => v.toFixed(3)) + ')')
  function zoned(m) {
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, zone)
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vH;')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
vec4 zp=vec4(transformed,1.);
#ifdef USE_INSTANCING
zp=instanceMatrix*zp;
#endif
vH=(modelMatrix*zp).y;`,
        )
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying float vH;uniform float uZone,uWarm;
float altOf(float y){${scaleY
          .slice(1)
          .map((y, i) => `if(y<${y.toFixed(2)}||${i === scaleY.length - 2})return ${scaleA[i].toFixed(1)}+(y-${scaleY[i].toFixed(2)})*${((scaleA[i + 1] - scaleA[i]) / (y - scaleY[i])).toFixed(3)};`)
          .join('')}return 0.;}`)
        .replace('#include <opaque_fragment>', `if(uZone>.001){
float tc=25.5+uWarm-(altOf(vH)-24.)*${LAPSE.toFixed(6)};
vec3 zc=tc>${cut[0]}?${tint[0]}:tc>${cut[1]}?${tint[1]}:tc>${cut[2]}?${tint[2]}:tc>${cut[3]}?${tint[3]}:${tint[4]};
float ln=1.;${cut.map((c) => `ln*=smoothstep(.1,.24,abs(tc-${c}));`).join('')}
float lum=dot(outgoingLight,vec3(.3,.55,.15));
outgoingLight=mix(outgoingLight,mix(vec3(1.),zc*(.45+lum*1.9),ln),uZone*.82);}
#include <opaque_fragment>`)
    }
    return m
  }
  const group = (p = scene, x = 0, y = 0, z = 0) => {
    let g = new T.Group()
    p.add(g)
    g.position.set(x, y, z)
    return g
  }
  const terrain = group(),
    mats = new Map(),
    geoms = {},
    staticParts = [],
    hit = [],
    motions = [],
    people = [],
    flowers = []
  let batch = true
  function obj(parent, g, color, x, y, z, sx = 1, sy = 1, sz = 1) {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.89, flatShading: true }))
    const o = new T.Mesh(g, mats.get(color))
    o.userData.solid = true
    o.position.set(x, y, z)
    o.scale.set(sx, sy, sz)
    parent.add(o)
    o.castShadow = o.receiveShadow = true
    if (batch) staticParts.push(o)
    return o
  }
  const ball = (p, x, y, z, a, b, c, col, d = 0) =>
    obj(p, (geoms['s' + d] ??= new T.IcosahedronGeometry(1, d)), col, x, y, z, a, b, c)
  const box = (p, x, y, z, a, b, c, col) =>
    obj(p, (geoms.box ??= new T.BoxGeometry()), col, x, y, z, a, b, c)
  const shaft = (p, x, y, z, r, h, col, t = 1, k = 8) =>
    obj(p, (geoms['c' + t + '_' + k] ??= new T.CylinderGeometry(t, 1, 1, k)), col, x, y, z, r, h, r)
  function rod(p, a, b, r, col, t = 1, k = 6) {
    let u = V(...a),
      v = V(...b),
      mid = u.clone().lerp(v, 0.5)
    let m = shaft(p, ...mid.toArray(), r, u.distanceTo(v), col, t, k)
    m.quaternion.setFromUnitVectors(V(0, 1, 0), v.sub(u).normalize())
    return m
  }
  const painted = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide, roughness: 0.89 })
  const land = zoned(painted.clone())
  /** 把一個群組裡的零件合併成單一網格；live 內的子群組保持可動 */
  function bake(g, live = [], shadow = false) {
    g.updateWorldMatrix(true, true)
    const inv = g.matrixWorld.clone().invert(),
      P = [],
      C = [],
      done = [],
      v = V(),
      m4 = new T.Matrix4()
    const walk = (o) => {
      if (live.includes(o)) return
      if (o.userData.solid) {
        m4.multiplyMatrices(inv, o.matrixWorld)
        const { position, color } = o.geometry.attributes,
          ix = o.geometry.index
        const n = ix ? ix.count : position.count
        for (let i = 0; i < n; i++) {
          const k = ix ? ix.getX(i) : i
          v.fromBufferAttribute(position, k).applyMatrix4(m4)
          P.push(v.x, v.y, v.z)
          if (color) C.push(color.getX(k), color.getY(k), color.getZ(k))
          else C.push(...o.material.color.toArray())
        }
        done.push(o)
      }
      o.children.forEach(walk)
    }
    walk(g)
    done.forEach((o) => o.removeFromParent())
    if (!P.length) return g
    const o = geo(P, C, painted, g)
    o.castShadow = shadow
    return g
  }
  const petals = []
  function geo(pos, cols, mat, par = scene) {
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    g.computeVertexNormals()
    let o = new T.Mesh(
      g,
      mat ?? land,
    )
    par.add(o)
    o.receiveShadow = o.castShadow = true
    return o
  }
  let pts = [],
    cols = [],
    grid = [],
    N = 154,
    M = 104
  const col = (code, b) => new T.Color(code).multiplyScalar(b).toArray()
  for (let j = 0; j <= M; j++) {
    grid[j] = []
    for (let i = 0; i <= N; i++) {
      let x = (i - N / 2 + rand() * 0.71) * 0.148,
        z = (j - M / 2 + rand() * 0.71) * 0.145,
        y = height(x, z)
      grid[j].push([x, y, z])
      if (i * j) {
        let a = grid[j - 1][i - 1],
          b = grid[j - 1][i],
          c = grid[j][i - 1],
          d = grid[j][i]
        for (let f of rand() < 0.5
          ? [
              [a, c, b],
              [b, c, d],
            ]
          : [
              [a, c, d],
              [a, d, b],
            ]) {
          if (f.every((p) => p[1] < -0.02)) continue
          let l = f.reduce((s, p) => s + p[1] / 3, 0),
            slope = max(...f.map((p) => p[1])) - min(...f.map((p) => p[1]))
          let q = l + (sin(x * 5 + z * 3) + cos(11 * z - x * 6)) * 0.17 + rand() * 0.14
          let tone =
            l < 0.22
              ? '#e9cf99'
              : q > 9.03
                ? '#eff6f4'
                : slope > 0.225 || q > 7.83
                  ? q > 7.45
                    ? '#939ca0'
                    : q > 4
                      ? '#75817a'
                      : '#928977'
                  : q > 6.5
                    ? '#aaad6d'
                    : q > 4.25
                      ? '#6a9152'
                      : q > 2.6
                        ? '#6b9b4a'
                        : q > 1.3
                          ? '#8ab94e'
                          : '#a6c954'
          let rgb = col(tone, 0.83 + rand() * 0.21)
          for (let p of f) {
            pts.push(...p)
            cols.push(...rgb)
          }
        }
      }
    }
  }
  geo(pts, cols)
  // Winding footpaths over the triangulated terrain
  const track = [],
    trails = []
  function ribbon(points, width, water = false) {
    let path = new T.CatmullRomCurve3(points.map(([x, z]) => V(x, 0, z))),
      pairs = [],
      vs = [],
      cs = []
    if (!water) trails.push(path)
    let num = Math.ceil(path.getLength() * 24)
    for (let i = 0; i <= num; i++) {
      let t = i / num,
        { x, z } = path.getPointAt(t),
        dir = path.getTangentAt(t),
        w = width * (1 + 0.12 * cos(31 * t))
      if (!water) track.push([x, z])
      let pair = [-1, 1].map((k) => {
        let a = x + dir.z * w * k,
          b = z - dir.x * w * k
        return [a, height(a, b) + (water ? 0.064 : 0.043), b]
      })
      if (i) {
        let [a, b] = pairs,
          [c, d] = pair
        for (let p of [a, b, c, b, d, c]) {
          vs.push(...p)
          cs.push(...col(water ? '#6ddbdd' : '#e7c082', 0.93 + rand() * 0.12))
        }
      }
      pairs = pair
    }
    geo(vs, cs)
  }
  ribbon(
    [
      [-7.7, 2.5],
      [-6.5, 3.2],
      [-4.6, 4.25],
      [-3.3, 3.94],
      [-2.1, 4.5],
      [-1.1, 4.1],
      [0.34, 3.18],
      [1.94, 3.38],
      [3.12, 2.83],
      [4.85, 2.93],
      [6.2, 2.45],
      [6.37, 1.32],
    ],
    0.104,
  )
  ribbon(
    [
      [-5.02, 4.18],
      [-5.9, 3.7],
      [-5.23, 2.55],
      [-5.2, 1.34],
      [-4.44, 0.85],
      [-3.85, 1.25],
      [-2.22, 1.1],
      [-1.66, 0.43],
      [-2.41, -0.43],
      [-1.8, -1.16],
      [-0.21, -0.74],
      [0.42, -0.6],
      [1.36, -0.23],
      [2.83, 0.35],
      [4.1, 0.22],
      [4.98, 1.35],
      [5.04, 2.9],
    ],
    0.088,
  )
  ribbon(
    Array.from({ length: 22 }, (_, i) => [river(i * 0.25 + 0.65), i * 0.25 + 0.65]),
    0.235,
    true,
  )
  function offpath(x, z, r) {
    return (
      (z < 0.72 || abs(x - river(z)) > r + 0.25) &&
      track.every(([a, b]) => (a - x) ** 2 + (b - z) ** 2 > r * r)
    )
  }
  const rocks = ['#5e7268', '#a99f88', '#95988c', '#c1baa7', '#71817e']
  for (let i = 0; i < 1050; i++) {
    let x = rand() * 20 - 10,
      z = rand() * 12 - 6,
      y = height(x, z),
      s = 0.045 + rand() ** 3 * 0.34
    if (y < -0.08 || !offpath(x, z, s * 0.62) || clear.some(([a, b, q]) => Math.hypot(a - x, b - z) < q + s * 0.5)) continue
    if (y > 0.3 && y < 6.35 && rand() < 0.62) continue
    let o = ball(
      terrain,
      x,
      y - 0.075,
      z,
      s,
      s * (0.5 + rand()),
      s * 0.88,
      y > 9 ? '#e6ebed' : pick(rocks),
    )
    o.rotation.set(rand(), rand(), rand())
  }
  function fir(p, x, y, z, h, base, full = false) {
    let g = group(p, x, y, z)
    shaft(g, 0, h * 0.39, 0, h * 0.055, h * 0.9, '#785038', 0.45)
    let n = full ? 10 : 4
    for (let j = 0; j < n; j++) {
      let a = j / n,
        r = h * (0.228 - a * 0.15),
        tone = base[j % base.length]
      let f = shaft(g, 0, h * (0.34 + a * 0.675), 0, r, h * (0.39 - a * 0.14), tone, 0, 7)
      f.rotation.y = j * 1.44
      if (full)
        for (let k = 0; k < 9; k++) {
          let v = k * 2.4 + j * 1.83
          rod(
            g,
            [0, h * (0.34 + a * 0.67), 0],
            [r * cos(v), h * (0.2 + a * 0.71), r * sin(v)],
            r * 0.39,
            tone,
            0.025,
          )
        }
    }
    return g
  }
  function crown(p, x, y, z, h, tone) {
    shaft(p, x, y + h * 0.33, z, h * 0.065, h * 0.76, '#695034', 0.5)
    let a = rand() * 6
    for (let j = 0; j < 4; j++) {
      let b = a + j * 2.09,
        s = h * (0.27 + rand() * 0.11),
        r = j === 3 ? 0 : h * 0.195
      let o = ball(
        p,
        x + r * cos(b),
        y + h * (j === 3 ? 0.84 : 0.61) + 0.06 * rand(),
        z + r * sin(b),
        s,
        s * (0.78 + rand() * 0.38),
        s,
        pick(tone),
        j === 3 ? 1 : 0,
      )
      o.rotation.y = b
    }
  }
  const conifers = ['#144b3a', '#1d6047', '#237459', '#32825e'],
    cedar = ['#205539', '#246940', '#34804a', '#54984a']
  const foliage = [
    ['#408737', '#62a033', '#86b834'],
    ['#176647', '#23804a', '#409936'],
    ['#7caa2f', '#98bd3a', '#c0ce42'],
    ['#2d793e', '#58a445', '#61ad54'],
  ]
  for (let i = 0; i < 3200; i++) {
    let x = rand() * 19 - 9.5,
      z = rand() * 11.5 - 5.75,
      y = height(x, z)
    if (
      y < 0.24 ||
      y > 7.29 ||
      !offpath(x, z, 0.23) ||
      fields.some(([a, b, R = 1.52]) => Math.hypot(a - x, b - z) < R * 0.612) ||
      clear.some(([a, b, q]) => Math.hypot(a - x, b - z) < q)
    )
      continue
    if ((y > 6.35 && rand() > 0.35) || (y < 2.5 && rand() < 0.3)) continue
    let h = (0.29 + rand() ** 1.5 * 0.77) * clamp(7.38 - y, 0.32, 1)
    // Leave clear sight lines to the guides without changing the terrain seed.
    for (let i = 0; i < 5; i++) {
      let [px, pz] = stops[i].spot,
        sign = i % 2 ? -1 : 1
      let dz = z - pz - 0.32,
        dx = x - px - sign * (0.686 + 0.3 * dz)
      if (dz > -0.18 && dz < 1.42 && abs(dx) < 0.5) h *= 0.15
    }
    for (const [px, pz, q, deep] of clear)
      if (z > pz && z - pz < deep + q && abs(x - px) < q) h *= 0.32
    if (y > 3.1 || (y > 1.75 && rand() < 0.35))
      fir(terrain, x, y - 0.09, z, h * 1.32, rand() < 0.45 ? conifers : cedar)
    else crown(terrain, x, y - 0.06, z, h * 0.87, pick(foliage))
  }
  for (let i = 0; i < 2400; i++) {
    let x = rand() * 18 - 9,
      z = rand() * 10 - 5,
      y = height(x, z),
      r = 0.03 + rand() * 0.12
    if (y < 0.2 || y > 7.77 || !offpath(x, z, 0.15) || clear.some(([a, b, q]) => Math.hypot(a - x, b - z) < q * 0.85)) continue
    let color = pick(['#9bb52c', '#517e33', '#6f9b32', '#52823b'])
    ball(terrain, x, y, z, r, r * 0.86, r, color)
    if (rand() < 0.29 || y > 6.8)
      ball(
        terrain,
        x,
        y + r * 0.8,
        z,
        r * 0.53,
        r * 0.45,
        r * 0.53,
        y > 5 ? pick(['#f78299', '#ffbad9', '#ec5f91']) : pick(['#ffe458', '#fffcd9', '#ffad2a']),
      )
  }
  // Cross the stream on a timber footbridge
  let bz = 3.23,
    bx = river(bz)
  for (let k = 0; k < 17; k++) {
    let x = bx - 0.83 + 0.104 * k,
      y = 1.83 + 0.22 * sin((k * PI) / 16)
    box(terrain, x, y, bz, 0.1, 0.056, 0.49, '#b47140').rotation.z = 0.4 * cos((k * PI) / 16)
    if (k % 4 === 0)
      for (let sign of [-1, 1]) {
        let z = bz + sign * 0.22
        shaft(terrain, x, y - 0.13, z, 0.029, 1.02, '#754931')
        if (k)
          rod(
            terrain,
            [x - 0.416, 2.115 + 0.22 * sin(((k - 4) * PI) / 16), z],
            [x, y + 0.285, z],
            0.019,
            '#80452d',
          )
      }
  }
  function house(x, y, z, s, turn) {
    let g = group(terrain, x, y, z)
    g.scale.setScalar(s)
    g.rotation.y = turn
    box(g, 0, 0.14, 0, 1.65, 0.22, 1.29, '#746453')
    box(g, 0, 0.59, 0, 1.48, 0.8, 1.1, '#f9dba2')
    for (let i of [-1, 1]) {
      box(g, 0, 1.147, i * 0.34, 1.78, 0.094, 0.87, '#c94727').rotation.x = i * 0.603
      for (let k = -8; k <= 8; k++)
        box(g, k * 0.104, 1.198, i * 0.34, 0.017, 0.014, 0.86, '#ed743c').rotation.x = i * 0.603
      box(g, i * 0.49, 0.67, 0.563, 0.32, 0.34, 0.04, '#31515a')
      box(g, i * 0.49, 0.67, 0.591, 0.023, 0.35, 0.018, '#fce9bd')
      box(g, i * 0.49, 0.67, 0.59, 0.33, 0.02, 0.02, '#fce9bd')
      box(g, 0.748, 0.65, i * 0.253, 0.03, 0.32, 0.3, '#30575a')
      for (let j = 0; j < 7; j++)
        box(g, i * 0.747, 1 + j * 0.055, 0, 0.012, 0.058, 1.09 - j * 0.15, '#ac6737')
    }
    box(g, 0, 0.535, 0.563, 0.31, 0.6, 0.05, '#744329')
    for (let j = 0; j < 3; j++) box(g, 0, 0.07 + j * 0.071, 0.96 - j * 0.12, 0.56, 0.09, 0.18, '#be8a5f')
    box(g, -0.47, 1.39, -0.18, 0.22, 0.6, 0.23, '#685251')
  }
  house(-5.8, 1.85, 1.15, 0.83, 0.38)
  house(5.85, 2.09, 1.15, 0.65, -0.53)
  function tower(x, y, z) {
    let g = group(terrain, x, y, z)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) {
        rod(g, [0.32 * a, -0.22, 0.32 * b], [0.22 * a, 1.42, 0.22 * b], 0.044, '#754529')
        rod(g, [0.32 * a, 0.06, 0.32 * b], [-0.22 * a, 1.28, 0.22 * b], 0.025, '#885533')
      }
    box(g, 0, 1.4, 0, 0.89, 0.1, 0.89, '#68472c')
    box(g, 0, 1.68, 0, 0.62, 0.5, 0.62, '#4e817f')
    for (let a of [-1, 1])
      for (let b of [-1, 1]) box(g, a * 0.31, 1.66, b * 0.31, 0.055, 0.54, 0.055, '#ffe2a6')
    shaft(g, 0, 2.065, 0, 0.695, 0.37, '#dc5229', 0, 4).rotation.y = PI / 4
    shaft(g, 0, 2.38, 0, 0.019, 0.58, '#64494a')
    box(g, 0.147, 2.57, 0, 0.275, 0.15, 0.02, '#ffb81c')
  }
  tower(4.25, 4.88, -1.5)
  // Weather mast and operating cup anemometer
  let station = group(terrain, -1.2, 2.15, 2.85)
  shaft(station, 0, 0.67, 0, 0.033, 1.42, '#eae5cc')
  box(station, 0, 0.52, 0.05, 0.48, 0.36, 0.13, '#364c48')
  box(station, 0, 0.52, 0.12, 0.41, 0.29, 0.01, '#78dacf')
  for (let i = 0; i < 6; i++)
    box(
      station,
      -0.15 + i * 0.06,
      0.428 + sin(i * 0.55) * 0.06,
      0.13,
      0.035,
      0.04 + 0.12 * sin(i * 0.55),
      0.008,
      '#124c56',
    )
  box(station, -0.16, 1, 0, 0.57, 0.031, 0.42, '#193c66').rotation.z = 0.29
  batch = false
  let vane = group(station, 0, 1.4, 0)
  for (let i = 0; i < 3; i++) {
    let a = (2 * PI * i) / 3,
      x = 0.26 * cos(a),
      z = 0.26 * sin(a)
    rod(vane, [0, 0, 0], [x, 0, z], 0.01, '#44514b')
    ball(vane, x, 0, z, 0.063, 0.054, 0.071, '#faf2d9', 1)
  }
  bake(vane)
  let spin = 0
  motions.push((t, dt) => (vane.rotation.y = spin += dt * env.wind * 0.75))
  batch = true
  // A faceted blade with a central fold
  function leaf(g, a, b, width, shade, axis = V(0, 1, 0)) {
    let u = V(...a),
      v = V(...b),
      m = u.clone().lerp(v, 0.56),
      h = v.clone().sub(u).cross(axis).normalize().multiplyScalar(width)
    let top = m.clone().addScaledVector(axis, width * 0.34),
      p = m.clone().add(h),
      q = m.clone().sub(h)
    let shape = new T.BufferGeometry().setFromPoints([u, p, top, u, top, q, top, p, v, q, top, v])
    shape.computeVertexNormals()
    obj(g, shape, shade, 0, 0, 0)
  }
  function cycad(g, s) {
    shaft(g, 0, 0.33 * s, 0, 0.16 * s, 0.74 * s, '#71442e', 0.81, 11)
    for (let k = 0; k < 85; k++)
      ball(
        g,
        0.14 * s * sin(2.4 * k),
        0.008 * k * s,
        0.14 * s * cos(2.4 * k),
        0.039 * s,
        0.062 * s,
        0.044 * s,
        pick(['#765136', '#4d3b25', '#ae7442']),
      )
    for (let j = 0; j < 20; j++) {
      const a = j * 2.4,
        v = V(cos(a), 0, sin(a)),
        d = V(-sin(a), 0, cos(a)),
        f = j / 20,
        tone = pick(['#237844', '#378531', '#478e25', '#80ad27'])
      let last
      for (let k = 0; k <= 17; k++) {
        let t = k / 17,
          p = v.clone().multiplyScalar((0.82 - 0.48 * f) * t * s)
        p.y = s * (0.69 + (0.7 + f * 0.46) * t - (0.93 - f * 0.54) * t * t)
        if (k > 0) rod(g, last, p.toArray(), s * 0.008, '#769936', 0.74, 4)
        if (k > 1)
          for (let sign of [-1, 1]) {
            let q = p
              .clone()
              .addScaledVector(d, sign * (0.11 - 0.061 * t) * s)
              .addScaledVector(v, s * 0.062)
            q.y += 0.039 * s
            leaf(g, p.toArray(), q.toArray(), 0.017 * s, tone)
          }
        last = p.toArray()
      }
    }
    shaft(g, 0, 1.045 * s, 0, 0.088 * s, 0.46 * s, '#d49426', 0.45, 10)
  }
  function blossom(g, a, dir, s, pink) {
    let p = group(g, ...a)
    p.scale.setScalar(s)
    p.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
    let vs = [],
      cs = [],
      n = pink ? 5 : 6
    function petal(k, j, t) {
      let b = t * t,
        r = 0.075 + 0.17 * t + 0.235 * b + 0.15 * b * b,
        v = ((k + (j - 0.5) * (0.92 + 0.36 * t)) * tau) / n
      return [r * cos(v), t - (0.16 + 0.25 * abs(j - 0.5)) * b * b * b, r * sin(v)]
    }
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 6; j++)
        for (let t = 0; t < 6; t++) {
          let hue = Array.isArray(pink)
            ? pick(pink)
            : pink
            ? pick(['#ffb1cd', '#ffdae3', '#ffbfd1'])
            : j === 3 && t < 4
              ? '#aa5566'
              : '#fffef2'
          for (let [a, b] of [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 0],
            [1, 1],
            [0, 1],
          ]) {
            vs.push(...petal(k, (j + a) / 6, (t + b) / 6))
            cs.push(...col(t === 0 ? '#ebe58a' : hue, 0.81 + 0.05 * t))
          }
        }
    petals.push(geo(vs, cs, painted, p))
    petals.at(-1).userData.solid = true
    for (let k = 0; k < 7; k++) {
      let a = (k * tau) / 7,
        x = 0.148 * cos(a),
        z = 0.148 * sin(a),
        h = 0.72 + rand() * 0.18
      rod(p, [0, 0.18, 0], [x, h, z], 0.011, '#edefbd', 1, 4)
      ball(p, x, h, z, 0.058, 0.024, 0.026, '#c8781d')
    }
  }
  function lily(p, x, z, h) {
    let g = group(p, x, 0.01, z)
    rod(g, [0, 0, 0], [0, h, 0], 0.014, '#719231')
    for (let j = 0; j < 23; j++) {
      let a = j * 2.4,
        t = j / 27
      leaf(g, [0, t * h, 0], [0.22 * cos(a), t * h + 0.128, 0.22 * sin(a)], 0.023, '#438032')
    }
    for (let i = 0; i < 2; i++) {
      let a = i * 3.42 + x * 3 + 0.7,
        v = V(cos(a), 0.32, sin(a)),
        end = v
          .clone()
          .multiplyScalar(0.14)
          .add(V(0, h - i * 0.134, 0))
      rod(g, [0, h - i * 0.134, 0], end.toArray(), 0.013, '#86a03e')
      blossom(g, end.toArray(), v, 0.365, false)
    }
  }
  function azalea(g) {
    for (let i = 0; i < 14; i++) {
      let r = rand() * 0.52,
        a = i * 2.4,
        x = r * cos(a),
        z = r * sin(a),
        h = 0.45 + rand() * 0.3 - r * 0.39
      rod(g, [0, 0, 0], [x, h, z], 0.041, '#725133', 0.38)
      for (let k = 0; k < 18; k++) {
        let b = k * 2.4
        leaf(
          g,
          [x, h - k * 0.015, z],
          [x + 0.23 * cos(b), h + 0.09 - k * 0.017, z + 0.23 * sin(b)],
          0.063,
          pick(['#316537', '#2b572b', '#548334']),
        )
      }
      for (let j = 0; j < 6; j++) {
        let b = (j * tau) / 6
        blossom(
          g,
          [x + 0.055 * cos(b), h + 0.015, z + 0.055 * sin(b)],
          V(0.66 * cos(b), 1, 0.66 * sin(b)),
          0.157,
          true,
        )
      }
    }
  }
  function guide(i, x, y, z) {
    const g = group(scene, x, y, z),
      coat = ['#ef662c', '#f5ad18', '#1e8f87', '#ff9026', '#e04726'][i]
    people.push(g)
    batch = false
    for (let k of [-1, 1]) {
      box(g, k * 0.055, 0.036, 0.017, 0.081, 0.072, 0.145, '#332f26')
      rod(g, [k * 0.055, 0.065, 0], [k * 0.045, 0.265, 0], 0.043, '#35434a')
    }
    shaft(g, 0, 0.335, 0, 0.115, 0.208, coat, 0.91)
    box(g, 0, 0.34, -0.112, 0.198, 0.216, 0.092, '#495c38')
    box(g, 0, 0.34, 0.105, 0.009, 0.193, 0.011, '#ffe4a9')
    ball(g, 0, 0.541, 0, 0.112, 0.132, 0.109, '#f2b27e', 2)
    ball(g, 0, 0.59, -0.029, 0.119, 0.12, 0.114, '#342e26', 1)
    for (let k of [-1, 1]) {
      ball(g, k * 0.044, 0.541, 0.099, 0.012, 0.016, 0.008, '#262120', 1)
      rod(g, [k * 0.035, 0.489, 0.093], [0, 0.481, 0.1], 0.005, '#863e28')
    }
    shaft(g, 0, 0.633, 0, 0.166, 0.021, '#c79142', 1, 16)
    shaft(g, 0, 0.678, 0, 0.114, 0.086, '#f1c670', 0.8, 12)
    shaft(g, 0, 0.652, 0, 0.116, 0.024, '#704832')
    rod(g, [-0.085, 0.42, 0], [-0.158, 0.29, 0.02], 0.04, coat)
    ball(g, -0.161, 0.263, 0.024, 0.041, 0.047, 0.041, '#edaa78', 1)
    batch = false
    const arm = group(g, 0.094, 0.413, 0)
    rod(arm, [0, 0, 0], [0.103, 0.104, 0.024], 0.04, coat)
    rod(arm, [0.103, 0.104, 0.024], [0.128, 0.191, 0.046], 0.031, '#efab7b')
    ball(arm, 0.128, 0.202, 0.046, 0.037, 0.051, 0.043, '#f3b37e', 1)
    bake(arm)
    bake(g, [arm], true)
    const rest = i % 2 ? -0.36 : 0.37
    // 走訪時轉向鏡頭揮手，其他時間左右張望
    motions.push((t, dt) => {
      const here = sel === i
      arm.rotation.z = (here ? 0.5 : 0.16) * sin(t * (here ? 5 : 1.6) + i)
      const want = here ? clamp(controls.getAzimuthalAngle(), -1.3, 1.3) : rest + 0.5 * sin(t * 0.35 + i * 2)
      g.rotation.y += (want - g.rotation.y) * min(1, dt * 3)
      g.scale.y = 1 + 0.012 * sin(t * 2.2 + i)
    })
    batch = true
    g.rotation.y = rest
    return g
  }
  stops.forEach((s, i) => {
    let [x, z] = s.spot,
      y = heights[i],
      g = group(terrain, x, y, z)
    if (i === 0) cycad(g, 1.12)
    if (i === 1)
      for (let j = 0; j < 7; j++)
        lily(g, rand() * 0.69 - 0.16, rand() * 0.42 - 0.1, 0.54 + rand() * 0.57)
    if (i === 2) {
      shaft(g, 0, 1.39, 0, 0.244, 2.87, '#994524', 0.34, 11)
      for (let j = 0; j < 13; j++) {
        let a = j * 2.4
        rod(
          g,
          [0.195 * cos(a), -0.04, 0.195 * sin(a)],
          [0.135 * cos(a), 1.56, 0.135 * sin(a)],
          0.044,
          pick(['#843e29', '#ac5737', '#703921']),
          0.27,
        )
        rod(g, [0.39 * cos(a), 0, 0.39 * sin(a)], [0, 0.69, 0], 0.086, '#854426', 0.69)
      }
      for (let j = 0; j < 52; j++) {
        let a = 2.4 * j,
          r = (1 - j / 60) * (0.32 + rand() * 0.51),
          h = 1.24 + j * 0.036
        rod(g, [0, h - 0.18, 0], [r * cos(a), h, r * sin(a)], 0.035, '#803f2b', 0.55)
        ball(g, r * cos(a), h, r * sin(a), 0.44 - j * 0.003, 0.23, 0.41 - j * 0.002, pick(cedar), 1)
      }
    }
    if (i === 3) {
      fir(g, 0, 0, 0, 2.31, conifers, true)
      for (let j = 0; j < 7; j++)
        ball(
          g,
          0.255 * cos(j * 2.4),
          1.57 + 0.31 * rand(),
          0.255 * sin(j * 2.4),
          0.054,
          0.127,
          0.054,
          '#553858',
          1,
        )
    }
    if (i === 4) azalea(g)
    flowers.push(V(x, y + [0.92, 0.78, 1.53, 1.25, 0.47][i], z))
    const sign = i % 2 ? -1 : 1
    let fig = guide(i, x + 0.686 * sign, y + 0.035, z + 0.32)
    hit.push(
      { p: fig.position.clone().add(V(0, 0.4, 0)), r: 0.37, type: 'person', i },
      { p: flowers[i], r: i === 2 ? 1.1 : 0.61, type: 'plant', i },
    )
  })
  for (let j of [5, 6, 7, 8])
    hit.push({ p: V(fields[j][0], heights[j] + 0.62, fields[j][1]), r: 0.6, type: 'lab', name: ['生態解說站', '種子庫', '自動氣象站', '林火瞭望塔'][j - 5], i: j })
  const lab = facilities({
    T, V, gsap, scene, terrain, env, group, ball, box, shaft, rod, leaf, blossom, fir, crown, bake, geo, painted, height, river,
    motions, hit, trails, people, rand, pick, altitude, levelOf, heights, fields, soft,
    setBatch: (v) => (batch = v),
    wake: () => (dirty = true),
    say: (t, i) => pickObject(t, i),
  })
  // 花瓣合併成一個網格
  scene.updateMatrixWorld(true)
  const bloom = group()
  petals.filter((o) => o.parent).forEach((o) => bloom.attach(o))
  bake(bloom, [], true)
  // Merge the stationary meshes so a whole forest needs just one draw call.
  scene.updateMatrixWorld(true)
  const batched = new Map()
  for (let m of staticParts) {
    let k = m.geometry
    if (!batched.has(k)) batched.set(k, [])
    batched.get(k).push(m)
  }
  const mat = zoned(new T.MeshLambertMaterial({ flatShading: true, side: T.DoubleSide }))
  for (let [g, ms] of batched) {
    if (ms.length < 2) continue
    let m = new T.InstancedMesh(g, mat, ms.length)
    ms.forEach((o, i) => {
      m.setMatrixAt(i, o.matrixWorld)
      m.setColorAt(i, o.material.color)
      o.removeFromParent()
    })
    m.castShadow = m.receiveShadow = true
    scene.add(m)
  }
  // Unique leaf surfaces are batched separately.
  let lp = [],
    lc = []
  for (let [g, ms] of batched)
    if (ms.length === 1 && g.attributes.position.count === 12) {
      let m = ms[0],
        v = V()
      for (let i = 0; i < 12; i++) {
        v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m.matrixWorld)
        lp.push(...v.toArray())
        lc.push(...m.material.color.toArray())
      }
      m.removeFromParent()
    }
  if (lp.length) geo(lp, lc)
  batch = false
  const sea = new T.Mesh(
    new T.PlaneGeometry(260, 260),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 }, tone: { value: new T.Color(1, 1, 1) } },
      vertexShader:
        'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: `varying vec3 p;uniform float time;uniform vec3 tone;
 void main(){
 vec2 v=p.xz;
 float d=length(v*vec2(.102,.172))+.018*sin(3.*v.x+v.y)+.012*cos(8.*v.y);
 float w=sin(v.y*39.+sin(v.x*2.5+time)+sin(v.x*6.-v.y*8.)+time);
 vec3 sea=mix(vec3(.32,.81,.76),vec3(.25,.68,.76),smoothstep(.98,1.54,d));
 sea=mix(sea,vec3(.76,.906,.89),smoothstep(1.3,2.7,d));
 sea+=.014*w+.019*sin(v.y*8.+sin(v.x*2.)+time*.5);
 sea+=.16*smoothstep(.94,1.,w)*smoothstep(.68,1.,sin(v.x*5.+v.y*11.+time*.25));
 sea=mix(vec3(.81,.95,.83),sea,smoothstep(.92,1.09,d));
 gl_FragColor=vec4(sea*tone,1.-smoothstep(1.17,2.14,d));}`,
    }),
  )
  sea.rotation.x = -PI / 2
  scene.add(sea)
  const flock = []
  for (let j = 0; j < 8; j++) {
    let g = group(),
      wing = []
    for (let k of [-1, 1]) {
      let w = group(g)
      rod(w, [0, 0, 0], [0.138 * k, 0.083, 0], 0.021, '#2c5158', 0.7)
      rod(w, [0.138 * k, 0.083, 0], [0.285 * k, 0.057, -0.05], 0.016, '#2c5158', 0)
      wing.push(w)
    }
    g.scale.setScalar(0.56 + rand() * 0.43)
    flock.push([g, wing])
  }
  const foam = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: '#e4fbfc' }), 110),
    fm = new T.Matrix4()
  foam.frustumCulled = false
  scene.add(foam)
  function project(p) {
    let v = p.clone().project(cam)
    return { x: (v.x * 0.5 + 0.5) * W, y: (0.5 - v.y * 0.5) * H }
  }
  function projection() {
    const x = 0.5 + (ox - 0.5) / cam.zoom,
      y = 0.5 + (oy - 0.5) / cam.zoom
    cam.left = ((-span * W) / H) * x
    cam.right = ((span * W) / H) * (1 - x)
    cam.top = span * y
    cam.bottom = -span * (1 - y)
    cam.updateProjectionMatrix()
  }
  let dirty = true
  let home = V(0, 4.53, 0)
  /**
   * 鏡頭。shot：{ p: 目標座標或函式, size: 畫面高度涵蓋的場景單位, yaw, pitch, follow, wide }
   * wide 表示畫面沒有側邊面板，目標置中。
   */
  function fly(shot, instant = false, panel = true) {
    const live = typeof shot.p === 'function' ? shot.p : () => shot.p
    const s = shot.size
    const dest = {
      ox: mobile ? 0.5 : panel ? 0.345 : (shot.ox ?? 0.5),
      oy: mobile ? (shot.home ? 0.59 : panel ? 0.27 : 0.45) : (shot.oy ?? (panel ? 0.42 : 0.45)),
      zoom: s ? clamp(span / (mobile ? max(s * 1.55, ((s * 0.72 * H) / W) * (panel ? 1 : 0.8)) : s), 0.78, 30) : 1,
    }
    const v = V(sin(shot.yaw ?? 0), shot.pitch ?? 0.5, cos(shot.yaw ?? 0)).normalize().multiplyScalar(36)
    const from = controls.target.clone(),
      old = cam.position.clone().sub(controls.target),
      src = { ox, oy, zoom: cam.zoom },
      st = { a: 0 }
    tween?.kill()
    follow = null
    controls.minZoom = 0.78
    const step = () => {
      const p = live(),
        b = st.a
      controls.target.lerpVectors(from, p, b)
      cam.position.copy(old).lerp(v, b).setLength(36).add(controls.target)
      ox = mix(src.ox, dest.ox, b)
      oy = mix(src.oy, dest.oy, b)
      cam.zoom = src.zoom * pow(dest.zoom / src.zoom, b)
      dirty = true
    }
    const end = () => {
      anim = null
      dirty = true
      if (shot.follow) follow = { live, last: live().clone() }
    }
    if (instant || soft) {
      st.a = 1
      step()
      end()
      projection()
      controls.update()
      return
    }
    anim = true
    tween = gsap.to(st, { a: 1, duration: shot.time ?? 1.6, ease: 'power2.inOut', onUpdate: step, onComplete: end })
  }
  let lastShot
  function frame(i, instant = false) {
    sel = i
    lastShot = null
    if (i < 0)
      fly({ p: home.clone(), yaw: 0, pitch: 0.46, ox: 0.598, oy: 0.48, home: true }, instant, false)
    else fly(shotOf(i, 'main'), instant)
  }
  const sizes = [4.32, 3.85, 5.4, 4.85, 3.9]
  /** 把導覽腳本的 shot 名稱換成鏡頭參數 */
  function shotOf(i, key) {
    const yaw = i % 2 ? -0.32 : 0.29
    if (key.startsWith('dev:')) return lab.shot(key.slice(4))
    if (key === 'home' || key === 'belt') return { p: home.clone(), yaw: key === 'belt' ? 0.35 : -0.3, pitch: 0.46, size: span * (mobile ? 0.6 : 0.95), oy: 0.42, time: 2.4 }
    if (key === 'person') return { p: people[i].position.clone().add(V(0, 0.42, 0)), size: 2.1, yaw: yaw * 0.4, pitch: 0.32 }
    if (key[0] === 'p') return lab.plantShot(i, +key[1])
    const p = flowers[i].clone()
    if (key === 'wide') return { p, size: sizes[i] * 1.9, yaw: -yaw * 1.6, pitch: 0.62, time: 2 }
    if (key === 'close') return { p: p.add(V(0, [0.05, 0.05, 0.1, 0.4, 0.05][i], 0)), size: sizes[i] * 0.55, yaw: -yaw * 0.7, pitch: 0.36 }
    return { p, size: sizes[i], yaw, pitch: 0.5 }
  }
  function resize() {
    W = innerWidth
    H = innerHeight
    mobile = (W < 760 || W / H < 0.835) && H > W * 0.97
    span = mobile ? max(19, (20.5 * H) / W) : max(16.6, (27.6 * H) / W)
    renderer.setSize(W, H, false)
    paintSky(document.querySelector('#sky'), W, H, mode)
    if (lastShot) fly(lastShot[0], true, lastShot[1])
    else frame(sel, true)
  }
  cam.position.set(0, 19, 36)
  resize()
  window.addEventListener('resize', resize)
  controls.addEventListener('start', () => {
    tween?.kill()
    anim = null
    onChange()
  })
  const ray = new T.Raycaster(),
    ndc = new T.Vector2()
  /** 沿著視線前進，找到地形或海面的落點 */
  function ground(x, y) {
    ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2)
    ray.setFromCamera(ndc, cam)
    const { origin: o, direction: d } = ray.ray,
      p = V()
    for (let t = 8; t < 80; t += 0.09) {
      p.copy(o).addScaledVector(d, t)
      if (p.y < 11 && p.y <= max(0, abs(p.x) < 12 && abs(p.z) < 8 ? height(p.x, p.z) : 0)) return p
    }
    return null
  }
  function nearest(x, y, only) {
    let found = null,
      low = 100
    for (let q of hit) {
      if (only && q.type !== only) continue
      if (q.o) q.o.getWorldPosition(q.p).add(q.up ?? V())
      let a = project(q.p),
        dist = Math.hypot(a.x - x, a.y - y) / max(only ? 22 : 15, (q.r * H * cam.zoom) / span)
      if (dist < 1.05 && dist * (q.w ?? 1) < low) {
        found = q
        low = dist * (q.w ?? 1)
      }
    }
    return found
  }
  // 先於 OrbitControls 判斷是否按到可搬動的物品
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target !== canvas) return
      down = [e.clientX, e.clientY]
      if (!e.isPrimary) return
      const q = nearest(e.clientX, e.clientY),
        prop = q?.type === 'prop' ? q : null
      if (!prop) return
      e.stopImmediatePropagation()
      canvas.setPointerCapture(e.pointerId)
      held = prop
      lab.grab(prop.i)
      canvas.classList.add('holding')
      dirty = true
    },
    true,
  )
  canvas.addEventListener('pointermove', (e) => {
    if (held) {
      const p = ground(e.clientX, e.clientY)
      if (p) lab.drag(p)
      ui.tip(lab.holdingText(), e.clientX, e.clientY)
      dirty = true
      return
    }
    if (e.pointerType !== 'mouse' || e.buttons) return ui.tip()
    const q = nearest(e.clientX, e.clientY)
    canvas.style.cursor = q ? (q.type === 'prop' ? 'grab' : 'pointer') : ''
    ui.tip(q && (q.name ?? { person: '和解說員對話', plant: stops[q.i]?.name }[q.type]), e.clientX, e.clientY)
  })
  const release = () => {
    if (!held) return false
    held = null
    canvas.classList.remove('holding')
    ui.tip()
    lab.release()
    return true
  }
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('pointerleave', () => held || ui.tip())
  canvas.addEventListener('pointerup', (e) => {
    if (release()) return
    if (!down || Math.hypot(down[0] - e.clientX, down[1] - e.clientY) > 6) return
    const q = nearest(e.clientX, e.clientY)
    if (q) pickObject(q.type, q.i)
  })
  let time = 0,
    prev = 0,
    rendered = 0,
    slow = 0,
    dirty2 = false
  controls.addEventListener('change', () => {
    dirty = true
  })
  window.addEventListener('resize', () => (dirty = true))
  function loop(now) {
    requestAnimationFrame(loop)
    if (!play && gsap.globalTimeline.getChildren(true, true, false).some((t) => t.isActive())) dirty = true
    if ((!play || soft) && !dirty && !anim && !dirty2 && (!play || now - rendered < 2800)) return
    if (document.hidden || now - rendered < (anim || held || follow ? 14 : 28)) return
    // 連續偏慢時降低解析度，讓舊裝置保持順暢
    if (!soft && rendered) {
      slow = now - rendered > 62 ? slow + 1 : max(0, slow - 0.5)
      if (slow > 30 && renderer.getPixelRatio() > 0.8) {
        renderer.setPixelRatio(max(0.8, renderer.getPixelRatio() - 0.25))
        renderer.setSize(W, H, false)
        slow = 0
      }
    }
    rendered = now
    const dt = play ? min(soft ? 0.35 : 0.07, (now - prev) * 0.001) : 0
    time += dt
    env.t = time
    prev = now
    dirty = dirty2 = false
    if (follow) {
      const p = follow.live(),
        d = p.clone().sub(follow.last)
      controls.target.add(d)
      cam.position.add(d)
      follow.last.copy(p)
    }
    controls.update()
    projection()
    cam.updateMatrixWorld()
    motions.forEach((fn) => fn(time, dt))
    if (lab.update(time, dt)) dirty2 = true
    sea.material.uniforms.time.value = time
    for (let i = 0; i < 110; i++) {
      let z = 0.78 + ((i * 0.071 + time * 0.82) % 5.3),
        x = river(z) + 0.184 * sin(i * 45)
      foam.setMatrixAt(i, fm.makeScale(0.023, 0.027, 0.056).setPosition(x, max(0.01, height(x, z) + 0.092), z))
    }
    foam.instanceMatrix.needsUpdate = true
    flock.forEach(([g, w], i) => {
      let a = time * 0.101 + i * 0.083 + 0.35
      g.position.set(6 * cos(a), 8.29 + sin(i * 3.7) * 0.48 + sin(a * 2), 4.2 * sin(a) - 1.8)
      g.rotation.y = a
      w[0].rotation.z = sin(time * 4 + i) * 0.34
      w[1].rotation.z = -w[0].rotation.z
    })
    if (lab.shadow) {
      renderer.shadowMap.needsUpdate = true
      lab.shadow = false
    }
    renderer.render(scene, cam)
    onChange({
      loc: flowers.map(project),
      pers: people.map((g) => project(g.position.clone().add(V(0, 0.78, 0)))),
      angle: controls.getAzimuthalAngle(),
      zoom: cam.zoom,
      fly: !!anim,
      mobile,
    })
  }
  requestAnimationFrame(loop)
  // 日夜：天空、光線、海色與燈光一起漸變
  const lights = {
    day: { night: 0, sun: [0xfff1cb, 2.26, -10, 17, 8], hemi: [0xfffdef, 0x80979e, 1.77], fill: 0.58, sea: 0xffffff, fog: 0xd7edee },
    dusk: { night: 0.65, sun: [0xffa35c, 1.9, -17, 7, 6], hemi: [0xffd2c0, 0x6b6f8f, 1.15], fill: 0.4, sea: 0xf2b8a4, fog: 0xe0b3a4 },
    night: { night: 1, sun: [0x9dbbff, 0.75, 7, 16, 7], hemi: [0x7f9fd8, 0x26364f, 0.85], fill: 0.25, sea: 0x3c5f88, fog: 0x2b4460 },
  }
  function daylight(m, instant) {
    mode = m
    const L = lights[m],
      d = instant || soft ? 0 : 1.6
    paintSky(document.querySelector('#sky'), W, H, m)
    const rgb = (t, hex, duration = d) => {
      const c = new T.Color(hex)
      gsap.to(t, { r: c.r, g: c.g, b: c.b, duration })
    }
    rgb(sun.color, L.sun[0])
    rgb(sky.color, L.hemi[0])
    rgb(sky.groundColor, L.hemi[1])
    rgb(sea.material.uniforms.tone.value, L.sea)
    rgb(scene.fog.color, L.fog)
    gsap.to(sun, { intensity: L.sun[1], duration: d })
    gsap.to(sky, { intensity: L.hemi[2], duration: d })
    gsap.to(fill, { intensity: L.fill, duration: d })
    gsap.to(sun.position, { x: L.sun[2], y: L.sun[3], z: L.sun[4], duration: d, onComplete: () => (lab.shadow = dirty = true) })
    gsap.to(env, { night: L.night, duration: d, onUpdate: () => (dirty = true) })
  }
  return {
    frame,
    lab,
    daylight,
    get mode() {
      return mode
    },
    /** 導覽鏡頭。i 為站點索引，key 為腳本中的 shot */
    shot(i, key, instant, panel = true) {
      const s = shotOf(i, key)
      if (!s) return
      lastShot = [s, panel]
      fly(s, instant, panel)
    },
    select(i) {
      sel = i
    },
    shotAt(s, instant, panel = true) {
      lastShot = [s, panel]
      fly(s, instant, panel)
    },
    /** 合成天空與場景的靜態影像，用於承諾卡 */
    snapshot() {
      const c = document.createElement('canvas'),
        g = c.getContext('2d')
      c.width = canvas.width
      c.height = canvas.height
      renderer.render(scene, cam)
      g.drawImage(document.querySelector('#sky'), 0, 0, c.width, c.height)
      g.drawImage(canvas, 0, 0)
      return c
    },
    zones(on) {
      gsap.to(zone.uZone, { value: on ? 1 : 0, duration: soft ? 0 : 0.8, onUpdate: () => (dirty = true) })
    },
    zoom(k) {
      dirty = true
      tween?.kill()
      anim = null
      const z = clamp(cam.zoom * k, 0.78, 30)
      gsap.to(cam, { zoom: z, duration: soft || !play ? 0 : 0.3, overwrite: true, onUpdate: () => (dirty = true) })
    },
    weather(f, w, warm) {
      dirty = true
      scene.fog.density = 0.004 + f * 0.000296
      Object.assign(env, { fog: f, wind: w, warm })
      gsap.to(zone.uWarm, { value: warm, duration: 0.6, onUpdate: () => (dirty = true) })
      lab.refresh()
    },
    pause(v) {
      play = !v
      dirty = true
    },
    wake() {
      dirty = true
    },
    rotate(d) {
      tween?.kill()
      anim = null
      let v = cam.position
        .clone()
        .sub(controls.target)
        .applyAxisAngle(V(0, 1, 0), d)
      cam.position.copy(v.add(controls.target))
      controls.update()
    },
    get stats() {
      return { ...renderer.info.render, ratio: renderer.getPixelRatio() }
    },
  }
}
