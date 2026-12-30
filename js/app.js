/** 山嶼植境主程式：導覽流程、面板、人物對話、儀表、任務、實驗、學習紀錄與 PWA。 */
import { stops, intro } from './data.js'
import { species, byStop, more, devices, walkers, seedlings, seeds, sources, climate, stationRef, belts, tempAt, LAPSE, tour } from './content.js'
import { world } from './island.js'
import { Narrator } from './narrator.js'
import { Sound } from './sound.js'

const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const colors = ['#23895c', '#73922b', '#197968', '#327399', '#93577d']
const num = (i) => `<span class="num" style="--t:${colors[i]}">0${i + 1}</span>`
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const metres = (n) => n.toLocaleString('en-US') + ' m'
const plant = Object.fromEntries(species.map((s) => [s.id, s]))
const paths = {
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  book: 'M12 6Q7 3 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14',
  settings:
    'M4 6h7m4 0h5M4 12h2m4 0h10M4 18h10m4 0h2 M15 6a2 2 0 1 0-4 0 2 2 0 1 0 4 0M10 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0M18 18a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
  play: 'M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z',
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  next: 'M9 6l6 6-6 6',
  prev: 'M15 6l-6 6 6 6',
  back: 'M21 12H3m7-7-7 7 7 7',
  route:
    'M7 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M7 19h11a3.5 3.5 0 0 0 0-7H6a3.5 3.5 0 0 1 0-7h11M22 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  move: 'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',
  zoom: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6',
  hand: 'M8 12V4a1.7 1.7 0 0 1 3.4 0v6l2.4-.6L20 12v5l-3 5H9L3 13q.5-3 5 1z',
  home: 'M3 10l9-7 9 7v10H3zM7 16l3-4 2 2 2-3 3 5',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  full: 'M9 4H4v5M15 4h5v5M4 15v5h5M15 20h5v-5',
  chat: 'M21 11a9 8 0 1 0-15 6l-2 4 6-2q11 1 11-8M8 11h.1m3.9 0h.1m3.9 0h.1',
  close: 'M6 6l12 12M6 18 18 6',
  voice: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  check: 'M4 12l5 5L20 6',
  spark: 'M12 2l2.2 6.2L20 10l-5.8 1.9L12 18l-2.2-6.1L4 10l5.8-1.8zM19 16l.9 2.3L22 19l-2.1.8L19 22l-.9-2.2L16 19l2.1-.7z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M5 19l1.7-1.7M17.3 6.7 19 5',
  dusk: 'M3 18h18M6 14a6 6 0 0 1 12 0M12 3v3M4 8l2 1.6M20 8l-2 1.6M8 21h8',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5',
  mute: 'M3 9h4l5-5v16l-5-5H3zM17 9l5 6M22 9l-5 6',
  gear: 'M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2 19 19M5 19l2.8-2.8M16.2 7.8 19 5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sprout: 'M12 21v-9M12 12Q12 5 4 5q0 7 8 7M12 14q0-6 8-6 0 6-8 6',
  seed: 'M4 20Q4 9 15 5q6-2 5-1-1 12-12 15l-4 1M4 20l9-9M9 5H4M7 9H2',
  cable: 'M2 6l20-4M12 4v5M6 9h12v9q0 2-2 2H8q-2 0-2-2zM6 14h12',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q6 10 0 20M12 2q-6 10 0 20',
  leaf: 'M5 20Q3 6 20 4q1 16-13 14M5 21q3-8 9-11',
  download: 'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
}
const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${['play', 'pause'].includes(k) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
$$('[data-i]').forEach((e) => e.insertAdjacentHTML('afterbegin', icon(e.dataset.i)))
/** 產生按鈕。arg 會放進 data-arg */
const btn = (a, label, k = '', cls = '', arg = '') =>
  `<button data-do="${a}" ${arg !== '' ? `data-arg="${arg}"` : ''} class="${cls}" ${cls.includes('ico') ? `aria-label="${label}" title="${label}"` : ''}>${k ? icon(k) : ''}${cls.includes('ico') ? '' : label}</button>`

$('#markers').innerHTML = stops.map((s, i) => `<button class="pin" style="--t:${colors[i]}" data-n="${i}">${num(i)}${s.name}</button>`).join('')
const pins = $$('.pin'),
  panel = $('#panel'),
  player = $('#player'),
  person = $('#person'),
  dlg = $('#modal')

// ───────────────────────── 學習紀錄 ─────────────────────────
const blank = () => ({ visited: [], quiz: {}, notes: {}, choice: {}, acts: {}, plan: '', before: 0, after: 0, met: [], planted: [], found: [] })
const prefs = { ambient: true, effects: true, voice: true, speed: 1, preferred: '', brief: false, calm: 0, still: false }
let log = blank(),
  saved = true
const KEY = 'formosa-flora-3'
try {
  const x = JSON.parse(localStorage.getItem(KEY) || '{}')
  for (const k in log) if (x.log && typeof x.log[k] === typeof log[k] && Array.isArray(x.log[k]) === Array.isArray(log[k])) log[k] = x.log[k]
  for (const k in prefs) if (x.prefs && typeof x.prefs[k] === typeof prefs[k]) prefs[k] = x.prefs[k]
} catch {
  /* 紀錄損壞時從頭開始 */
}
function save() {
  $('#score').textContent = log.visited.length ? log.visited.length + '/5' : ''
  try {
    localStorage.setItem(KEY, JSON.stringify({ log, prefs }))
  } catch {
    saved = false
  }
}
const note = (list, v) => {
  if (!log[list].includes(v)) {
    log[list].push(v)
    save()
  }
}

let toastTimer
function toast(t, ms = 3600) {
  clearTimeout(toastTimer)
  $('#toast').hidden = false
  $('#toast').textContent = t
  toastTimer = setTimeout(() => ($('#toast').hidden = true), ms)
}

// ───────────────────────── 狀態 ─────────────────────────
let island,
  idx = -1, // 目前觀察站；-1 表示沒有進站
  part = null, // 導覽段落：-1 開場、0–4 觀察站、5 結語
  line = 0,
  all = false, // 播完本站後是否接續下一站
  touring = false,
  fallbackTimer,
  view = '', // 目前側邊面板內容
  arg = '',
  box = '', // 目前對話框
  // 鏡頭是否直接切換。prefs.calm：0 依系統，1 直接切換，-1 使用飛行運鏡
  calm = prefs.calm ? prefs.calm > 0 : matchMedia('(prefers-reduced-motion:reduce)').matches
const lab = { fog: 5, wind: 4, warm: 0, at: 2, zones: true }
const setMode = (m) => (document.body.className = m)
const steps = () => tour(part, prefs.brief)

const sound = new Sound()
sound.set({ ambient: prefs.ambient, effects: prefs.effects })
const narrator = new Narrator({
  voices: (list) => {
    const el = $('#voice')
    if (el) for (const v of list) if (![...el.options].some((o) => o.value === v.name)) el.add(new Option(v.name, v.name))
    if ($('#voiceinfo')) $('#voiceinfo').textContent = voiceInfo()
  },
  sentence: (i, list) => {
    const el = $('#cap')
    if (!el || !touring) return
    el.innerHTML = list.map((s, j) => `<span class="${j === i ? 'now' : j < i ? 'past' : ''}">${esc(s)}</span>`).join('')
    const on = el.querySelector('.now')
    el.scrollTo({ top: on.offsetTop - el.clientHeight * 0.3, behavior: calm ? 'auto' : 'smooth' })
  },
  state: (on) => sound.set({ ducked: on && !narrator.silent }),
})
Object.assign(narrator, { rate: prefs.speed, preferred: prefs.preferred, muted: !prefs.voice })
const voiceInfo = () => (narrator.voices.length ? `偵測到 ${narrator.voices.length} 個臺灣語音。` : '裝置未提供臺灣語音，導覽會以字幕自動播放。')

// ───────────────────────── 導覽播放 ─────────────────────────
function halt() {
  clearTimeout(fallbackTimer)
  narrator.stop()
  touring = false
}
function playLine(n = line) {
  clearTimeout(fallbackTimer)
  const list = steps()
  line = Math.min(n, list.length - 1)
  const s = list[line]
  touring = true
  narrator.playing = true
  playerUI()
  if (part >= 0 && part < 5) {
    if (!document.activeElement?.matches('textarea')) tab(s.tab ?? 0)
    if (s.sp) showSpecies(s.sp)
  }
  // 氣溫帶段落：在島上顯示色帶；第五站示範增溫 2°C
  island?.zones(s.shot === 'belt')
  island?.weather(lab.fog, lab.wind, s.shot === 'belt' && part === 4 ? 2 : lab.warm)
  island?.shot(Math.max(0, idx), s.shot, calm, part >= 0 && part < 5)
  if (s.shot.startsWith('dev:')) island?.lab.toggle(s.shot.slice(4), true)
  narrator.speak(s.text, { end: () => (fallbackTimer = setTimeout(advance, 650)) })
}
function advance() {
  if (line < steps().length - 1) return playLine(line + 1)
  if (all) {
    if (part < 0) return visit(0, true, true)
    if (part < 4) return visit(part + 1, true, true)
    if (part === 4) return special(5)
  }
  const done = part
  halt()
  line = 0
  settle()
  if (done === 5) {
    home()
    openBox('journal')
  } else {
    playerUI()
    toast(done < 0 ? '開場介紹結束，點選島上的標記前往觀察站。' : '本站導覽結束，可以試試自我檢測。')
  }
}
/** 恢復導覽段落改動過的場景狀態 */
function settle() {
  island?.zones(false)
  island?.weather(lab.fog, lab.wind, lab.warm)
}
/** 開場與結語：沒有側邊面板，只有播放器 */
function special(p) {
  halt()
  dlg.close()
  part = p
  idx = -1
  line = 0
  all = true
  view = ''
  setMode('intro')
  panel.hidden = person.hidden = true
  player.hidden = false
  playLine(0)
}
function toggleTour() {
  if (touring && narrator.playing) {
    narrator.pause()
    clearTimeout(fallbackTimer)
    playerUI()
  } else if (touring && narrator.resume()) playerUI()
  else playLine()
}
function playerUI() {
  if (part === null) return
  const list = steps(),
    on = touring && narrator.playing
  const s = list[line],
    label = part < 0 ? '開場' : part > 4 ? '結語' : `0${part + 1} / 05`
  player.innerHTML = `<div class="playrow">${btn('prev', '上一站', 'prev', 'ico')}${btn('play', on ? '暫停' : '播放', on ? 'pause' : 'play', 'primary ico')}${btn('next', '下一站', 'next', 'ico')}<button class="mode" data-do="mode">${all ? '全程導覽' : '單站導覽'}</button><button class="mode" data-do="brief">${prefs.brief ? '精華版' : '完整版'}</button><span>${label}</span>${btn('map', '站點清單', 'route', 'ico')}</div>
<div class="lines">${list.map((x, j) => `<button data-line="${j}" aria-label="第 ${j + 1} 段：${x.title}" title="${x.title}" class="${j <= line && (touring || line) ? 'on' : ''}"></button>`).join('')}</div>
<div class="caption" id="cap">${touring || line ? (narrator.silent ? '【字幕播放】' : '') + s.text : '按播放聆聽解說，或點進度條上的任一段。'}</div>`
  $('#player [data-do=prev]').disabled = part < 1
  $('#player [data-do=next]').disabled = part > 4
}

function visit(i, auto = false, on = false) {
  if (i < 0 || i > 4) return
  halt()
  dlg.close()
  leaveSheet()
  part = idx = i
  line = 0
  all = on
  note('visited', i)
  sound.set({ zone: i })
  sound.cue('go')
  setMode('visiting')
  settle()
  island?.frame(i, calm)
  panel.hidden = player.hidden = false
  person.hidden = true
  const s = stops[i]
  person.innerHTML = icon('chat') + '和' + s.who + '聊聊'
  view = 'station'
  panel.innerHTML = `<div class="row">${num(i)}<b>${s.zone}　${metres(s.alt)}</b>${btn('home', '回全景', 'close', 'ico')}</div>
<h2>${s.name}</h2><em>${s.latin}</em>
<div class="tabs" role="group" aria-label="學習層次">${['認知', '信念', '行動'].map((t, j) => `<button data-tab="${j}">${t}</button>`).join('')}</div><div id="lesson"></div>`
  tabNow = -1
  tab(0)
  playerUI()
  if (auto) playLine(0)
}

// ───────────────────────── 觀察站面板 ─────────────────────────
let tabNow = -1
const refs = (list) => list.map(([t, url]) => `<a target="_blank" rel="noopener noreferrer" href="${url}">${t} ↗</a>`).join('')
function tab(n) {
  if (n === tabNow || idx < 0 || view !== 'station') return
  tabNow = n
  const s = stops[idx],
    m = more[idx],
    i = idx
  $$('[data-tab]').forEach((e, j) => e.setAttribute('aria-pressed', j === n))
  $('#lesson').innerHTML =
    [
      () => `<h3>${s.title}</h3>${s.body.map((t) => `<p>${t}</p>`).join('')}
<h3>本站的三種特有植物</h3><div class="chips">${byStop(i).map((p, k) => `<button data-sp="${p.id}" aria-pressed="${!k}">${p.name}</button>`).join('')}</div><div id="spcard">${card(byStop(i)[0])}</div>
<h3>生態意義</h3><p>${m.eco}</p>
<h3>${m.threatTitle}</h3><p>${m.threat}</p>
<h3>這裡的氣候</h3><p>${m.climate}</p>${weatherChart(i)}
<div class="stack">${btn('device', devices[m.dev[0]].name + '：看它怎麼運轉', 'gear', 'soft', m.dev[0])}${btn('person', `和${s.role}${s.who}聊聊`, 'chat', 'soft')}</div>
<details><summary>查閱資料來源</summary>${refs(s.refs)}${refs(sources)}</details>`,
      () => `<h3>兩難情境</h3><p>${m.dilemma.q}</p>${m.dilemma.o.map(([t], j) => `<button class="answer ${log.choice[i] === j ? 'picked' : ''}" data-pick="${j}">${t}</button>`).join('')}
<div id="reply">${reply(i)}</div>
<h3>再想深一點</h3><p>${s.belief}</p><label for="note">我在意的是什麼？理由是什麼？</label><textarea id="note" maxlength="800" placeholder="在這裡寫下你的觀點…">${esc(log.notes[i])}</textarea><small>${saved ? '自動儲存在這台裝置' : '目前只保留在這個分頁'}</small>
<div class="stack">${btn('person', '聽聽' + s.who + '怎麼想', 'chat', 'soft')}</div>`,
      () => `<h3>我可以這樣做</h3><p>勾選願意實踐的項目，會收進學習手札。</p>${actsOf(i).map((t, k) => `<label class="pledge"><input type="checkbox" data-act="${i}.${k}" ${log.acts[i + '.' + k] ? 'checked' : ''}><span><small>${['在現場', '從今天', '長期'][k]}</small>${t}</span></label>`).join('')}
<div class="stack">${btn('sheet', '動手：種苗歸鄉任務', 'sprout', 'soft', 'mission')}${btn('journal', '打開學習手札', 'book', 'soft')}</div>`,
    ][n]() + `<hr>${btn('quiz', '本站自我檢測', 'next', 'soft')}`
  panel.scrollTop = 0
}
const actsOf = (i) => [stops[i].act, ...more[i].acts]
const quizOf = (i) => [stops[i].quiz, more[i].quiz]
const reply = (i) => (log.choice[i] == null ? '' : `<p class="say">${more[i].dilemma.o[log.choice[i]][1]}</p>`)
const card = (p) => `<div class="spcard" style="--t:${colors[p.st]}"><b>${p.name}</b><em>${p.latin}</em><div class="tags"><span>${p.fam}</span><span>${p.endemic}</span><span>${p.status}</span></div>
<dl><dt>分布</dt><dd>${p.range}</dd><dt>辨識</dt><dd><ul>${p.look.map((t) => `<li>${t}</li>`).join('')}</ul></dd><dt>生態角色</dt><dd>${p.role}</dd><dt>威脅</dt><dd>${p.threat}</dd></dl></div>`
function showSpecies(id) {
  note('found', id)
  const el = $('#spcard')
  if (!el) return
  el.innerHTML = card(plant[id])
  $$('[data-sp]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sp === id))
  if (touring) panel.scrollTo({ top: el.offsetTop - 70, behavior: calm ? 'auto' : 'smooth' })
}
const plantKey = (p) => (p.k ? 'p' + p.k : 'close')

/** 參考測站的月均溫折線與月雨量長條，共用月份軸 */
function weatherChart(i) {
  const name = stationRef[i]
  if (!name) return `<div class="stats"><span>推估年均溫<b>${tempAt(stops[i].alt).toFixed(1)} °C</b></span><span>推估方式<b>內插</b></span></div>`
  const c = climate[name],
    x = (k) => 26 + k * 23.4,
    ty = (v) => 62 - ((v + 2) / 32) * 52,
    py = (v) => (v / 850) * 52
  return `<figure class="chart"><figcaption>${name}站（${metres(c.alt)}）　年均溫 ${c.temp}°C　年雨量 ${c.rain.toLocaleString('en-US')} mm</figcaption>
<svg viewBox="0 0 310 152" role="img" aria-label="${name}站各月均溫由 ${Math.min(...c.t)} 到 ${Math.max(...c.t)} 度，月雨量最高 ${Math.max(...c.p)} 毫米">
<text x="2" y="9">月均溫 °C</text><path class="grid" d="M22 ${ty(0)}H300M22 ${ty(20)}H300"/><text x="2" y="${ty(0) + 3}">0</text><text x="2" y="${ty(20) + 3}">20</text>
<polyline points="${c.t.map((v, k) => x(k) + ',' + ty(v).toFixed(1)).join(' ')}"/>${c.t.map((v, k) => `<circle cx="${x(k)}" cy="${ty(v).toFixed(1)}" r="3"><title>${k + 1} 月 ${v}°C</title></circle>`).join('')}
<text x="2" y="80">月雨量 mm</text><path class="grid" d="M22 136H300"/>${c.p.map((v, k) => `<rect x="${x(k) - 7}" y="${(136 - py(v)).toFixed(1)}" width="14" height="${py(v).toFixed(1)}" rx="2"><title>${k + 1} 月 ${v} mm</title></rect>`).join('')}
${c.t.map((_, k) => `<text class="m" x="${x(k)}" y="149">${k + 1}</text>`).join('')}</svg><small>中央氣象署 1991–2020 氣候平均</small></figure>`
}

// ───────────────────────── 側邊工作面板（可同時看 3D） ─────────────────────────
let live
function leaveSheet() {
  clearInterval(live)
  if (view === 'seeds') island?.lab.clearSeeds()
  if (view === 'lab') island?.zones(false)
  view = arg = ''
}
let cameFrom = -1
function sheet(type, a = '') {
  halt()
  if (dlg.open) dlg.close()
  if (idx >= 0) cameFrom = idx
  leaveSheet()
  settle()
  view = type
  arg = a
  part = null
  idx = -1
  island?.select(-1)
  setMode('sheet')
  player.hidden = person.hidden = true
  panel.hidden = false
  const [title, body] = sheets[type](a)
  panel.innerHTML = `<div class="row">${type === 'devices' || type === 'explore' ? '' : btn('explore', '探索清單', 'back', 'ico')}<b>${cameFrom >= 0 ? `<button class="link" data-n="${cameFrom}">回${stops[cameFrom].zone}</button>` : '動手探索'}</b>${btn('home', '回全景', 'close', 'ico')}</div><h2>${title}</h2>${body}`
  panel.scrollTop = 0
  after[type]?.(a)
}
const look = (key, i = 0) => island?.shot(i, key, calm, true)
const meter = (id) => (island ? island.lab.reading(id) : '—')
const sheets = {
  explore: () => [
    '動手探索',
    `<div class="cards">${[
      ['mission', 'sprout', '種苗歸鄉任務', '把五盆種苗拖到合適的海拔', `${log.planted.length} / 5`],
      ['seeds', 'seed', '種子飛行實驗', '用物理引擎比較四種種子', ''],
      ['devices', 'gear', '運轉設備', '啟動十座觀測與保育設備', ''],
      ['ride', 'cable', '搭乘生態纜車', '從山腳升到山腰，看植群改變', ''],
      ['guide', 'leaf', '特有種圖鑑', '翻閱十五種植物', `${log.found.length} / 15`],
      ['geo', 'globe', '臺灣立體地圖', '在真實地形找到它們（需連線）', ''],
    ]
      .map(([k, i, t, d, n]) => `<button data-do="${['guide', 'geo'].includes(k) ? k : 'sheet'}" data-arg="${k}">${icon(i)}<span><b>${t}</b><small>${d}</small></span><em>${n}</em></button>`)
      .join('')}</div><p class="tipline">場景裡的人物、植物、設備和物品都可以點選。木箱、原木、浮球與盆苗能直接拖曳。</p>${btn('tidy', '把物品歸回原位', 'home', 'soft')}`,
  ],
  devices: () => ['運轉設備', `<p>點選設備，鏡頭會帶你過去。開關可以切換運轉速度。</p><div class="cards">${Object.entries(devices).map(([k, d]) => `<button data-do="device" data-arg="${k}">${icon('gear')}<span><b>${d.name}</b><small data-read="${k}">${meter(k)}</small></span><em>${stops[d.st].zone.slice(-2)}</em></button>`).join('')}</div>`],
  device: (id) => {
    const d = devices[id]
    return [d.name, `<div class="readout"><small>模擬讀值</small><b data-read="${id}">${meter(id)}</b><span id="devstate"></span></div>
<div class="stack">${btn('power', '切換運轉', 'gear', 'primary', id)}${id === 'cable' ? btn('board', '從山腳站出發', 'cable', 'soft') : ''}</div>
<h3>它在做什麼</h3><p>${d.what}</p><h3>和保育有什麼關係</h3><p>${d.why}</p>${btn('sheet', '查看全部設備', 'route', 'soft', 'devices')}`]
  },
  ride: () => ['生態纜車', `<p>坐好了，纜車正從山腳升往山腰。留意窗外的樹：圓蓬蓬的闊葉樹，會慢慢換成尖塔狀的針葉樹。</p><div class="readout"><small>纜車位置</small><b data-read="cable">${meter('cable')}</b><span id="ridezone"></span></div>
<div class="stack">${btn('power', '切換速度', 'gear', 'primary', 'cable')}${btn('board', '重新出發', 'cable', 'soft')}</div>
<h3>搭車時觀察</h3><p>樹冠的形狀從圓形變成尖塔形，發生在哪個高度？葉子變小、變厚，對抗的是冷，還是缺水？</p>`],
  mission: () => ['種苗歸鄉任務', `<p>保種溫室前有五盆種苗。直接在場景裡拖曳花盆，放到你認為適合的海拔；或用下方選單送過去。</p><div id="seedlist"></div>
<label class="toggle">顯示氣溫帶<input type="checkbox" id="zonesOn" checked></label><div id="verdict" role="status"></div>
<p class="tipline">真正的復育，還要確認種苗來源、取得許可，並長期追蹤存活。範圍為教學用設定。</p>${btn('tidy', '全部重來', 'home', 'soft')}`],
  seeds: () => ['種子飛行實驗', `<p>氣球上掛著四種種子。改變風速，放出 40 粒，看看它們能離開母樹多遠。先預測，再實驗。</p>
<div class="chips" id="kinds">${Object.entries(seeds).map(([k, s], i) => `<button data-kind="${k}" aria-pressed="${!i}"><i style="background:${s.color}"></i>${s.name}</button>`).join('')}</div>
<label>風速<output id="seedwindV">4 m/s</output><input id="seedwind" type="range" min="0" max="10" step="1" value="4"></label>
${btn('drop', '釋放種子', 'seed', 'primary')}<div id="results"></div>
<p class="tipline">落下速度為估計值，用來比較形態，不是實測結果。物理運算由 Rapier 執行。</p>`],
  species: (id) => {
    const p = plant[id]
    return [p.name, `${card(p)}${p.say ? `<p>${p.say}</p>` : ''}<div class="stack">${btn('hear', '聽解說', 'voice', 'primary', id)}<button class="soft" data-n="${p.st}">${icon('route')}前往${stops[p.st].zone}</button></div>`]
  },
  lab: () => ['生態觀測站', `<small>教學模型，非即時觀測</small><label>觀察位置<select id="labAt">${stops.map((s, i) => `<option value="${i}" ${i === lab.at ? 'selected' : ''}>${s.zone} · ${metres(s.alt)}</option>`).join('')}</select></label><div id="meters"></div>
${[['warm', '增溫情境', lab.warm, 4, 0.5], ['wind', '風速', lab.wind, 16, 1], ['fog', '霧量', lab.fog, 100, 1]].map(([id, t, v, m, s]) => `<label>${t}<output id="${id}V"></output><input id="${id}" type="range" min="0" max="${m}" step="${s}" value="${v}"></label>`).join('')}
<label class="toggle">在島上顯示氣溫帶<input type="checkbox" id="zonesOn" ${lab.zones ? 'checked' : ''}></label><p id="prediction" role="status"></p><div id="beltchart"></div>
<div id="climate"></div><small>以恆春與玉山站推算，每升高 100 公尺約降 0.55°C。未計入水分、土壤與物種競爭，不能當作未來植群預測。</small><div class="foot">${btn('resetLab', '恢復預設')}</div>`],
}
const after = {
  explore: () => look('dev:greenhouse'),
  devices: () => (look('home'), readLoop()),
  device: (id) => {
    look('dev:' + id)
    readLoop()
    devState(id)
    note('found', 'dev:' + id)
  },
  ride: () => {
    if (!island) return
    island.lab.devices.cable.board()
    look('dev:cable')
    readLoop(() => {
      const h = +meter('cable').replace(/\D/g, ''),
        b = belts.find((x) => h <= x.to) ?? belts[4]
      if ($('#ridezone')) $('#ridezone').textContent = '窗外：' + b.name
    })
  },
  mission: () => {
    island?.zones(true)
    look('home')
    seedList()
    island?.lab.physics()
  },
  seeds: () => {
    if (island) island.shotAt(island.lab.seedShot(), calm)
    island?.lab.physics()
    results()
  },
  species: (id) => {
    const p = plant[id]
    note('found', id)
    look(plantKey(p), p.st)
  },
  lab: () => {
    look(lab.zones ? 'belt' : 'home')
    island?.zones(lab.zones)
    meters()
  },
}
function readLoop(fn) {
  const go = () => {
    $$('#panel [data-read]').forEach((e) => (e.textContent = meter(e.dataset.read)))
    fn?.()
  }
  go()
  live = setInterval(go, 400)
}
const devState = (id) => {
  const el = $('#devstate')
  if (el && island) el.textContent = island.lab.devices[id].on ? devices[id].high : devices[id].low
}

function seedList(msg = '') {
  const el = $('#seedlist')
  if (!el) return
  el.innerHTML = seedlings
    .map((s, i) => `<div class="seedrow ${log.planted.includes(s.id) ? 'done' : ''}"><span>${log.planted.includes(s.id) ? icon('check') : icon('sprout')}${s.name}</span><label class="sr" for="to${i}">${s.name}要送往</label><select id="to${i}" data-send="${i}"><option value="">送往…</option>${stops.map((t, j) => `<option value="${j}">${t.zone}</option>`).join('')}</select></div>`)
    .join('')
  if (msg) $('#verdict').innerHTML = `<p class="say">${msg}</p>`
}
/** 判斷種苗放置的海拔。增溫情境會讓合適範圍上移 */
function judge(q, alt) {
  const s = seedlings.find((x) => x.id === q.id),
    up = lab.warm / LAPSE,
    lo = s.lo ? s.lo + up : 0,
    hi = s.hi + up,
    ok = alt >= lo && alt <= hi,
    here = metres(Math.round(alt / 10) * 10)
  let msg
  if (ok) {
    note('planted', s.id)
    msg = `✓ ${s.name}在 ${here} 安家了。${s.id === 'lily' ? '臺灣百合能從海邊長到高山，很多地方都合適。' : `教學設定的合適範圍約 ${metres(Math.round(lo))} 到 ${metres(Math.round(hi))}。`}`
    sound.cue('plant')
    if (log.planted.length === 5) msg += '　五盆種苗都回到合適的海拔了！'
  } else {
    msg = `${s.name}放在 ${here}：${alt < lo ? s.hot ?? '這裡太熱了，再往上試試。' : s.cold}`
    sound.cue('no')
  }
  if (view === 'mission') seedList(msg)
  else toast(msg, 5200)
  return ok || msg
}
let kind = 'lily',
  runs = []
function results(state = '') {
  const el = $('#results')
  if (!el) return
  const far = Math.max(20, ...runs.map((r) => r.max)),
    X = (v) => 6 + (v / far) * 288
  el.innerHTML = (state ? `<p role="status">${state}</p>` : '') +
    runs.slice(-4).reverse().map((r) => `<figure class="chart"><figcaption>${seeds[r.kind].name}　風速 ${r.wind} m/s　平均 <b>${r.mean.toFixed(1)}</b> 公尺，最遠 ${r.max.toFixed(1)} 公尺</figcaption><svg viewBox="0 0 300 34" role="img" aria-label="40 粒種子的落點分布"><path class="grid" d="M6 22H294"/>${r.all.map((v, i) => `<circle class="dot" style="fill:${colors[['cycas', 'lily', 'koel', 'fir'].indexOf(r.kind)]}" cx="${X(v).toFixed(1)}" cy="${22 - (i % 4) * 4.5}" r="3"/>`).join('')}<text x="6" y="33">0</text><text x="294" y="33" text-anchor="end">${far.toFixed(0)} m</text></svg></figure>`).join('') +
    (runs.length > 1 ? '<p>比比看：輕薄或帶翅的種子落得慢，風有更多時間推著它走。又大又重的蘇鐵種子幾乎直直落下，那它靠什麼旅行？想想動物、流水和坡度。</p>' : '')
}
async function drop() {
  if (!island) return
  const wind = +$('#seedwind').value,
    k = kind
  results('準備中，第一次會載入物理引擎…')
  sound.cue('go')
  const ok = await island.lab.dropSeeds(seeds[k], wind, (r) => {
    runs.push({ ...r, kind: k, wind })
    results()
    sound.cue('ok')
  })
  results(ok ? '種子飛行中，盯著彩色的小點…' : '物理引擎無法載入，請確認網路後再試。')
}

function meters() {
  const { at, warm } = lab,
    s = stops[at],
    ref = climate[stationRef[at]],
    up = Math.round(warm / LAPSE)
  $('#meters').innerHTML = `<div class="stats"><span>海拔<b>${metres(s.alt)}</b></span><span>推算年均溫<b>${tempAt(s.alt, warm).toFixed(1)} °C</b></span></div>${ref ? `<div class="stats"><span>${stationRef[at]}雨量<b>${ref.rain.toLocaleString('en-US')} mm</b></span><span>${stationRef[at]}濕度<b>${ref.rh}%</b></span></div>` : ''}`
  $('#warmV').textContent = '+' + warm + ' °C'
  $('#windV').textContent = lab.wind + ' m/s'
  $('#fogV').textContent = lab.fog + '%'
  const left = Math.max(0, 3952 - 3600 - up)
  $('#prediction').innerHTML = warm ? `相同氣溫的位置約上移 <b>${up} 公尺</b>。原本 352 公尺高的寒原氣溫帶，${left ? `只剩 <b>${left} 公尺</b>。` : '<b>已經移到山頂之上。</b>'}雲霧帶也跟著升高。那裡也有合適的土壤和水分嗎？` : '試著升高 2°C，看看每一條氣溫帶往上移動多少，山頂還剩下什麼。'
  // 兩根堆疊柱：現在與增溫後的氣溫帶
  const H = 150,
    y = (a) => 8 + H - (Math.min(3952, a) / 3952) * H
  const col = (x, d) => belts.map((b, i) => {
    const lo = i ? b.from + d : 0,
      hi = i < 4 ? b.to + d : 3952
    return lo >= 3952 ? '' : `<rect x="${x}" y="${y(hi).toFixed(1)}" width="62" height="${Math.max(0, y(lo) - y(hi) - 1.5).toFixed(1)}" rx="2" fill="${b.color}"><title>${b.name}</title></rect>`
  }).join('')
  $('#beltchart').innerHTML = `<figure class="chart"><figcaption>氣溫帶佔據的海拔</figcaption><svg viewBox="0 0 310 178" role="img" aria-label="增溫前後的氣溫帶比較">${col(96, 0)}${col(206, up)}${belts.map((b) => `<text x="90" y="${(y((b.from + b.to) / 2) + 3).toFixed(1)}" text-anchor="end">${b.name}</text>`).join('')}<text class="m" x="127" y="172">現在</text><text class="m" x="237" y="172">+${warm}°C</text></svg></figure>`
  $('#climate').innerHTML = weatherChart(at)
  island?.weather(lab.fog, lab.wind, warm)
}

// ───────────────────────── 對話框 ─────────────────────────
const answersOK = () => stops.reduce((n, _, i) => n + quizOf(i).filter((q, k) => log.quiz[i + '.' + k] === q[2]).length, 0)
const row = (s, i, status) => `<button class="item" data-n="${i}">${num(i)}<span>${s.name}<small>${s.zone} · ${metres(s.alt)}</small></span><small>${status}</small>${icon('next')}</button>`
const boxes = {
  map: () => ['選擇觀察站', `<p>${intro}</p>${stops.map((s, i) => row(s, i, log.visited.includes(i) ? '已走訪' : '')).join('')}<div class="foot">${btn('auto', '從頭自動導覽', 'play', 'primary')}</div>`],
  settings: () => [
    '導覽設定',
    `<label>導覽語音<select id="voice"><option value="">臺灣華語（自動選擇）</option>${narrator.voices.map((v) => `<option ${v.name === prefs.preferred ? 'selected' : ''} value="${esc(v.name)}">${esc(v.name)}</option>`).join('')}</select></label><small id="voiceinfo">${voiceInfo()}</small>
<label>語速 <output id="rate">${prefs.speed} ×</output><input id="speed" type="range" min=".7" max="1.5" step=".1" value="${prefs.speed}"></label>
${[['voiceOn', '語音解說', prefs.voice], ['ambientOn', '環境音景', prefs.ambient], ['effectsOn', '互動音效', prefs.effects], ['briefOn', '精華版導覽（約 12 分鐘）', prefs.brief], ['calmOn', '鏡頭直接切換（減少動態）', calm], ['stillOn', '暫停場景動畫', prefs.still]].map(([id, t, b]) => `<label class="toggle">${t}<input type="checkbox" id="${id}" ${b ? 'checked' : ''}></label>`).join('')}
<div class="foot">${btn('testvoice', '試聽語音', 'voice', 'soft')}${installer ? btn('install', '安裝到裝置', 'download', 'primary') : ''}</div>
<details><summary>操作方式</summary><p>單指或滑鼠拖曳旋轉，雙指或滾輪縮放。點選標記看植物，點人物對話，點設備看運轉，拖曳木箱、浮球與盆苗。鍵盤可用方向鍵、加減鍵、空白鍵（播放或暫停）與 Home。</p></details>
<details><summary>模型說明與資料來源</summary><p>${intro}模型比例經調整，僅供教學。場景與儀表讀值為模擬值，人物為虛構角色。</p>${stops.map((s) => refs(s.refs)).join('')}${refs(sources)}</details><p id="offline">${offlineInfo()}</p>`,
  ],
  person: () => {
    const s = stops[talkTo]
    return [`${s.role}・${s.who}`, `<div id="chat" aria-live="polite"><p class="say">${s.talk}</p></div><div class="asks">${more[talkTo].ask.map(([q], k) => `<button class="answer" data-ask="${k}">${q}</button>`).join('')}</div><div class="foot">${btn('reflect', '寫下我的想法', 'book', 'primary')}${btn('quiz', '考考我', 'next', 'soft')}</div>`]
  },
  walker: () => [`${walkers[talkTo].role}・${walkers[talkTo].name}`, `<p class="say">${walkers[talkTo].say}</p><div class="foot">${btn('close', '謝謝，繼續走', 'check', 'primary')}</div>`],
  quiz: () => [
    stops[quizAt].name + '｜自我檢測',
    quizOf(quizAt).map(([q, opts, right, why], k) => {
      const a = log.quiz[quizAt + '.' + k]
      return `<h3>${k + 1}. ${q}</h3>${opts.map((t, j) => `<button class="answer ${a === j ? (a === right ? 'right' : 'wrong') : ''}" data-ans="${quizAt}.${k}.${j}">${'ABC'[j]}　${t}</button>`).join('')}${a != null ? `<p role="status"><b>${a === right ? '答對了！' : '再想一想，可以重選。'}</b>${why}</p>` : ''}`
    }).join('') + `<div class="foot">${btn('journal', '查看學習手札', 'book', 'soft')}</div>`,
  ],
  guide: () => ['特有種圖鑑', `<p>已認識 ${log.found.filter((x) => plant[x]).length} / 15 種。點選卡片，鏡頭會帶你到植物身旁。</p>${stops.map((s, i) => `<h3>${s.zone}</h3><div class="cards two">${byStop(i).map((p) => `<button data-open="${p.id}">${num(i)}<span><b>${p.name}</b><small>${p.latin}</small></span>${log.found.includes(p.id) ? icon('check') : ''}</button>`).join('')}</div>`).join('')}`],
  geo: () => ['臺灣立體地圖', `<p>拖曳移動，右鍵拖曳或雙指旋轉傾斜。標記為代表地點，稀有植物的位置已刻意模糊。</p><div id="map"></div><p id="mapinfo" role="status"></p>`],
  journal: () => {
    const picked = pledges()
    const scale = (k, t) => `<div class="scale"><span>${t}</span>${[1, 2, 3, 4, 5].map((n) => `<button data-scale="${k}.${n}" aria-pressed="${log[k] === n}" aria-label="${t} ${n} 分">${n}</button>`).join('')}</div>`
    return ['學習手札', `<div class="stats"><span>已走訪<b>${log.visited.length} / 5</b></span><span>答對題數<b>${answersOK()} / 10</b></span><span>種苗歸鄉<b>${log.planted.length} / 5</b></span></div>
<h3>我的態度溫度計</h3><p>「我願意為特有植物改變一個生活習慣。」1 是還不確定，5 是非常願意。</p>${scale('before', '出發前')}${scale('after', '旅程後')}${log.before && log.after ? `<p class="say">${log.after > log.before ? '你的意願提高了。是哪一站、哪一個故事讓你改變？' : log.after === log.before ? '你的想法很穩定。有沒有哪一段讓你更清楚自己的理由？' : '意願降低也值得記錄。是哪些困難讓你猶豫？把它寫進計畫，再想辦法拆小一點。'}</p>` : ''}
<h3>各站紀錄</h3>${stops.map((s, i) => row(s, i, `答對 ${quizOf(i).filter((q, k) => log.quiz[i + '.' + k] === q[2]).length} / 2`)).join('')}
<h3>我的保育行動</h3>${picked.map((t) => `<p>✓ ${t}</p>`).join('') || '<p>到各站的「行動」分頁，選一件想實踐的事。</p>'}
<label>我打算何時、在哪裡、和誰一起做？<textarea id="plan" maxlength="1000" placeholder="寫下計畫，完成後補上觀察結果…">${esc(log.plan)}</textarea></label><small>${saved ? '紀錄只存在本機瀏覽器。匯出可保留各站反思與作答。' : '瀏覽器無法儲存，請在離開前匯出。'}</small>
<div class="foot">${btn('card', '下載守護承諾卡', 'leaf', 'primary')}${btn('export', '匯出手札', 'download', 'soft')}${btn('reset', '清除紀錄')}</div>`]
  },
}
let talkTo = 0,
  quizAt = 0
const pledges = () => stops.flatMap((_, i) => actsOf(i).filter((_, k) => log.acts[i + '.' + k]))
const offlineInfo = () => (!island ? '純文字與語音模式' : navigator.serviceWorker?.controller ? '離線教材已啟用。語音依裝置而定，立體地圖需要網路。' : '以 HTTPS 開啟並重新整理一次，即可離線使用。')
function openBox(type) {
  if (touring && narrator.playing) toggleTour()
  box = type
  const [title, html] = boxes[type]()
  const keep = dlg.open && dlg.dataset.box === type ? dlg.scrollTop : 0
  dlg.dataset.box = type
  $('#paper').innerHTML = `<div class="row"><h2 id="heading">${title}</h2>${btn('close', '關閉', 'close', 'ico')}</div>${html}`
  if (!dlg.open) dlg.showModal()
  dlg.scrollTop = keep
}
/** 人物說話。使用不同音高，暫停中的導覽可在關閉後續播 */
function talk(text, pitch) {
  if (touring) {
    touring = false
    playerUI()
  }
  narrator.speak(text, { pitch })
}
dlg.addEventListener('close', async () => {
  if (['person', 'walker', 'settings'].includes(box) && !touring) narrator.stop()
  if (box === 'geo') (await import('./map.js')).closeMap()
  box = ''
})
async function openGeo() {
  openBox('geo')
  $('#mapinfo').textContent = '地圖載入中…'
  try {
    const { openMap } = await import('./map.js')
    await openMap($('#map'), (id) => sheet('species', id), () => $('#mapinfo') && ($('#mapinfo').textContent = '部分圖磚無法載入，請確認網路連線。其他功能可離線使用。'))
    $('#mapinfo').textContent = '點選植物名稱，回到 3D 場景看它的模樣。'
  } catch {
    $('#mapinfo').textContent = '此裝置無法顯示地圖，請確認網路連線與 WebGL 設定。'
  }
}

// ───────────────────────── 匯出 ─────────────────────────
function saveFile(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function exportNote() {
  const txt = [
    '山嶼植境｜我的學習手札',
    new Date().toLocaleString('zh-TW'),
    `已走訪 ${log.visited.length} 站，答對 ${answersOK()} / 10 題，種苗歸鄉 ${log.planted.length} / 5`,
    `態度溫度計：出發前 ${log.before || '未填'}，旅程後 ${log.after || '未填'}`,
    ...stops.map((s, i) => [
      `【${s.name}・${s.zone}】`,
      '兩難：' + more[i].dilemma.q,
      '我的選擇：' + (more[i].dilemma.o[log.choice[i]]?.[0] ?? '尚未選擇'),
      '我的想法：' + (log.notes[i] || '尚未填寫'),
      ...quizOf(i).map((q, k) => `測驗：${q[0]}　${q[1][log.quiz[i + '.' + k]] ?? '尚未作答'}`),
      ...actsOf(i).filter((_, k) => log.acts[i + '.' + k]).map((t) => '行動：' + t),
    ].join('\n')),
    '【實踐計畫與紀錄】\n' + (log.plan || '尚未填寫'),
  ].join('\n\n')
  saveFile(new Blob(['\ufeff' + txt], { type: 'text/plain;charset=utf-8' }), '山嶼植境_學習手札.txt')
}
async function pledgeCard() {
  const list = pledges().slice(0, 5)
  if (!list.length) return toast('先到各站的「行動」分頁勾選一件事，再製作承諾卡。')
  const c = document.createElement('canvas'),
    g = c.getContext('2d'),
    W = (c.width = 1080),
    H = (c.height = 1350),
    font = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'
  g.fillStyle = '#fffef7'
  g.fillRect(0, 0, W, H)
  const shot = island?.snapshot()
  if (shot) {
    const r = Math.max(W / shot.width, 620 / shot.height)
    g.save()
    g.beginPath()
    g.rect(0, 0, W, 620)
    g.clip()
    g.drawImage(shot, (W - shot.width * r) / 2, (620 - shot.height * r) / 2, shot.width * r, shot.height * r)
    g.restore()
  }
  g.fillStyle = '#104d43'
  g.fillRect(0, 620, W, 14)
  g.font = `900 62px "Noto Serif TC","Songti TC",PMingLiU,serif`
  g.fillText('我的特有種守護承諾', 70, 740)
  g.font = `500 30px ${font}`
  g.fillStyle = '#486862'
  g.fillText('山嶼植境　從熱帶到寒帶的植物特有種', 72, 795)
  let y = 870
  g.fillStyle = '#123f38'
  g.font = `600 33px ${font}`
  for (const t of list) {
    let row = '✓ '
    for (const ch of t) {
      if (g.measureText(row + ch).width > W - 150) {
        g.fillText(row, 72, y)
        y += 46
        row = '　 '
      }
      row += ch
    }
    g.fillText(row, 72, y)
    y += 64
  }
  g.font = `500 27px ${font}`
  g.fillStyle = '#486862'
  g.fillText(new Date().toLocaleDateString('zh-TW') + '　走訪 ' + log.visited.length + ' 站，種苗歸鄉 ' + log.planted.length + ' 盆', 72, H - 60)
  c.toBlob((b) => saveFile(b, '特有種守護承諾卡.png'), 'image/png')
}

// ───────────────────────── 場景回呼 ─────────────────────────
function home() {
  halt()
  leaveSheet()
  settle()
  idx = cameFrom = -1
  part = null
  sound.set({ zone: -1 })
  panel.hidden = player.hidden = person.hidden = true
  setMode('overview')
  island?.frame(-1, calm)
}
function meet(i) {
  talkTo = i
  openBox('person')
  talk(stops[i].talk, more[i].pitch)
}
function picked(type, i) {
  sound.start()
  if (type === 'lab') open('lab')
  else if (type === 'person') {
    if (idx !== i) visit(i)
    meet(i)
  } else if (type === 'plant') i !== idx && visit(i)
  else if (type === 'species') {
    if (idx === plant[i].st) {
      halt()
      playerUI()
      tab(0)
      showSpecies(i)
      island.shot(idx, plantKey(plant[i]), calm)
      panel.scrollTo({ top: $('#spcard').offsetTop - 70, behavior: 'smooth' })
    } else sheet('species', i)
  } else if (type === 'device') sheet('device', i)
  else if (type === 'seeds') sheet('seeds')
  else if (type === 'walker') {
    halt()
    if (part !== null) playerUI()
    talkTo = i
    island.lab.greet(i)
    openBox('walker')
    talk(walkers[i].say, walkers[i].pitch)
  }
}
/** f 為每格的投影資料；沒有 f 表示使用者開始手動旋轉 */
function update(f) {
  if (!f) {
    if (document.body.className === 'overview') setMode('free')
    return
  }
  $('#compass').style.transform = `rotate(${f.angle}rad)`
  if (idx < 0) {
    let used = []
    f.loc.forEach(({ x, y }, i) => {
      let m = pins[i],
        stem = f.mobile ? [18, 15, 17, 17, 19][i] : [34, 31, 43, 41, 32][i]
      let bottom = y - stem
      if (f.mobile && i === 4) bottom -= 9
      if (!f.mobile && innerHeight < 560) bottom = y - [16, 16, 17, 12, 20][i]
      if (f.mobile && i === 3) bottom += 7
      if (f.mobile && i === 2) bottom += 13
      let shift = 0
      if (f.mobile) shift = [-22, 20, -46, 40, 0][i] * Math.min(1, innerWidth / 390)
      x += shift
      const width = m.offsetWidth || 126
      for (let [a, b] of used)
        if (Math.abs(x - a) < width + 5 && Math.abs(bottom - b) < 45) bottom = b - 48
      used.push([x, bottom])
      m.style.setProperty('--stem', Math.max(6, y - bottom) + 'px')
      m.style.left = x + 'px'
      m.style.top = bottom + 'px'
      m.hidden =
        f.fly ||
        x < 10 ||
        x > innerWidth - 10 ||
        bottom < (innerHeight < 560 ? 53 : 100) ||
        bottom > innerHeight - 10
    })
  } else {
    const { x, y } = f.pers[idx]
    person.style.left = Math.max(72, Math.min(x, innerWidth - 72)) + 'px'
    person.style.top = y - 15 + 'px'
    person.hidden = f.fly || x < 10 || x > innerWidth - 10 || y < 132 || y > innerHeight * (f.mobile ? 0.487 : 0.86)
  }
}
const tipEl = $('#tip')
function tip(text, x, y) {
  tipEl.hidden = !text
  if (!text) return
  tipEl.textContent = text
  tipEl.style.transform = `translate(${Math.min(x + 14, innerWidth - tipEl.offsetWidth - 8)}px,${Math.max(8, y - 38)}px)`
}
const open = (type) => {
  if (type === 'lab') {
    if (idx >= 0) lab.at = idx
    sheet('lab')
  } else if (type === 'explore') sheet('explore')
  else if (type === 'geo') openGeo()
  else openBox(type)
}

// ───────────────────────── 操作 ─────────────────────────
const cycle = { day: ['dusk', 'dusk', '黃昏'], dusk: ['night', 'moon', '夜晚'], night: ['day', 'sun', '白天'] }
function paintTools() {
  $('[data-do=ambient]').innerHTML = icon(prefs.ambient ? 'voice' : 'mute')
  $('[data-do=ambient]').setAttribute('aria-pressed', prefs.ambient)
}
const actions = {
  close: () => dlg.close(),
  home,
  auto() {
    if (!log.before) toast('小提醒：學習手札裡的「態度溫度計」，可以在出發前先填。', 5000)
    special(-1)
  },
  play: toggleTour,
  mode() {
    all = !all
    playerUI()
    toast(all ? '播完本站後會接續下一站' : '播完本站後停止')
  },
  brief() {
    const was = touring && narrator.playing
    prefs.brief = !prefs.brief
    save()
    halt()
    line = 0
    playerUI()
    toast(prefs.brief ? '精華版：全程約 12 分鐘' : '完整版：全程約 22 分鐘')
    if (was) playLine(0)
  },
  prev: () => hop(-1),
  next: () => hop(1),
  person: () => meet(idx >= 0 ? idx : 0),
  quiz() {
    quizAt = box === 'person' ? talkTo : Math.max(0, idx)
    openBox('quiz')
  },
  reflect() {
    const i = talkTo
    dlg.close()
    if (idx !== i) visit(i)
    tab(1)
    $('#note').focus()
  },
  export: exportNote,
  card: pledgeCard,
  resetLab() {
    Object.assign(lab, { fog: 5, wind: 4, warm: 0 })
    sheet('lab')
  },
  reset() {
    if (!confirm('確定清除這台裝置上的走訪、測驗、反思與行動紀錄？')) return
    log = blank()
    save()
    openBox('journal')
  },
  in: () => island?.zoom(1.3),
  out: () => island?.zoom(1 / 1.3),
  async full() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('此瀏覽器不支援全螢幕，可改用「加入主畫面」。')
    }
  },
  time() {
    if (!island) return
    const [m, k, name] = cycle[island.mode]
    island.daylight(m, calm)
    document.body.dataset.time = m
    sound.set({ night: m === 'night' ? 1 : 0 })
    $('[data-do=time]').innerHTML = icon(k)
    toast(m === 'night' ? '夜晚：路燈、窗戶與螢火蟲亮了' : name)
  },
  ambient() {
    prefs.ambient = !prefs.ambient
    sound.start()
    sound.set({ ambient: prefs.ambient })
    save()
    paintTools()
    toast(prefs.ambient ? '環境音景已開啟' : '環境音景已關閉')
  },
  sheet: (a) => sheet(a),
  device: (a) => sheet('device', a),
  power(id) {
    if (!island) return
    sound.cue(island.lab.toggle(id) ? 'on' : 'off')
    devState(id)
  },
  board() {
    island?.lab.devices.cable.board()
    look('dev:cable')
  },
  tidy() {
    log.planted = []
    save()
    island?.lab.resetProps()
    seedList()
    if ($('#verdict')) $('#verdict').textContent = ''
    toast('物品已歸回原位')
  },
  drop,
  hear: (id) => talk(plant[id].say ?? stops[plant[id].st].body.slice(0, 2).join(''), 1),
  testvoice: () => talk('你好，歡迎來到山嶼植境，我是你的導覽員。', 1),
  async install() {
    installer?.prompt()
    installer = null
    dlg.close()
  },
}
for (const k of ['lab', 'explore', 'journal', 'settings', 'map', 'guide', 'geo']) actions[k] = () => open(k)
/** 前後站。導覽播放中會接著播 */
function hop(d) {
  const go = touring && narrator.playing,
    to = part + d
  if (to > 4) return special(5)
  if (to >= 0) visit(to, go, all)
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  sound.start()
  const d = b.dataset
  if (d.n != null) return visit(+d.n)
  if (d.tab != null) return tab(+d.tab)
  if (d.line != null) return playLine(+d.line)
  if (d.open) return sheet('species', d.open)
  if (d.sp) {
    halt()
    playerUI()
    showSpecies(d.sp)
    return look(plantKey(plant[d.sp]), idx)
  }
  if (d.kind) {
    kind = d.kind
    $$('[data-kind]').forEach((x) => x.setAttribute('aria-pressed', x === b))
    return
  }
  if (d.pick != null) {
    log.choice[idx] = +d.pick
    save()
    $$('[data-pick]').forEach((x) => x.classList.toggle('picked', x === b))
    $('#reply').innerHTML = reply(idx)
    return sound.cue('tap')
  }
  if (d.ans) {
    const [i, k, j] = d.ans.split('.').map(Number)
    log.quiz[i + '.' + k] = j
    save()
    openBox('quiz')
    return sound.cue(j === quizOf(i)[k][2] ? 'ok' : 'no')
  }
  if (d.ask != null) {
    const [q, a] = more[talkTo].ask[d.ask]
    note('met', talkTo)
    $('#chat').insertAdjacentHTML('beforeend', `<p class="me">${q}</p><p class="say">${a}</p>`)
    b.classList.add('picked')
    $('#chat').lastElementChild.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
    return talk(a, more[talkTo].pitch)
  }
  if (d.scale) {
    const [k, n] = d.scale.split('.')
    log[k] = +n
    save()
    return openBox('journal')
  }
  actions[d.do]?.(d.arg)
})
dlg.addEventListener('click', (e) => {
  if (e.target !== dlg) return
  const r = dlg.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close()
})
document.addEventListener('input', (e) => {
  const v = e.target
  if (v.dataset.act) {
    log.acts[v.dataset.act] = v.checked
    if (v.checked) sound.cue('ok')
    return save()
  }
  if (v.dataset.send != null) {
    if (v.value === '' || !island) return
    return void island.lab.send(+v.dataset.send, +v.value)
  }
  switch (v.id) {
    case 'warm':
    case 'wind':
    case 'fog':
      lab[v.id] = +v.value
      return meters()
    case 'labAt':
      lab.at = +v.value
      return meters()
    case 'zonesOn':
      if (view === 'lab') lab.zones = v.checked
      return island?.zones(v.checked)
    case 'seedwind':
      $('#seedwindV').textContent = v.value + ' m/s'
      return
    case 'voice':
      narrator.preferred = prefs.preferred = v.value
      break
    case 'speed':
      narrator.rate = prefs.speed = +v.value
      $('#rate').textContent = prefs.speed + ' ×'
      break
    case 'calmOn':
      calm = v.checked
      prefs.calm = calm ? 1 : -1
      break
    case 'stillOn':
      prefs.still = v.checked
      island?.pause(v.checked)
      break
    case 'voiceOn':
      prefs.voice = v.checked
      narrator.muted = !v.checked
      break
    case 'ambientOn':
      prefs.ambient = v.checked
      sound.set({ ambient: v.checked })
      paintTools()
      break
    case 'effectsOn':
      prefs.effects = v.checked
      sound.set({ effects: v.checked })
      sound.cue('tap')
      break
    case 'briefOn':
      prefs.brief = v.checked
      if (part !== null) {
        halt()
        line = 0
        playerUI()
      }
      break
    case 'note':
      log.notes[idx] = v.value
      break
    case 'plan':
      log.plan = v.value
      break
    default:
      return
  }
  save()
})
window.addEventListener('keydown', (e) => {
  if (dlg.open || e.target.matches('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Home' || e.key === 'Escape') return home()
  if (e.key === ' ' && part !== null && !e.target.matches('button,summary,a')) {
    e.preventDefault()
    return toggleTour()
  }
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    island?.rotate(e.key === 'ArrowLeft' ? -0.19 : 0.19)
    if (idx < 0) update()
  } else if (['+', '-', '='].includes(e.key)) island?.zoom(e.key === '-' ? 0.8 : 1.25)
})

