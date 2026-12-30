/**
 * 場景設施：夥伴植物、運轉設備、即時看板、步道訪客、可搬動物品、日夜燈光與雲霧帶。
 * 所有模型都由程式產生。kit 由 island.js 提供，包含基本幾何工具與共用環境狀態 env。
 */
import { stops } from './data.js'
import { devices, walkers, seedlings, tempAt, byStop, species, LAPSE } from './content.js'
import { createPhysics } from './physics.js'

const { sin, cos, abs, max, min, PI } = Math
const tau = PI * 2
const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'

export function facilities(kit) {
  const { T, V, gsap, scene, terrain, env, group, ball, box, shaft, rod, leaf, blossom, fir, bake, height, river, motions, hit, trails, rand, pick, altitude, levelOf, heights, setBatch, soft } = kit
  const at = (x, z, dy = 0) => V(x, height(x, z) + dy, z)
  const glass = new T.MeshStandardMaterial({ color: '#c9f1f2', transparent: true, opacity: 0.3, roughness: 0.15, metalness: 0.1, side: T.DoubleSide, depthWrite: false })
  const lamp = new T.MeshBasicMaterial({ color: '#8b8468' })
  const pane = (p, w, h, x, y, z, ry = 0, rx = 0, m = glass) => {
    const o = new T.Mesh(new T.PlaneGeometry(w, h), m)
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, 0, 'YXZ')
    p.add(o)
    return o
  }
  const animated = []
  const api = { shadow: false }

  // ───────────────────────── 夥伴植物（併入靜態批次） ─────────────────────────
  setBatch(true)
  const spots = {
    koel: [-3.45, 3.2, 1.0, 2.6], orchid: [-5.6, 4.55, 0.62, 1.5], wulai: [3.8, 2.6, 0.3, 1.5], ket: [4, 1.35, 1.1, 3.2],
    hinoki: [-3.8, 0.25, 1.5, 4], rform: [-1.15, 1.05, 0.62, 2], spruce: [2.02, -0.42, 1.3, 3.6], gentian: [3.6, 0.72, 0.1, 0.95],
    juniper: [-1.25, -0.38, 0.2, 1.6], edel: [-0.3, -0.2, 0.1, 0.95],
  }
  const plantAt = {}
  const build = {
    koel(g) {
      shaft(g, 0, 0.5, 0, 0.075, 1.05, '#6f5a44', 0.55)
      for (let i = 0; i < 4; i++) rod(g, [0, 0.6, 0], [0.38 * cos(i * 1.7), 1.05, 0.34 * sin(i * 1.7)], 0.035, '#6f5a44', 0.5)
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = i ? 0.34 : 0
        ball(g, r * cos(a), 1.1 + 0.14 * sin(i * 3), r * sin(a), 0.29, 0.22, 0.29, pick(['#4e8a35', '#62a040', '#3f7a35']), 1)
      }
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4, r = 0.06 + 0.5 * Math.sqrt(i / 46), y = 1.5 - r * r * 0.75
        if (i % 3) shaft(g, r * cos(a), y, r * sin(a), 0.045, 0.24, pick(['#f6c81f', '#ffdb3c', '#eab308']), 0.1, 5)
        else for (let j = 0; j < 3; j++) ball(g, r * cos(a) + 0.03 * j, y - 0.05 * j, r * sin(a), 0.042, 0.052, 0.042, pick(['#e2707c', '#c94f5a', '#f0948f']))
      }
    },
    orchid(g) {
      rod(g, [0, -0.1, 0], [0.08, 1.15, -0.05], 0.15, '#6b5138', 0.8, 9)
      rod(g, [0.05, 0.75, 0], [0.42, 1.12, 0.05], 0.055, '#6b5138', 0.6)
      for (let i = 0; i < 12; i++) ball(g, 0.13 * cos(i * 2.4), 0.08 * i, 0.13 * sin(i * 2.4), 0.06, 0.04, 0.06, pick(['#6f9a45', '#4f7c38']))
      for (const [px, py, pz, s] of [[0.04, 0.42, 0.14, 1], [0.1, 0.8, 0.13, 0.85]]) {
        for (let i = 0; i < 6; i++) rod(g, [px, py, pz], [px + 0.13 * cos(i * 1.05), py - 0.12 + 0.09 * sin(i * 1.9), pz - 0.03], 0.009, '#b9c7a3', 0.6, 4)
        for (const k of [-1, 1]) for (let j = 0; j < 2; j++) leaf(g, [px, py, pz], [px + k * (0.2 + j * 0.05) * s, py + 0.05 - j * 0.09, pz + 0.12], 0.055, j ? '#3f7d3e' : '#5b9a49')
        let last = [px, py, pz]
        for (let i = 1; i <= 7; i++) {
          const t = i / 7, q = [px + 0.42 * t * s, py + (0.42 * t - 0.5 * t * t) * s, pz + 0.2 * t]
          rod(g, last, q, 0.008, '#7a8f4a', 1, 4)
          if (i > 2)
            {
              const k = i % 2 ? 1 : -1, x = q[0] + k * 0.02, y = q[1] - 0.03 + k * 0.025, z = q[2] + 0.03
              for (let m = 0; m < 5; m++) {
                const a = (m * tau) / 5 + PI / 2
                ball(g, x + 0.036 * cos(a), y + 0.036 * sin(a), z, m % 2 ? 0.036 : 0.026, 0.032, 0.008, '#fffdf6')
              }
              ball(g, x, y - 0.012, z + 0.014, 0.012, 0.016, 0.014, '#e59a2f')
            }
          last = q
        }
      }
    },
    wulai(g) {
      for (let i = 0; i < 9; i++) ball(g, 0.42 * cos(i * 2.4), 0, 0.36 * sin(i * 2.4), 0.13, 0.1, 0.12, pick(['#7f8b8a', '#9a9f95', '#67756f']))
      const pool = ball(g, 0.1, -0.02, 0.38, 0.34, 0.03, 0.2, '#66cfd6')
      pool.rotation.y = 0.3
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.1 + 0.027 * i, x = r * cos(a), z = r * sin(a) * 0.8, h = 0.36 - r * 0.45
        rod(g, [x * 0.2, 0, z * 0.2], [x, h, z], 0.016, '#7b5a3b', 0.5, 5)
        for (let k = 0; k < 11; k++) leaf(g, [x, h - k * 0.012, z], [x + 0.14 * cos(k * 2.4), h + 0.05, z + 0.14 * sin(k * 2.4)], 0.016, pick(['#4b8b3f', '#61a04a']))
        for (let k = 0; k < 3; k++) blossom(g, [x + 0.03 * cos(k * 2), h + 0.01, z + 0.03 * sin(k * 2)], V(cos(k * 2.1) * 0.6, 1, sin(k * 2.1) * 0.6), 0.1, ['#d94f9f', '#ee6fb2', '#f58cc4'])
      }
    },
    ket(g) {
      shaft(g, 0, 0.85, 0, 0.11, 1.75, '#7a6552', 0.45, 9)
      for (let i = 0; i < 24; i++) {
        const a = i * 2.4, y = 0.95 + i * 0.045, r = 0.68 - i * 0.02
        rod(g, [0, y - 0.05, 0], [r * cos(a), y, r * sin(a)], 0.024, '#7a6552', 0.5, 5)
        for (const q of [0.55, 0.95]) ball(g, r * q * cos(a), y + 0.03, r * q * sin(a), 0.22, 0.06, 0.2, pick(['#3c7a44', '#2f6b3f', '#4d8b4c']))
        if (i % 3 === 0) shaft(g, r * 0.7 * cos(a), y + 0.14, r * 0.7 * sin(a), 0.03, 0.15, '#a9824c', 0.8, 6)
      }
    },
    hinoki(g) {
      shaft(g, 0, 1.2, 0, 0.13, 2.4, '#a3623f', 0.3, 9)
      for (let i = 0; i < 11; i++) rod(g, [0.13 * cos(i * 2.4), 0, 0.13 * sin(i * 2.4)], [0.08 * cos(i * 2.4), 1.3, 0.08 * sin(i * 2.4)], 0.022, pick(['#8c4f31', '#b87a54']), 0.5, 4)
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4, y = 0.95 + i * 0.044, r = 0.42 * (1 - i / 46)
        ball(g, r * cos(a), y, r * sin(a), 0.27 - i * 0.003, 0.12, 0.25 - i * 0.003, pick(['#3e7f45', '#2f6f3d', '#5b9850', '#4a8b49']))
      }
      // 倒木與小苗
      const log = rod(g, [-0.35, 0.09, 0.5], [0.5, 0.1, 0.62], 0.095, '#6e4a33', 0.9, 8)
      log.castShadow = true
      for (let i = 0; i < 7; i++) {
        ball(g, -0.28 + i * 0.12, 0.17, 0.52 + i * 0.015, 0.07, 0.025, 0.06, '#7aa44a')
        if (i % 2 === 0) shaft(g, -0.28 + i * 0.12, 0.26, 0.52 + i * 0.015, 0.035, 0.15, '#4c9a4c', 0, 5)
      }
    },
    rform(g) {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26, x = 0.34 * cos(a), z = 0.3 * sin(a)
        rod(g, [0, 0, 0], [x * 0.55, 0.42, z * 0.55], 0.04, '#8a6a50', 0.7, 6)
        rod(g, [x * 0.55, 0.42, z * 0.55], [x, 0.85 + 0.1 * sin(i * 3), z], 0.028, '#8a6a50', 0.5, 6)
        const y = 0.86 + 0.1 * sin(i * 3)
        ball(g, x, y - 0.04, z, 0.2, 0.12, 0.2, '#3a7440', 1)
        for (let k = 0; k < 16; k++) leaf(g, [x, y, z], [x + 0.24 * cos(k * 2.4), y + 0.06 - 0.004 * k, z + 0.24 * sin(k * 2.4)], 0.034, pick(['#2f6c3b', '#4b8b45', '#3b7a40']))
        for (let k = 0; k < 6; k++) blossom(g, [x + 0.05 * cos(k), y + 0.05, z + 0.05 * sin(k)], V(cos(k * 1.05) * 0.8, 1, sin(k * 1.05) * 0.8), 0.13, ['#ffffff', '#fff0f5', '#ffe1ec'])
      }
    },
    spruce(g) {
      fir(g, 0, 0, 0, 2.55, ['#2b5f5a', '#36706a', '#3f7f75'], false)
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4, y = 0.85 + i * 0.034, r = 0.5 * (1 - i / 50)
        rod(g, [0, y + 0.08, 0], [r * cos(a), y - 0.06, r * sin(a)], 0.07, pick(['#2b5f5a', '#36706a', '#47897d']), 0.05, 5)
        if (i % 6 === 0) shaft(g, r * 0.95 * cos(a), y - 0.14, r * 0.95 * sin(a), 0.03, 0.15, '#b07a45', 0.7, 6)
      }
    },
    gentian(g) {
      for (let i = 0; i < 7; i++) ball(g, 0.24 * cos(i * 2.4), -0.01, 0.2 * sin(i * 2.4), 0.09, 0.05, 0.08, pick(['#8a918c', '#6c7a72']))
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4, r = 0.055 * Math.sqrt(i), x = r * cos(a), z = r * sin(a)
        for (let k = 0; k < 5; k++) leaf(g, [x, 0, z], [x + 0.045 * cos(k * 1.26), 0.045, z + 0.045 * sin(k * 1.26)], 0.012, '#4f8d45')
        blossom(g, [x, 0.035, z], V(cos(a) * 0.4, 1, sin(a) * 0.4), 0.085, ['#3c55c9', '#5b6fe0', '#4a3fb4'])
      }
    },
    juniper(g) {
      for (let i = 0; i < 8; i++) {
        const a = i * 0.8, r = 0.42 + 0.1 * sin(i * 5)
        let last = [0, 0.02, 0]
        for (let j = 1; j <= 4; j++) {
          const t = j / 4, q = [r * t * cos(a + 0.5 * sin(j)), 0.1 + 0.09 * sin(j * 1.7 + i), r * t * sin(a + 0.5 * sin(j))]
          rod(g, last, q, 0.032 - j * 0.004, pick(['#b9b2a4', '#9d9484', '#8a6f58']), 0.8, 5)
          if (j > 1) ball(g, q[0], q[1] + 0.06, q[2], 0.13, 0.075, 0.12, pick(['#3f7a5c', '#568f67', '#2f6a51']))
          last = q
        }
      }
      rod(g, [0, 0, 0], [0.18, 0.46, -0.05], 0.03, '#d5cec0', 0.3, 5)
      rod(g, [0.09, 0.24, -0.02], [-0.08, 0.42, 0.05], 0.018, '#d5cec0', 0.3, 5)
    },
    edel(g) {
      for (let i = 0; i < 9; i++) ball(g, 0.22 * cos(i * 2.4), -0.01, 0.2 * sin(i * 2.4), 0.1, 0.055, 0.08, pick(['#8b9498', '#a5aaa8', '#6f7a7c']))
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4, r = 0.058 * Math.sqrt(i), x = r * cos(a), z = r * sin(a), h = 0.09 + 0.02 * sin(i * 4)
        rod(g, [x, 0, z], [x, h, z], 0.006, '#9fb08a', 1, 4)
        for (let k = 0; k < 8; k++) leaf(g, [x, h, z], [x + 0.052 * cos(k * 0.785), h + 0.008, z + 0.052 * sin(k * 0.785)], 0.012, k % 2 ? '#f7f8f0' : '#e4e8dc')
        for (let k = 0; k < 4; k++) ball(g, x + 0.011 * cos(k * 1.57), h + 0.012, z + 0.011 * sin(k * 1.57), 0.009, 0.007, 0.009, '#e8c22d')
      }
    },
  }
  for (const s of species)
    if (s.k) {
      const [x, z, dy, size] = spots[s.id], p = at(x, z)
      const g = group(terrain, p.x, p.y, p.z)
      build[s.id](g)
      plantAt[s.id] = { p: p.clone().add(V(0, dy, 0)), size, i: s.st }
      hit.push({ p: plantAt[s.id].p, r: size * 0.19, type: 'species', name: s.name, i: s.id })
    }
  api.plantShot = (i, k) => {
    const q = plantAt[byStop(i)[k].id]
    return { p: q.p.clone(), size: q.size, yaw: i % 2 ? -0.5 : 0.45, pitch: q.size < 1.2 ? 0.75 : 0.45 }
  }

  // ───────────────────────── 看板 ─────────────────────────
  setBatch(false)
  const screens = []
  function screen(parent, w, h, x, y, z, draw, every = 0, res = 340) {
    const c = document.createElement('canvas')
    c.width = Math.round(w * res)
    c.height = Math.round(h * res)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const m = pane(parent, w, h, x, y, z, 0, 0, new T.MeshBasicMaterial({ map: tex, toneMapped: false }))
    const s = {
      m, every, last: -9,
      paint(t = 0) {
        const g = c.getContext('2d')
        g.save()
        draw(g, c.width, c.height, t)
        g.restore()
        tex.needsUpdate = true
      },
    }
    s.paint()
    screens.push(s)
    return s
  }
  const colors = ['#e0963f', '#a9c244', '#36b6a4', '#5b9be6', '#c07fd0']
  const text = (g, s, x, y, px, color = '#e9fbf4', weight = 700, align = 'left') => {
    g.font = weight + ' ' + px + 'px ' + FONT
    g.fillStyle = color
    g.textAlign = align
    g.fillText(s, x, y)
  }
  const local = (i) => tempAt(stops[i].alt, env.warm)

  // 主看板：五站氣溫、風、霧與增溫情境
  const [bx, bz] = [-2.05, 2.75]
  const board = group(scene, bx, height(bx, bz), bz)
  for (const k of [-1, 1]) shaft(board, k * 0.52, 0.42, -0.03, 0.03, 0.95, '#3b4d49')
  box(board, 0, 0.98, -0.035, 1.3, 0.78, 0.05, '#1c3835')
  box(board, 0, 1.41, 0.02, 1.36, 0.05, 0.2, '#c94727')
  screen(board, 1.22, 0.7, 0, 0.98, 0, (g, w, h, t) => {
    g.fillStyle = '#0d2b2a'
    g.fillRect(0, 0, w, h)
    text(g, '垂直生態看板', 16, 34, 24)
    text(g, '教學模擬', w - 16, 32, 15, '#8fc4b8', 500, 'right')
    stops.forEach((s, i) => {
      const y = 62 + i * 25, v = local(i)
      text(g, s.zone, 16, y + 8, 15, '#cfe9e1', 500)
      g.fillStyle = '#1d4543'
      g.fillRect(132, y - 5, 190, 13)
      g.fillStyle = colors[i]
      g.fillRect(132, y - 5, max(3, (v / 32) * 190), 13)
      text(g, v.toFixed(1) + '°', w - 16, y + 8, 16, '#fff', 700, 'right')
    })
    const blink = sin(t * 4) > 0
    g.fillStyle = blink ? '#7ef0b4' : '#2c6a55'
    g.beginPath()
    g.arc(22, h - 20, 5, 0, tau)
    g.fill()
    text(g, '風 ' + env.wind + ' m/s', 36, h - 14, 15, '#a9ded1', 600)
    text(g, '霧 ' + env.fog + '%', 160, h - 14, 15, '#a9ded1', 600)
    text(g, '增溫 +' + env.warm + '°C', w - 16, h - 14, 15, env.warm ? '#ffb27d' : '#a9ded1', 700, 'right')
  }, 0.5)
  bake(board, [], true)
  hit.push({ p: at(bx, bz, 1), r: 0.55, type: 'lab', name: '垂直生態看板', i: 9 })

  // 每站解說牌
  stops.forEach((s, i) => {
    const sign = i % 2 ? 1 : -1, x = s.spot[0] + sign * 0.78, z = s.spot[1] + 0.5
    const g = group(scene, x, height(x, z), z)
    g.rotation.y = -sign * 0.18
    shaft(g, 0, 0.17, -0.02, 0.018, 0.4, '#6b4b33')
    box(g, 0, 0.47, -0.015, 0.46, 0.31, 0.025, '#5a3d29')
    screen(g, 0.42, 0.27, 0, 0.47, 0, (c, w, h) => {
      c.fillStyle = '#fffdf2'
      c.fillRect(0, 0, w, h)
      c.fillStyle = colors[i]
      c.fillRect(0, 0, w, 52)
      text(c, s.zone, 14, 37, 30, '#12302a')
      text(c, s.name, 14, 100, 34, '#12423a')
      text(c, s.alt.toLocaleString() + ' m', 14, 142, 27, '#4b6a62', 600)
      text(c, local(i).toFixed(1) + '°C', w - 14, 142, 27, env.warm ? '#c94727' : '#12423a', 700, 'right')
    }, 0, 640)
    bake(g)
    hit.push({ p: V(x, height(x, z) + 0.47, z), r: 0.19, type: 'plant', name: s.zone + '解說牌', i })
  })

  // ───────────────────────── 運轉設備 ─────────────────────────
  const dev = {}
  /** k：0（低速）到 1（高速），由 GSAP 補間 */
  function device(id, g, dy, size, follow = false, r = size * 0.2) {
    dev[id] = { g, k: 0, on: false, size, follow, up: V(0, dy, 0), angle: 0 }
    hit.push({ p: V(), o: g, up: dev[id].up, r, type: 'device', name: devices[id].name, i: id })
    return dev[id]
  }
  const spin = (id, dt, slow, fast) => (dev[id].angle += dt * (slow + (fast - slow) * dev[id].k))

  // 保種溫室：骨架、玻璃、天窗、風扇、噴霧、層架幼苗
  {
    const g = group(scene, 2.75, height(2.75, 4.05), 4.05)
    box(g, 0, 0.05, 0, 1.36, 0.12, 0.92, '#8a7a68')
    for (const x of [-0.62, 0, 0.62]) for (const z of [-0.4, 0.4]) box(g, x, 0.4, z, 0.035, 0.66, 0.035, '#f1f4ec')
    for (const z of [-0.4, 0.4]) box(g, 0, 0.72, z, 1.28, 0.035, 0.035, '#f1f4ec')
    box(g, 0, 0.98, 0, 1.28, 0.035, 0.035, '#f1f4ec')
    for (const x of [-0.62, 0, 0.62]) for (const k of [-1, 1]) rod(g, [x, 0.72, 0.4 * k], [x, 0.98, 0], 0.015, '#f1f4ec', 1, 4)
    for (const z of [-0.2, 0.18]) {
      box(g, 0.02, 0.27, z, 1.08, 0.03, 0.2, '#a9764c')
      for (let i = 0; i < 7; i++) {
        const x = -0.45 + i * 0.155
        shaft(g, x, 0.32, z, 0.036, 0.07, '#c0683f', 1.25, 7)
        for (let k = 0; k < 4; k++) leaf(g, [x, 0.35, z], [x + 0.06 * cos(k * 1.6 + i), 0.45, z + 0.06 * sin(k * 1.6 + i)], 0.018, pick(['#4d9a46', '#6db155', '#3a8450']))
      }
    }
    const fan = group(g, 0.645, 0.52, 0)
    for (let i = 0; i < 4; i++) box(fan, 0, 0.055 * cos(i * 1.57), 0.055 * sin(i * 1.57), 0.012, 0.07 + 0.03 * abs(cos(i * 1.57)), 0.05 + 0.02 * abs(sin(i * 1.57)), '#4b6f74')
    const vents = [-0.31, 0.31].map((x) => {
      const v = group(g, x, 0.985, 0)
      box(v, 0, 0, 0.23, 0.58, 0.015, 0.46, '#dff4f2')
      return v
    })
    bake(g, [fan, ...vents], true)
    bake(fan)
    vents.forEach((v) => bake(v))
    pane(g, 1.26, 0.62, 0, 0.42, 0.4)
    pane(g, 1.26, 0.62, 0, 0.42, -0.4)
    for (const k of [-1, 1]) pane(g, 0.8, 0.62, 0.63 * k, 0.42, 0, PI / 2)
    pane(g, 1.28, 0.47, 0, 0.85, -0.2, 0, 0.995)
    const d = device('greenhouse', g, 0.45, 3, false, 0.6)
    const mist = particles(26, 0.05, '#ffffff', 0.55)
    g.add(mist)
    animated.push((t, dt) => {
      fan.rotation.x = spin('greenhouse', dt, 0.8, 16)
      vents.forEach((v) => (v.rotation.x = 0.576 - d.k * 0.95))
      mist.visible = d.k > 0.03
      if (mist.visible)
        mist.each((i, p) => p.set(-0.55 + ((i * 0.37) % 1.1), 0.68 - ((t * 0.35 + i * 0.13) % 0.42), -0.3 + ((i * 0.53) % 0.6)))
    })
  }
  function particles(n, size, color, opacity) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
    const o = new T.Points(geo, new T.PointsMaterial({ size: 5, sizeAttenuation: false, map: puff(), color, transparent: true, opacity, depthWrite: false }))
    o.frustumCulled = false
    const v = V()
    o.each = (fn) => {
      const a = geo.attributes.position
      for (let i = 0; i < n; i++) {
        fn(i, v)
        a.setXYZ(i, v.x, v.y, v.z)
      }
      a.needsUpdate = true
    }
    o.scaleBy = size
    return o
  }
  function puff() {
    if (puff.tex) return puff.tex
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 2, 64, 64, 64)
    q.addColorStop(0, 'rgba(255,255,255,1)')
    q.addColorStop(0.45, 'rgba(255,255,255,.55)')
    q.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = q
    g.fillRect(0, 0, 128, 128)
    return (puff.tex = new T.CanvasTexture(c))
  }

  // 溪流水車
  {
    const z = 1.95, x = river(z) + 0.5, g = group(scene, x, height(river(z), z) + 0.36, z)
    const wheel = group(g)
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12, c = cos(a), s = sin(a)
      for (const k of [-0.09, 0.09]) {
        rod(wheel, [0, 0, k], [0.4 * c, 0.4 * s, k], 0.012, '#7b4f30', 1, 4)
        rod(wheel, [0.4 * c, 0.4 * s, k], [0.4 * cos(a + tau / 12), 0.4 * sin(a + tau / 12), k], 0.018, '#8f5f3a', 1, 4)
      }
      box(wheel, 0.4 * c, 0.4 * s, 0, 0.11, 0.022, 0.2, '#a87345').rotation.z = a
    }
    rod(wheel, [0, 0, -0.24], [0, 0, 0.24], 0.026, '#4a3524')
    bake(wheel)
    for (const k of [-0.22, 0.22]) rod(g, [0.12, -0.5, k], [0, 0.04, k], 0.028, '#5d3f28')
    box(g, 0.62, 0.02, -0.02, 0.42, 0.42, 0.4, '#d9c19a')
    box(g, 0.62, 0.27, -0.02, 0.52, 0.09, 0.5, '#b5472c')
    const meter = screen(g, 0.3, 0.2, 0.62, 0.06, 0.185, (c, w, h) => {
      c.fillStyle = '#0f3140'
      c.fillRect(0, 0, w, h)
      text(c, '水力發電', 10, 32, 24, '#9fe0ef')
      text(c, (1.2 + dev.wheel?.k * 3.4 || 1.2).toFixed(1) + ' kW', 10, 82, 40, '#fff')
      text(c, '水位 ' + (0.42 + (dev.wheel?.k || 0) * 0.35).toFixed(2) + ' m', 10, 116, 20, '#9fe0ef', 500)
    }, 0.6, 620)
    bake(g, [wheel, meter.m], true)
    device('wheel', g, 0, 2.3, false, 0.42)
    animated.push((t, dt) => (wheel.rotation.z = -spin('wheel', dt, 0.7, 4)))
  }

  // 霧水收集網：量筒水位隨霧量與運轉狀態改變
  {
    const g = group(scene, -4.7, height(-4.7, -0.35), -0.35)
    g.rotation.y = 0.25
    for (const x of [-0.55, 0.55]) shaft(g, x, 0.62, 0, 0.022, 1.4, '#efe9d3')
    box(g, 0, 0.44, 0.03, 1.12, 0.035, 0.07, '#5d8f93')
    box(g, 0, 1.24, 0, 1.12, 0.02, 0.02, '#efe9d3')
    rod(g, [0.3, 0.44, 0.03], [0.3, 0.24, 0.12], 0.012, '#5d8f93', 1, 5)
    bake(g, [], true)
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const q = c.getContext('2d')
    q.strokeStyle = 'rgba(245,255,255,.95)'
    q.lineWidth = 2
    for (let i = 0; i <= 128; i += 8) {
      q.beginPath()
      q.moveTo(i, 0)
      q.lineTo(i, 128)
      q.moveTo(0, i)
      q.lineTo(128, i)
      q.stroke()
    }
    const tex = new T.CanvasTexture(c)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.repeat.set(3, 2)
    pane(g, 1.08, 0.78, 0, 0.84, 0, 0, 0, new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false }))
    const tube = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.3, 14), glass), water = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 1, 14), new T.MeshLambertMaterial({ color: '#35a9d6' }))
    tube.position.set(0.3, 0.15, 0.14)
    g.add(tube, water)
    const drops = particles(18, 0.03, '#bff2ff', 0.95)
    g.add(drops)
    const d = device('fognet', g, 0.65, 2.7, false, 0.5)
    animated.push((t) => {
      const wet = min(1, env.fog / 100 + d.k * 0.75), h = 0.03 + 0.25 * wet
      water.scale.y += (h - water.scale.y) * 0.04
      water.position.set(0.3, 0.005 + water.scale.y / 2, 0.14)
      drops.each((i, p) => p.set(-0.5 + ((i * 0.31) % 1), 1.2 - ((t * (0.12 + wet * 0.45) + i * 0.17) % 0.74), 0.03))
      drops.material.opacity = 0.2 + wet * 0.8
    })
    d.read = () => '集水量 ' + (min(1, env.fog / 100 + d.k * 0.75) * 480).toFixed(0) + ' mL'
  }

  // 風力發電機
  {
    const g = group(scene, -3.7, height(-3.7, -2.4), -2.4)
    shaft(g, 0, 1.2, 0, 0.075, 2.5, '#f7f7f0', 0.55, 12)
    box(g, 0, 2.47, -0.02, 0.15, 0.14, 0.32, '#e6e9e2')
    const rotor = group(g, 0, 2.47, 0.19)
    ball(rotor, 0, 0, 0, 0.065, 0.065, 0.07, '#d0553a', 1)
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3
      leaf(rotor, [0, 0, 0], [cos(a), sin(a), 0.01], 0.07, '#ffffff', V(0, 0, 1))
    }
    bake(rotor)
    bake(g, [rotor], true)
    device('turbine', g, 1.7, 4.6, false, 0.75)
    animated.push((t, dt) => (rotor.rotation.z = -spin('turbine', dt * (0.25 + env.wind / 5), 1.4, 5.5)))
    dev.turbine.read = () => '輸出 ' + (0.6 + env.wind * 0.28 + dev.turbine.k * 3.2).toFixed(1) + ' kW'
  }

  // 氣象雷達與回波螢幕
  {
    const g = group(scene, 6.25, height(6.25, -0.75), -0.75)
    shaft(g, 0, 0.6, 0, 0.24, 1.3, '#f3f1e6', 0.8, 10)
    shaft(g, 0, 1.28, 0, 0.3, 0.06, '#c9d2cf', 1, 12)
    box(g, 0, 0.27, 0.23, 0.16, 0.34, 0.05, '#4b7d84')
    const dish = group(g, 0, 1.32, 0)
    shaft(dish, 0, 0.09, 0, 0.035, 0.2, '#7d8b8a')
    const bowl = new T.Mesh(new T.SphereGeometry(0.33, 18, 8, 0, tau, 0, 0.95), new T.MeshStandardMaterial({ color: '#fbfbf5', side: T.DoubleSide, flatShading: true, roughness: 0.7 }))
    bowl.rotation.x = -PI / 2 + 0.2
    bowl.position.set(0, 0.28, 0.24)
    dish.add(bowl)
    rod(dish, [0, 0.28, -0.05], [0, 0.32, 0.26], 0.012, '#d0553a')
    bake(dish)
    const sweep = screen(g, 0.34, 0.34, 0, 0.72, 0.232, (c, w, h, t) => {
      c.fillStyle = '#06251f'
      c.fillRect(0, 0, w, h)
      const r = w / 2 - 6, a = t * (1 + (dev.radar?.k || 0) * 3)
      c.translate(w / 2, h / 2)
      c.strokeStyle = '#2f8d6c'
      c.lineWidth = 2
      for (const k of [1, 0.66, 0.33]) {
        c.beginPath()
        c.arc(0, 0, r * k, 0, tau)
        c.stroke()
      }
      for (let i = 0; i < 9; i++) {
        const b = i * 2.4 + 0.6, q = r * (0.25 + 0.07 * i), fade = 1 - (((a - b) % tau) + tau) % tau / tau
        c.fillStyle = 'rgba(' + (i % 3 ? '120,240,150' : '255,205,90') + ',' + fade * min(1, 0.35 + env.fog / 90) + ')'
        c.beginPath()
        c.arc(q * cos(b), q * sin(b), 7 + (i % 4) * 4, 0, tau)
        c.fill()
      }
      c.fillStyle = 'rgba(110,255,180,.35)'
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, r, a - 0.5, a)
      c.fill()
    }, 0.09, 380)
    bake(g, [dish, sweep.m], true)
    device('radar', g, 0.85, 3, false, 0.42)
    animated.push((t, dt) => (dish.rotation.y = spin('radar', dt, 0.55, 2.6)))
  }

  // 開頂式增溫罩
  {
    const g = group(scene, -1.05, height(-1.05, -1), -1)
    const hot = new T.MeshStandardMaterial({ color: '#ffb27a', transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, roughness: 0.2 })
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6, b = a + tau / 6
      rod(g, [0.36 * cos(a), 0, 0.36 * sin(a)], [0.25 * cos(a), 0.34, 0.25 * sin(a)], 0.01, '#eef4ef', 1, 4)
      rod(g, [0.25 * cos(a), 0.34, 0.25 * sin(a)], [0.25 * cos(b), 0.34, 0.25 * sin(b)], 0.009, '#eef4ef', 1, 4)
      const q = new T.BufferGeometry()
      const c = [[0.36, 0, a], [0.36, 0, b], [0.25, 0.34, b], [0.36, 0, a], [0.25, 0.34, b], [0.25, 0.34, a]]
      q.setAttribute('position', new T.Float32BufferAttribute(c.flatMap(([r, y, e]) => [r * cos(e), y, r * sin(e)]), 3))
      q.computeVertexNormals()
      g.add(new T.Mesh(q, hot))
      ball(g, 0.15 * cos(a + 0.4), 0.03, 0.15 * sin(a + 0.4), 0.06, 0.045, 0.06, pick(['#6b8f58', '#8aa568']))
      blossom(g, [0.13 * cos(a), 0.05, 0.13 * sin(a)], V(0, 1, 0), 0.055, ['#ffd9e6', '#ffffff'])
    }
    rod(g, [0.42, 0, 0.1], [0.42, 0.3, 0.1], 0.01, '#495c58')
    box(g, 0.42, 0.32, 0.1, 0.09, 0.07, 0.03, '#e2e8df')
    bake(g, [], true)
    const d = device('otc', g, 0.18, 1.5, false, 0.32)
    animated.push(() => (hot.opacity = 0.34 + d.k * 0.3))
    d.read = () => '罩內 ' + (local(4) + 0.4 + d.k * 1.5).toFixed(1) + '°C／罩外 ' + local(4).toFixed(1) + '°C'
  }

  // 自動氣象站沿用 island.js 的測風桿
  {
    const g = group(scene, -1.2, 2.15, 2.85)
    const d = device('mast', g, 0.85, 2.8, false, 0.3)
    d.read = () => '風速 ' + env.wind + ' m/s'
    const ping = new T.Mesh(new T.TorusGeometry(0.12, 0.012, 6, 28), new T.MeshBasicMaterial({ color: '#ffd23e', transparent: true }))
    ping.position.y = 1.44
    ping.rotation.x = PI / 2
    g.add(ping)
    animated.push((t) => {
      const a = (t * (0.35 + d.k)) % 1
      ping.scale.setScalar(0.5 + a * 3)
      ping.material.opacity = (1 - a) * (0.35 + d.k * 0.5)
    })
  }

  // 樹冠無人機
  {
    const g = group(scene), props = []
    box(g, 0, 0, 0, 0.2, 0.07, 0.15, '#f1f3ee')
    ball(g, 0, -0.055, 0.06, 0.04, 0.04, 0.04, '#20333a', 1)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        rod(g, [0, 0, 0], [a * 0.19, 0.03, b * 0.17], 0.012, '#3c4a4c', 1, 4)
        const p = group(g, a * 0.19, 0.055, b * 0.17)
        box(p, 0, 0, 0, 0.2, 0.008, 0.022, '#e2622f')
        bake(p)
        props.push(p)
      }
    bake(g, props)
    const beam = new T.Mesh(new T.ConeGeometry(0.62, 1.9, 24, 1, true), new T.MeshBasicMaterial({ color: '#7dffc0', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }))
    beam.position.y = -1
    g.add(beam)
    const d = device('drone', g, 0, 3.4, true, 0.3)
    animated.push((t, dt) => {
      const a = spin('drone', dt, 0.24, 0.13)
      g.position.set(-2.9 + 1.1 * cos(a), 7.9 + 0.22 * sin(t * 1.1) - d.k * 0.2, 0.5 + 1.05 * sin(a))
      g.rotation.y = -a
      g.rotation.z = 0.08 * sin(t * 1.7)
      props.forEach((p, i) => (p.rotation.y = t * 26 * (i % 2 ? 1 : -1)))
      beam.material.opacity = d.k * (0.2 + 0.1 * sin(t * 5))
    })
    d.read = () => '健康指數 ' + (0.78 - env.warm * 0.05).toFixed(2)
  }

  // 海岸調查船
  {
    const g = group(scene)
    const hull = shaft(g, 0, 0.09, 0, 0.3, 0.22, '#1f6f78', 1.25, 8)
    hull.scale.set(0.24, 0.22, 0.6)
    box(g, 0, 0.22, 0.02, 0.42, 0.035, 1.02, '#e8d3a5')
    box(g, 0, 0.39, -0.14, 0.32, 0.3, 0.42, '#fffaf0')
    box(g, 0, 0.56, -0.14, 0.4, 0.045, 0.52, '#d9532f')
    box(g, 0, 0.42, 0.075, 0.26, 0.13, 0.02, '#2f5f6b')
    for (const k of [-1, 1]) box(g, k * 0.163, 0.42, -0.14, 0.02, 0.13, 0.3, '#2f5f6b')
    shaft(g, 0, 0.84, -0.2, 0.012, 0.55, '#54605e')
    box(g, 0.1, 1.02, -0.2, 0.19, 0.11, 0.012, '#f2b632')
    ball(g, 0.1, 0.3, 0.36, 0.05, 0.05, 0.05, '#e4562f', 1)
    bake(g)
    const wake = particles(26, 0.05, '#ffffff', 0.7)
    scene.add(wake)
    const d = device('boat', g, 0.4, 4, true, 0.55)
    const where = (a) => [12.4 * cos(a), 7.4 * sin(a)]
    animated.push((t, dt) => {
      const a = spin('boat', dt, 0.035, 0.14) + 1.15, [x, z] = where(a), [x2, z2] = where(a + 0.02)
      g.position.set(x, 0.04 + 0.03 * sin(t * 1.6), z)
      g.rotation.set(0.03 * sin(t * 1.3), Math.atan2(x2 - x, z2 - z), 0.05 * sin(t * 1.9))
      wake.each((i, p) => {
        const [u, v] = where(a - 0.05 - i * (0.005 + d.k * 0.006)), s = (i % 2 ? 1 : -1) * i * 0.014
        p.set(u + s, 0.05, v + s)
      })
    })
  }

  // 生態纜車
  {
    const low = V(7.05, 0, 0.3), top = V(1.9, 0, 1.35)
    low.y = height(low.x, low.z)
    top.y = height(top.x, top.z)
    const px = 4.75, pz = 0.42, py = height(px, pz), mid = V(px, max(py + 1.5, 5.9), pz)
    const A = low.clone().add(V(-0.1, 1.15, 0)), B = top.clone().add(V(0, 1.25, 0))
    const line = new T.CatmullRomCurve3([A, A.clone().lerp(mid, 0.5).add(V(0, -0.16, 0)), mid, mid.clone().lerp(B, 0.5).add(V(0, -0.08, 0)), B])
    const g = group(scene)
    for (const [p, w] of [[low, 0.9], [top, 0.62]]) {
      box(g, p.x + 0.1, p.y + 0.06, p.z, w, 0.16, 0.66, '#87796a')
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, p.x + 0.1 + a * w * 0.42, p.y + 0.66, p.z + b * 0.27, 0.055, 1.15, 0.055, '#f4e7c8')
      box(g, p.x + 0.1, p.y + 1.27, p.z, w * 1.15, 0.08, 0.82, '#2f7c86')
      box(g, p.x + 0.1, p.y + 0.36, p.z - 0.24, w * 0.8, 0.45, 0.04, '#d9b98a')
    }
    shaft(g, px, (py + mid.y) / 2, pz, 0.045, mid.y - py + 0.15, '#7d8b8a')
    box(g, px, mid.y + 0.03, pz, 0.05, 0.04, 0.34, '#7d8b8a')
    for (const s of [-0.08, 0.08]) {
      let last
      for (let i = 0; i <= 26; i++) {
        const p = line.getPoint(i / 26)
        if (last) rod(g, last, [p.x, p.y, p.z + s], 0.007, '#3f4a4b', 1, 4)
        last = [p.x, p.y, p.z + s]
      }
    }
    bake(g, [], true)
    const cars = ['#e4562f', '#f2b632'].map((c, i) => {
      const o = group(scene)
      rod(o, [0, 0, 0], [0, -0.2, 0], 0.012, '#3f4a4b', 1, 4)
      box(o, 0, -0.22, 0, 0.3, 0.04, 0.24, c)
      box(o, 0, -0.52, 0, 0.3, 0.14, 0.24, c)
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(o, a * 0.138, -0.34, b * 0.108, 0.02, 0.24, 0.02, c)
      if (!i) for (const x of [-0.06, 0.07]) {
        ball(o, x, -0.33, 0, 0.042, 0.048, 0.042, '#f2b27e', 1)
        shaft(o, x, -0.43, 0, 0.05, 0.12, i ? '#3b7fb0' : pick(['#3b7fb0', '#7b5fc0']), 0.8)
      }
      bake(o)
      return o
    })
    const d = device('cable', cars[0], -0.3, 3.4, true, 0.34)
    d.t = 0
    animated.push((t, dt) => {
      d.t = (d.t + dt * (0.03 + d.k * 0.07)) % 2
      const ping = (u) => (u < 1 ? u : 2 - u)
      cars.forEach((o, i) => {
        const u = ping((d.t + i) % 2), e = u * u * (3 - 2 * u)
        o.position.copy(line.getPoint(e)).add(V(0, -0.01, i ? -0.08 : 0.08))
        o.rotation.z = 0.05 * sin(t * 1.5 + i)
      })
    })
    /** 從山腳站重新出發 */
    d.board = () => (d.t = 0)
    d.read = () => '目前海拔約 ' + Math.round(altitude(cars[0].position.y - 0.9) / 10) * 10 + ' m'
    d.height = () => cars[0].position.y
  }

  api.devices = dev
  api.shot = (id) => {
    const d = dev[id]
    if (!d) return null
    const p = V()
    return { p: () => d.g.getWorldPosition(p).clone().add(d.up), size: d.size, follow: d.follow, yaw: id === 'turbine' ? 0.3 : -0.2, pitch: id === 'drone' ? 0.3 : 0.42 }
  }
  api.toggle = (id, v) => {
    const d = dev[id]
    d.on = v ?? !d.on
    gsap.to(d, { k: d.on ? 1 : 0, duration: 1.2, ease: 'power2.inOut' })
    return d.on
  }
  api.reading = (id) => dev[id].read?.() ?? { greenhouse: () => '室溫 ' + (30.5 + env.warm - dev.greenhouse.k * 4.2).toFixed(1) + '°C', boat: () => '航速 ' + (3 + dev.boat.k * 7).toFixed(1) + ' 節', wheel: () => '發電 ' + (1.2 + dev.wheel.k * 3.4).toFixed(1) + ' kW', radar: () => '每分鐘 ' + (5 + dev.radar.k * 20).toFixed(0) + ' 轉' }[id]()

  // ───────────────────────── 步道訪客 ─────────────────────────
  function figure(coat, pants, hat, skin = '#f0b487', s = 1) {
    const g = group(scene), legs = [], arms = []
    g.scale.setScalar(s)
    for (const k of [-1, 1]) {
      const l = group(g, k * 0.05, 0.27, 0)
      rod(l, [0, 0, 0], [0, -0.21, 0], 0.042, pants)
      box(l, 0, -0.235, 0.02, 0.078, 0.07, 0.14, '#3a332c')
      legs.push(l)
      const a = group(g, k * 0.105, 0.42, 0)
      rod(a, [0, 0, 0], [k * 0.05, -0.16, 0.015], 0.036, coat)
      ball(a, k * 0.054, -0.185, 0.02, 0.036, 0.04, 0.036, skin, 1)
      arms.push(a)
    }
    shaft(g, 0, 0.34, 0, 0.112, 0.21, coat, 0.88)
    box(g, 0, 0.35, -0.11, 0.17, 0.2, 0.08, hat)
    ball(g, 0, 0.545, 0, 0.108, 0.126, 0.106, skin, 2)
    ball(g, 0, 0.592, -0.028, 0.115, 0.115, 0.11, '#33281f', 1)
    for (const k of [-1, 1]) ball(g, k * 0.042, 0.545, 0.096, 0.012, 0.016, 0.008, '#262120', 1)
    shaft(g, 0, 0.64, 0.02, 0.15, 0.02, hat, 1, 14)
    shaft(g, 0, 0.675, 0, 0.108, 0.075, hat, 0.75, 12)
    ;[...legs, ...arms].forEach((o) => bake(o))
    bake(g, [...legs, ...arms])
    return { g, legs, arms }
  }
  const crowd = []
  const looks = [
    ['#f4f6ef', '#2f4d7d', '#e8b33a', 0, 0.1, 0.92], ['#e8638c', '#33507a', '#f5dcc0', 0, 0.125, 0.9],
    ['#4f8fc0', '#54473d', '#2f5f6b', 0, 0.45, 1], ['#5d6b3c', '#3b3f3d', '#30332f', 1, 0.3, 1.04], ['#c0519b', '#454a63', '#fff3cf', 1, 0.75, 0.95],
  ]
  looks.forEach(([coat, pants, hat, path, u, s], n) => {
    const f = figure(coat, pants, hat, pick(['#f0b487', '#e2a273', '#f5c39c']), s), i = max(0, n - 1)
    Object.assign(f, { path: trails[path], u, dir: 1, i, wait: 0 })
    crowd.push(f)
    hit.push({ p: V(), o: f.g, up: V(0, 0.38, 0), r: 0.3, type: 'walker', name: walkers[i].name, i })
  })
  const tmp = V()
  animated.push((t, dt) => {
    for (const f of crowd) {
      const len = (f.len ??= f.path.getLength())
      f.wait = max(0, f.wait - dt)
      const go = f.wait ? 0 : 1
      f.u += (go * f.dir * dt * 0.17) / len
      if (f.u > 0.97 || f.u < 0.03) f.dir *= -1
      f.u = min(0.97, max(0.03, f.u))
      f.path.getPointAt(f.u, tmp)
      f.g.position.set(tmp.x, max(height(tmp.x, tmp.z), bridge(tmp.x, tmp.z)) + 0.045, tmp.z)
      // 經過解說員時稍微繞開
      for (const q of kit.people) {
        const dx = f.g.position.x - q.position.x, dz = f.g.position.z - q.position.z, l = Math.hypot(dx, dz)
        if (l < 0.42) f.g.position.z += (dz < 0 && l > 0.2 ? -1 : 1) * (0.42 - l)
      }
      const d = f.path.getTangentAt(f.u), want = go ? Math.atan2(d.x * f.dir, d.z * f.dir) : 0.1
      let diff = ((want - f.g.rotation.y + PI * 3) % tau) - PI
      f.g.rotation.y += diff * min(1, dt * 6)
      const swing = go * sin(t * 7 + f.i) * 0.55
      f.legs.forEach((l, k) => (l.rotation.x = k ? swing : -swing))
      f.arms.forEach((l, k) => (l.rotation.x = go ? (k ? -swing : swing) : k ? -2.4 + 0.3 * sin(t * 6) : 0))
    }
  })
  /** 木橋上的行走高度 */
  function bridge(x, z) {
    const k = (x - river(3.23) + 0.83) / 0.104
    return k > 0 && k < 16 && abs(z - 3.23) < 0.5 ? 1.86 + 0.22 * sin((k * PI) / 16) : -9
  }
  api.greet = (i) => crowd.filter((f) => f.i === i).forEach((f) => (f.wait = 14))
  api.walkerShot = (i) => {
    const f = crowd.find((c) => c.i === i), p = V()
    return { p: () => f.g.getWorldPosition(p).clone().add(V(0, 0.4, 0)), size: 2, follow: true, pitch: 0.35, yaw: 0.15 }
  }

  // ───────────────────────── 燈光、雲霧帶、螢火蟲 ─────────────────────────
  const posts = []
  for (const path of trails) for (let i = 1; i < 12; i++) {
    const p = path.getPointAt(i / 12), d = path.getTangentAt(i / 12)
    posts.push(at(p.x + d.z * 0.19, p.z - d.x * 0.19))
  }
  setBatch(true)
  posts.forEach((p) => shaft(terrain, p.x, p.y + 0.13, p.z, 0.014, 0.3, '#50443a'))
  setBatch(false)
  const bulbs = new T.InstancedMesh(new T.IcosahedronGeometry(0.04, 1), lamp, posts.length), m4 = new T.Matrix4()
  posts.forEach((p, i) => bulbs.setMatrixAt(i, m4.makeTranslation(p.x, p.y + 0.3, p.z)))
  scene.add(bulbs)
  // 屋舍窗戶透出燈光
  const win = new T.MeshBasicMaterial({ color: '#ffd58a', transparent: true, opacity: 0 })
  for (const [x, y, z, s, r] of [[-5.8, 1.85, 1.15, 0.83, 0.38], [5.85, 2.09, 1.15, 0.65, -0.53]]) {
    const g = group(scene, x, y, z)
    g.scale.setScalar(s)
    g.rotation.y = r
    for (const k of [-1, 1]) pane(g, 0.3, 0.32, k * 0.49, 0.67, 0.605, 0, 0, win)
  }
  const points = [[-5.4, 2.6, 2], [5.6, 2.7, 1.9], [2.75, 1.5, 4.05], [-2, 3.3, 3.2]].map(([x, y, z]) => {
    const l = new T.PointLight('#ffb45e', 0, 4.2, 1.6)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  })
  const flies = particles(70, 0.04, '#e9ff8a', 0)
  scene.add(flies)
  const flySeed = Array.from({ length: 70 }, () => {
    const x = rand() * 11 - 5.5, z = 1.6 + rand() * 3
    return [x, height(x, z) + 0.25 + rand() * 0.4, z]
  })
  // 雲霧帶：在霧林高度環繞山體，增溫時隨凝結高度上移
  const clouds = []
  for (let i = 0; i < 30; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: puff(), transparent: true, opacity: 0, depthWrite: false }))
    const a = (i / 30) * tau, w = 1.9 + rand() * 1.6
    s.scale.set(w, w * 0.42, 1)
    s.userData = { a, r: 0.92 + rand() * 0.3, y: rand() * 0.7 - 0.35, o: 0.55 + rand() * 0.45 }
    scene.add(s)
    clouds.push(s)
  }
  let belt = 4.6
  const off = new T.Color('#8b8468'), lit = new T.Color('#ffd98a'), white = new T.Color('#ffffff'), navy = new T.Color('#6f88b0')
  animated.push((t, dt) => {
    const n = env.night, want = levelOf(2100 + env.warm / LAPSE) + 0.2
    lamp.color.lerpColors(off, lit, n)
    win.opacity = n * 0.95
    points.forEach((l) => ((l.intensity = n * 5), (l.visible = n > 0.02)))
    flies.visible = n > 0.1
    if (flies.visible) {
      flies.material.opacity = n * (0.55 + 0.35 * sin(t * 2.1))
      flies.each((i, p) => {
        const [x, y, z] = flySeed[i]
        p.set(x + 0.3 * sin(t * 0.6 + i), y + 0.15 * sin(t * 0.9 + i * 2), z + 0.25 * cos(t * 0.5 + i))
      })
    }
    belt += (want - belt) * min(1, dt * 1.2)
    const wide = max(0.4, 1.25 - belt * 0.085)
    clouds.forEach((s) => {
      const u = s.userData, a = u.a + t * 0.012 * (1 + env.wind / 6)
      s.position.set(0.6 + 6.3 * wide * u.r * cos(a), belt + u.y, -0.6 + 4.6 * wide * u.r * sin(a))
      s.material.opacity = u.o * min(0.85, 0.1 + env.fog * 0.008)
      s.material.color.lerpColors(white, navy, n)
    })
  })

  // ───────────────────────── 可搬動物品與物理 ─────────────────────────
  const props = []
  function prop(id, name, kind, x, z, build, r, h) {
    const g = group(scene)
    build(g)
    bake(g)
    const home = at(x, z, h / 2)
    g.position.copy(home)
    props.push({ id, name, kind, g, home, r, h })
    hit.push({ p: V(), o: g, r: max(0.15, r * 1.5), w: 0.8, type: 'prop', name: name + '（可拖曳）', i: props.length - 1 })
  }
  seedlings.forEach((s, i) =>
    prop(s.id, s.name + '種苗', 'seedling', 1.95 + i * 0.36, 4.85 - 0.05 * abs(i - 2), (g) => {
      shaft(g, 0, -0.06, 0, 0.075, 0.13, ['#c0683f', '#d98a3d', '#9c5b3a', '#4f7f8f', '#8a6bb0'][i], 1.35, 9)
      shaft(g, 0, 0, 0, 0.09, 0.02, '#4a3524', 1, 9)
      if (i === 0) for (let k = 0; k < 9; k++) leaf(g, [0, 0, 0], [0.17 * cos(k * 0.7), 0.13, 0.17 * sin(k * 0.7)], 0.022, '#3f8a3c')
      if (i === 1) {
        rod(g, [0, 0, 0], [0, 0.2, 0], 0.008, '#719231')
        for (let k = 0; k < 8; k++) leaf(g, [0, k * 0.02, 0], [0.09 * cos(k * 2.4), k * 0.02 + 0.05, 0.09 * sin(k * 2.4)], 0.01, '#4b8a38')
        blossom(g, [0, 0.19, 0], V(0.8, 0.5, 0.6), 0.12, false)
      }
      if (i === 2) for (let k = 0; k < 6; k++) ball(g, 0.03 * cos(k * 2), 0.07 + k * 0.035, 0.03 * sin(k * 2), 0.085 - k * 0.011, 0.035, 0.08 - k * 0.011, '#3f8a48')
      if (i === 3) for (let k = 0; k < 4; k++) shaft(g, 0, 0.08 + k * 0.055, 0, 0.085 - k * 0.017, 0.09, '#1f6a55', 0, 7)
      if (i === 4) for (let k = 0; k < 6; k++) {
        rod(g, [0, 0, 0], [0.08 * cos(k), 0.07, 0.08 * sin(k)], 0.012, '#a59c8c')
        ball(g, 0.09 * cos(k), 0.08, 0.09 * sin(k), 0.05, 0.032, 0.05, '#4d8a68')
      }
    }, 0.1, 0.25),
  )
  const crate = (g) => {
    box(g, 0, 0, 0, 0.26, 0.18, 0.2, '#b98a55')
    for (const y of [-0.05, 0.05]) box(g, 0, y, 0, 0.27, 0.03, 0.21, '#8f6438')
    box(g, 0, 0.02, 0.104, 0.12, 0.07, 0.006, '#fffbe8')
  }
  prop('crate1', '種子運送箱', 'box', -0.95, 4.0, crate, 0.14, 0.18)
  prop('crate2', '採集工具箱', 'box', -0.6, 3.75, crate, 0.14, 0.18)
  prop('log', '原木段', 'log', -1.5, 4.0, (g) => {
    shaft(g, 0, 0, 0, 0.09, 0.3, '#7a5436', 1, 10)
    for (const k of [-1, 1]) shaft(g, 0, k * 0.151, 0, 0.07, 0.006, '#d8b07c', 1, 10)
  }, 0.09, 0.3)
  prop('buoy', '漂流監測浮球', 'ball', 0.95, 4.95, (g) => {
    ball(g, 0, 0, 0, 0.12, 0.12, 0.12, '#e4562f', 2)
    shaft(g, 0, 0, 0, 0.124, 0.045, '#fffaf0', 1, 14)
  }, 0.12, 0.24)
  api.props = props

  let physics, loading, holding
  const target = V()
  /** 首次搬動或做實驗時才載入 Rapier */
  api.physics = () => (loading ??= createPhysics({ height, T, scene, props, soft }).then((p) => (physics = p), (e) => {
    console.warn('物理引擎載入失敗，改用簡化動作', e)
    loading = null
    return null
  }))
  api.grab = (i) => {
    holding = props[i]
    if (holding.planted) {
      holding.planted = false
      gsap.killTweensOf(holding.g.scale)
      holding.g.scale.setScalar(1)
    }
    gsap.killTweensOf(holding.g.position)
    clearTimeout(holding.timer)
    target.copy(holding.g.position).add(V(0, 0.3, 0))
    api.physics()
    physics?.hold(holding, true)
    api.onGrab?.(holding)
  }
  api.drag = (p) => target.copy(p).add(V(0, 0.36, 0))
  api.holdingText = () => holding && holding.name + '　海拔約 ' + Math.round(altitude(height(holding.g.position.x, holding.g.position.z)) / 10) * 10 + ' m'
  const flat = (q) => gsap.to(q.g.rotation, { x: 0, y: 0, z: 0, duration: 0.4 })
  api.release = () => {
    const q = holding
    holding = null
    if (!q) return
    const { x, z } = q.g.position, y = height(x, z)
    kit.wake()
    if (q.kind === 'seedling' && api.judge) {
      const verdict = y < 0.12 ? 'sea' : api.judge(q, altitude(y))
      if (verdict === true) return plant(q, x, z)
      if (verdict === 'sea') api.onSea?.(q)
      q.timer = setTimeout(() => sendHome(q), 2600)
    }
    if (physics) physics.hold(q, false)
    else gsap.to(q.g.position, { y: max(0, y) + q.h / 2, duration: 0.6, ease: 'bounce.out' })
  }
  function plant(q, x, z) {
    q.planted = true
    physics?.park(q)
    flat(q)
    gsap.to(q.g.position, { x, y: height(x, z) + q.h / 2 - 0.03, z, duration: 0.5, ease: 'bounce.out' })
    gsap.fromTo(q.g.scale, { x: 1, y: 1, z: 1 }, { x: 1.9, y: 1.9, z: 1.9, duration: 1.3, delay: 0.35, ease: 'elastic.out(1,0.5)' })
  }
  function sendHome(q) {
    if (holding === q || q.planted) return
    physics?.park(q)
    flat(q)
    const t = gsap.timeline()
    t.to(q.g.position, { y: '+=1.2', duration: 0.35, ease: 'power2.out' })
    t.to(q.g.position, { x: q.home.x, z: q.home.z, duration: 0.7, ease: 'power2.inOut' })
    t.to(q.g.position, { y: q.home.y, duration: 0.45, ease: 'bounce.out', onComplete: () => physics?.sync(q) })
  }
  /** 不用拖曳也能完成任務：把種苗送到指定站點 */
  api.send = (i, st) => {
    const q = props[i], [sx, sz] = stops[st].spot, k = i - 2
    physics?.park(q)
    clearTimeout(q.timer)
    const x = sx + 0.15 + k * 0.12, z = sz + 0.72, y = height(x, z), verdict = api.judge(q, altitude(heights[st]))
    q.planted = false
    q.g.scale.setScalar(1)
    const t = gsap.timeline()
    t.to(q.g.position, { y: '+=2', duration: 0.4 })
    t.to(q.g.position, { x, z, y: y + 1.6, duration: 1, ease: 'power1.inOut' })
    t.to(q.g.position, { y: y + q.h / 2, duration: 0.5, ease: 'bounce.out', onComplete: () => (verdict === true ? plant(q, x, z) : (q.timer = setTimeout(() => sendHome(q), 1400))) })
    return verdict
  }
  api.resetProps = () => props.forEach((q) => {
    q.planted = false
    clearTimeout(q.timer)
    q.g.scale.setScalar(1)
    sendHome(q)
  })

  // 種子氣球（種子飛行實驗的釋放點）
  const balloon = group(scene, 8.1, 5.6, 3.4)
  ball(balloon, 0, 0.62, 0, 0.46, 0.54, 0.46, '#f2b632', 2)
  shaft(balloon, 0, 0.6, 0, 0.475, 0.12, '#e4562f', 1, 16)
  shaft(balloon, 0, 0.09, 0, 0.12, 0.16, '#e4562f', 2, 10)
  for (const a of [-1, 1]) for (const b of [-1, 1]) rod(balloon, [a * 0.1, -0.16, b * 0.1], [a * 0.16, 0.12, b * 0.16], 0.008, '#54473d', 1, 4)
  box(balloon, 0, -0.24, 0, 0.27, 0.18, 0.27, '#a87345')
  bake(balloon)
  animated.push((t) => {
    balloon.position.y = 5.6 + 0.1 * sin(t * 0.8)
    balloon.rotation.z = 0.04 * sin(t * 0.7)
  })
  hit.push({ p: V(), o: balloon, up: V(0, 0.4, 0), r: 0.55, type: 'seeds', name: '種子觀測氣球', i: 0 })
  api.seedShot = () => ({ p: V(3.2, 3.2, 3.2), size: 11, yaw: 0.05, pitch: 0.3 })
  api.dropSeeds = async (seed, wind, done) => {
    const p = await api.physics()
    if (!p) return false
    kit.wake()
    p.drop(seed, wind, balloon.position.clone().add(V(-0.1, -0.4, 0)), done)
    return true
  }
  api.clearSeeds = () => physics?.clearSeeds()

  api.refresh = () => screens.forEach((s) => s.paint(env.t))
  /** 每格更新。回傳 true 表示仍有需要重繪的動作 */
  api.update = (t, dt) => {
    if (dt) animated.forEach((fn) => fn(t, dt))
    for (const s of screens)
      if (s.every && t - s.last > s.every) {
        s.last = t
        s.paint(t)
      }
    if (holding) {
      holding.g.position.lerp(target, 0.35)
      holding.g.rotation.z *= 0.8
      holding.g.rotation.x *= 0.8
      return true
    }
    return physics?.step() ?? false
  }
  animated.forEach((fn) => fn(0, 0.016))
  return api
}
