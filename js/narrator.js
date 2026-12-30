/** 臺灣華語（zh-TW）語音：逐句朗讀、同步字幕、可從當句續播。沒有臺灣語音時改用定時字幕。 */
const PREFER = [/hsiaochen|曉臻/i, /hsiaoyu|曉雨/i, /google.*(臺灣|台灣|taiwan)/i, /mei-?jia|美佳/i, /natural|online/i, /yating|雅婷|hanhan/i, /yunjhe|雲哲|zhiwei/i]

export class Narrator {
  constructor({ voices, sentence, state }) {
    this.on = { voices, sentence, state }
    this.synth = window.speechSynthesis
    this.voices = []
    this.rate = 1
    this.preferred = ''
    this.muted = false
    this.playing = false
    this.token = 0
    this.list = []
    this.i = 0
    if (this.synth) {
      this.load()
      this.synth.addEventListener?.('voiceschanged', () => this.load())
      setTimeout(() => this.load(), 1200)
    }
    addEventListener('pagehide', () => this.synth?.cancel())
  }
  load() {
    const rank = (v) => {
      const i = PREFER.findIndex((r) => r.test(v.name))
      return i < 0 ? 99 : i
    }
    this.voices = this.synth
      .getVoices()
      .filter((v) => /^(zh|cmn)[-_](hant[-_])?tw/i.test(v.lang))
      .sort((a, b) => rank(a) - rank(b))
    this.on.voices?.(this.voices)
  }
  get voice() {
    return this.voices.find((v) => v.name === this.preferred) ?? this.voices[0] ?? null
  }
  /** 目前是否只有字幕 */
  get silent() {
    return this.muted || !this.voices.length
  }
  static split(t) {
    return (t.match(/[^。！？；]+[。！？；]?/g) ?? [t]).map((s) => s.trim()).filter(Boolean)
  }
  speak(text, { pitch = 1, end } = {}) {
    this.stop()
    this.list = Narrator.split(text)
    this.i = 0
    this.pitch = pitch
    this.end = end
    this.playing = true
    this.on.state?.(true)
    this.next(this.token)
  }
  next(k) {
    if (k !== this.token || !this.playing) return
    if (this.i >= this.list.length) {
      this.playing = false
      const end = this.end
      this.end = null
      this.on.state?.(false)
      end?.()
      return
    }
    const s = this.list[this.i]
    this.on.sentence?.(this.i, this.list)
    const estimate = (s.length * 235) / this.rate + 500
    const forward = () => {
      if (k !== this.token) return
      clearTimeout(this.timer)
      this.i++
      this.token = ++k
      this.next(k)
    }
    if (this.silent) {
      this.timer = setTimeout(forward, estimate)
      return
    }
    // 保留參考，避免部分瀏覽器回收語音物件而漏掉結束事件
    const u = (this.utterance = new SpeechSynthesisUtterance(s))
    u.voice = this.voice
    u.lang = 'zh-TW'
    u.rate = this.rate
    u.pitch = this.pitch
    u.onend = forward
    u.onerror = (e) => {
      if (k !== this.token || e.error === 'interrupted' || e.error === 'canceled') return
      this.timer = setTimeout(forward, estimate)
    }
    this.timer = setTimeout(() => {
      if (k !== this.token) return
      this.token = ++k
      this.synth.cancel()
      this.i++
      this.next(k)
    }, estimate * 2.4 + 5000)
    this.synth.speak(u)
  }
  /** 改變語音或語速後，從當句重新開始 */
  restart() {
    if (!this.playing) return
    const k = ++this.token
    clearTimeout(this.timer)
    this.synth?.cancel()
    setTimeout(() => this.next(k), 60)
  }
  pause() {
    if (!this.playing) return
    this.playing = false
    this.token++
    clearTimeout(this.timer)
    this.synth?.cancel()
    this.on.state?.(false)
  }
  /** 續播；沒有可續播的內容時回傳 false */
  resume() {
    if (this.playing || !this.end || this.i >= this.list.length) return false
    this.playing = true
    this.on.state?.(true)
    const k = ++this.token
    setTimeout(() => this.next(k), 60)
    return true
  }
  stop() {
    const was = this.playing
    this.token++
    this.playing = false
    clearTimeout(this.timer)
    this.synth?.cancel()
    this.list = []
    this.i = 0
    this.end = null
    if (was) this.on.state?.(false)
  }
}
