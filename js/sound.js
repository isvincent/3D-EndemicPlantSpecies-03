/** Tone.js 即時合成音景：海浪、溪流、山風、鳥鳴、蟲鳴、霧滴。隨站點與日夜交叉淡化，說話時自動降低。 */
const MIX = [
  { sea: 0.55, wind: 0.12, bird: 0.5, bug: 0.4 },
  { stream: 0.7, bird: 0.7, bug: 0.3 },
  { stream: 0.2, wind: 0.25, bird: 0.45, drop: 0.9 },
  { wind: 0.6, bird: 0.25 },
  { wind: 1, chime: 0.5 },
]
const HOME = { sea: 0.3, wind: 0.25, bird: 0.35 }
const CUES = {
  go: ['A4', 'E5'], tap: ['E5'], ok: ['C5', 'E5', 'G5', 'C6'], no: ['E4', 'C4'], on: ['G4', 'D5'], off: ['D5', 'G4'], plant: ['G4', 'B4', 'D5', 'G5'], pick: ['D5'],
}
let loading
const load = () =>
  (loading ??= new Promise((ok, bad) => {
    if (window.Tone) return ok(window.Tone)
    const s = document.createElement('script')
    s.src = 'vendor/Tone.js'
    s.onload = () => ok(window.Tone)
    s.onerror = bad
    document.head.append(s)
  }))

export class Sound {
  constructor() {
    this.ambient = true
    this.effects = true
    this.zone = -1
    this.night = 0
  }
  /** 必須在使用者操作後呼叫，瀏覽器才允許發聲 */
  async start() {
    if (this.ready || this.starting) return
    this.starting = true
    try {
      const T = (this.T = await load())
      await T.start()
      this.master = new T.Gain(0).toDestination()
      const room = new T.Reverb({ decay: 3.2, wet: 0.32 }).connect(this.master)
      this.ch = {}
      const channel = (n) => (this.ch[n] = new T.Gain(0).connect(room))
      const noise = (n, type, f, q, rate, a, b) => {
        const filter = new T.Filter({ type: 'bandpass', frequency: f, Q: q }).connect(channel(n)), amp = new T.Gain(0.6).connect(filter)
        new T.Noise(type).connect(amp).start()
        new T.LFO(rate, a, b).connect(amp.gain).start()
        new T.LFO(rate * 0.63, f * 0.7, f * 1.5).connect(filter.frequency).start()
      }
      noise('sea', 'pink', 420, 0.5, 0.11, 0.1, 1.1)
      noise('stream', 'white', 1500, 0.6, 0.7, 0.16, 0.26)
      noise('wind', 'pink', 520, 1.6, 0.08, 0.2, 1)
      const synth = (n, type, attack, decay, sustain, release, volume) => new T.Synth({ oscillator: { type }, envelope: { attack, decay, sustain, release }, volume }).connect(channel(n))
      this.bird = synth('bird', 'sine', 0.01, 0.08, 0.1, 0.08, -20)
      this.bug = synth('bug', 'triangle', 0.02, 0.02, 0.4, 0.03, -33)
      this.dropper = new T.MembraneSynth({ pitchDecay: 0.012, octaves: 3, envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.1 }, volume: -20 }).connect(channel('drop'))
      this.chime = new T.PolySynth(T.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.01, decay: 1.6, sustain: 0, release: 1.4 }, volume: -25 }).connect(channel('chime'))
      this.fx = new T.PolySynth(T.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.2, sustain: 0.04, release: 0.3 }, volume: -17 }).toDestination()
      this.ready = true
      this.apply()
      this.tick()
    } catch (e) {
      console.warn('音效無法啟動', e)
    }
    this.starting = false
  }
  mix() {
    const m = { ...(MIX[this.zone] ?? HOME) }
    if (this.night > 0.8) {
      m.bird = (m.bird ?? 0) * 0.1
      m.bug = Math.max(m.bug ?? 0, 0.6)
    }
    return m
  }
  tick() {
    const T = this.T, r = Math.random, m = this.mix()
    if (this.ambient && !document.hidden) {
      const t = T.now() + 0.05
      try {
        if (m.bird && r() < 0.38) {
          const f = 2100 + r() * 1500, n = 2 + Math.floor(r() * 5)
          for (let i = 0; i < n; i++) this.bird.triggerAttackRelease(f * (1 + 0.12 * Math.sin(i * 1.9)), 0.06, t + i * 0.13)
        }
        if (m.bug && r() < 0.4) for (let i = 0; i < 7; i++) this.bug.triggerAttackRelease(4300, 0.03, t + i * 0.07)
        if (m.drop && r() < 0.6) this.dropper.triggerAttackRelease(300 + r() * 400, 0.05, t + r() * 0.5)
        if (m.chime && r() < 0.2) this.chime.triggerAttackRelease(['E6', 'B5', 'F#6', 'G#5'][Math.floor(r() * 4)], 1, t)
      } catch {
        /* 音符重疊時略過 */
      }
    }
    setTimeout(() => this.tick(), 1000 + r() * 1500)
  }
  apply() {
    if (!this.ready) return
    const m = this.mix()
    this.master.gain.rampTo(this.ambient ? (this.ducked ? 0.14 : 0.45) : 0, 0.6)
    for (const k in this.ch) this.ch[k].gain.rampTo((m[k] ?? 0) * 0.8, 1.6)
  }
  set(o) {
    Object.assign(this, o)
    this.apply()
  }
  cue(n) {
    if (!this.ready || !this.effects) return
    const t = this.T.now() + 0.02
    CUES[n].forEach((x, i) => {
      try {
        this.fx.triggerAttackRelease(x, 0.12, t + i * 0.09)
      } catch {
        /* 略過 */
      }
    })
  }
}