// ───────────────────────── 啟動 ─────────────────────────
save()
paintTools()
setTimeout(() => {
  try {
    island = world(picked, update, { tip })
    island.pause(prefs.still)
    if (calm && !prefs.calm) toast('系統設定為減少動態，鏡頭會直接切換。可到右上角設定開啟飛行運鏡。', 6000)
    island.lab.judge = judge
    island.lab.onGrab = () => sound.cue('pick')
    island.lab.onSea = (q) => toast(q.name + '掉進海裡了，它會漂回苗圃。')
  } catch (e) {
    console.warn(e)
    document.body.dataset.basic = 'yes'
    toast('此裝置無法啟動 WebGL 2，已切換文字與語音版。')
  }
  $('#loading').classList.add('done')
  setTimeout(() => $('#loading').remove(), 700)
  const n = /^#station-([1-5])$/.exec(location.hash)
  if (n) visit(n[1] - 1)
}, 60)

// ───────────────────────── PWA ─────────────────────────
let installer = null
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installer = e
})
// 本機測試離線功能時，網址加上 ?sw
if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) {
  const had = !!navigator.serviceWorker.controller
  navigator.serviceWorker.register('./sw.js').catch(() => toast('離線快取未啟用，仍可線上探索。'))
  navigator.serviceWorker.addEventListener('controllerchange', () => had && toast('網站已更新，重新整理即可使用新版。', 7000))
  // 閒置後補存較大的物理引擎，之後離線也能做實驗
  addEventListener('load', () => setTimeout(() => !navigator.connection?.saveData && navigator.serviceWorker.ready.then((r) => r.active?.postMessage('warm')), 9000))
}
if (new URLSearchParams(location.search).has('debug')) window.app = { get island() { return island }, narrator, sound, get state() { return { idx, part, line, touring, view } }, playLine, visit, sheet }
