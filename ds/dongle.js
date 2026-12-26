// WAFER design system, the device: what it knows, how it is touched, and how one face turns into the next.
(() => {
  const W = window.WAFER, faces = W.faces = {}
  W.sound = W.sound || { play() { }, start() { } } // replaced by sound.js
  W.face = def => { faces[def.id] = def; return def }
  // ---------- what the device knows. The page feeds in what it can really measure; the rest is a believable simulation
  W.Device = class {
    constructor() {
      this.t = 0; this.offset = 0 // ms added to the real clock, used by tests
      this.mouse = { x: .4, y: 0, vx: 0, vy: 0, speed: 0, left: false, right: false, still: 0 } // x, y from -1 to 1 around the dongle, speed in px per second
      this.battery = 84; this.plugged = false; this.stages = [400, 800, 1600, 3200]; this.dpi = 1600; this.clickPoint = .35; this.travel = [new W.Spring(0, 'key'), new W.Spring(0, 'key')] // 0 up, 1 pressed
      this.volume = 48; this.music = { playing: false, pos: .41, len: 212, track: 0, list: [['Dicing Street', 'Night Shift Fab'], ['Etch Rate', 'Night Shift Fab'], ['Clean Room', 'Night Shift Fab']], beat: 0, spectrum: new Float32Array(66) }
      this.pc = { cpu: 37, gpu: 82, ram: 54, temp: 71, watts: 214, history: { cpu: [], gpu: [], ram: [], temp: [] } }; for (const k of ['cpu', 'gpu', 'ram', 'temp']) for (let i = 0; i < 60; i++) this.pc.history[k].push(this.wave(k, i - 60))
      this.fps = { now: 60, low: 48, max: 60, times: new Float32Array(120).fill(16.7), i: 0 }; this.link = { rate: 0, lost: 0, count: 0, stamps: [] }; this.timer = { len: 1104, left: 1104, running: false, done: 0 }
      this.next = { title: 'Board review', at: null }; this.match = { health: 64, ammo: 17, magazine: 30, us: 9, them: 7, clock: 72 }; this.tick1 = 0
    }
    get now() { return new Date(Date.now() + this.offset) }
    wave(k, t) { const b = { cpu: [37, 14, .21], gpu: [78, 12, .13], ram: [54, 3, .05], temp: [69, 5, .07] }[k], v = b[0] + b[1] * (Math.sin(t * b[2] + b[0]) * .6 + Math.sin(t * b[2] * 2.7 + 1) * .3 + (W.hash(Math.floor(t) + b[0]) - .5) * .5); return W.clamp(v, 2, 99) }
    step(dt) {
      this.t += dt; const m = this.mouse; m.still += dt; m.speed *= Math.exp(-dt / .12); m.vx *= Math.exp(-dt / .12); m.vy *= Math.exp(-dt / .12); this.travel[0].to = m.left ? 1 : 0; this.travel[1].to = m.right ? 1 : 0; this.travel.forEach(s => s.step(dt))
      if (this.plugged) this.battery = Math.min(100, this.battery + dt * .8); else this.battery = Math.max(1, this.battery - dt * .002)
      const u = this.music; if (u.playing) { u.pos += dt / u.len; if (u.pos >= 1) { u.pos = 0; u.track = (u.track + 1) % u.list.length } } for (let i = 0; i < 66; i++) { const q = u.playing ? Math.abs(Math.sin(this.t * (2 + i * .07) + i) * .5 + Math.sin(this.t * 7.4 + i * .3) * .3) * (1 - i / 90) : 0; if (!u.live) u.spectrum[i] += (q - u.spectrum[i]) * (1 - Math.exp(-dt / .08)) }
      if (this.timer.running) { this.timer.left -= dt; if (this.timer.left <= 0) { this.timer.left = 0; this.timer.running = false; this.timer.done++ } }
      this.tick1 += dt; if (this.tick1 >= 1) { this.tick1 -= 1; for (const k of ['cpu', 'gpu', 'ram', 'temp']) { const v = this.wave(k, this.t); this.pc[k] = Math.round(v); this.pc.history[k].push(v); this.pc.history[k].shift() } this.pc.watts = Math.round(60 + this.pc.gpu * 1.9) }
    }
  }
  // ---------- one running face: a score (springs and sequences) with everything it needs at hand
  // Taken names on f, do not reuse them: list, parts, t, run, stop, go, add, step, playing, spring, field, def, id, dev, light, dongle, depth, shown, call
  class Face extends W.Score { constructor(def, dongle) { super(); this.def = def; this.id = def.id; this.dongle = dongle; this.dev = dongle.dev; this.light = dongle.light; this.depth = 0; this.shown = 0; def.init?.(this) } call(n, ...a) { return this.def[n] ? this.def[n](this, ...a) : undefined } }
  // ---------- the dongle
  W.Dongle = class {
    constructor(canvas, { scale = 2, order } = {}) {
      this.dev = new W.Device(); this.light = new W.Light(canvas, scale); this.canvas = canvas; this.pens = [0, 1, 2].map(() => new W.Pen(scale)); this.order = order || ['time', 'strike', 'dpi', 'click', 'link', 'music', 'pc', 'game', 'timer', 'match', 'next', 'idle']; this.live = {}; this.ear = {}
      this.cur = null; this.tr = null; this.deep = new W.Spring(0, 'sheet'); this.roll = new W.Spring(0, 'sheet'); this.x = new W.Spring(0, 'sheet'); this.side = 0; this.g = null; this.idle = 0; this.back = null
    }
    on(n, f) { (this.ear[n] ||= []).push(f); return this } emit(n, ...a) { for (const f of this.ear[n] || []) f(...a) }
    get(id) { return this.live[id] ||= new Face(faces[id], this) }
    film(f) { this.light.wear({ cols: 60, seed: 2 + Object.keys(faces).indexOf(f.id) * 3, ...f.def.film }) }
    // go to a face. via: 'roll' (a drum turns, dir 1 = the next one comes from the right), 'sink' (one layer down), 'rise' (one layer up, comes from the front), 'zoom' (grows out of rect [x, y, w, h]), 'shrink' (falls back into rect), 'none'
    go(id, { via = 'roll', dir = 1, rect = null, quiet = false } = {}) {
      if (!faces[id] || this.cur?.id === id && !this.tr) return; const to = this.get(id), from = this.cur; if (this.g && (this.g.mode === 'drag' || this.g.mode === 'hold' || this.g.mode === 'press')) this.g.mode = 'held'; this.finish(); this.deep.jump(0); if (from) from.depth = 0; if (W.reduced() && via !== 'none') via = 'fade'
      if (!from || via === 'none') { this.cur = to; to.shown = 1; to.call('enter', via); this.film(to); this.emit('face', id); return }
      const p = new W.Spring(0, via === 'zoom' || via === 'shrink' ? { k: 210, z: .74 } : 'sheet'); p.to = 1; this.tr = { from, to, via, dir, rect, p }; if (via === 'roll') { this.x.jump(this.x.x); this.roll.kick(5) } from.call('leave', via); this.cur = to; to.call('enter', via, dir); this.film(to); this.emit('face', id); if (!quiet) W.sound.play(via)
    }
    finish() { if (this.tr) { this.tr.from.shown = 0; this.tr = null; this.x.jump(0) } }
    near(dir) { const i = this.order.indexOf(this.cur.id), n = this.order.length; return this.order[((i < 0 ? 0 : i + dir) % n + n) % n] }
    next(dir = 1) { this.go(this.near(dir), { via: 'roll', dir }) }
    // ---------- touch, in display px
    down(x, y) { this.idle = 0; this.g = { x, y, x0: x, y0: y, t: 0, vx: 0, vy: 0, mode: 'press', path: 0 }; this.light.touch(x, y); this.cur.call('press', x, y); W.sound.play('touch') }
    move(x, y, dt = 1 / 60) {
      const g = this.g; if (!g) return; const dx = x - g.x, dy = y - g.y; g.vx = W.mix(g.vx, dx / dt, .4); g.vy = W.mix(g.vy, dy / dt, .4); g.x = x; g.y = y; g.path += Math.hypot(dx, dy); this.light.touch(x, y)
      if (g.mode === 'press' && Math.hypot(x - g.x0, y - g.y0) > 12) { if (this.cur.call('grab', g.x0, g.y0, x - g.x0, y - g.y0)) g.mode = 'drag'; else if (Math.abs(x - g.x0) > Math.abs(y - g.y0)) { g.mode = 'swipe'; this.finish(); g.from = this.x.x } else g.mode = 'pull' }
      if (g.mode === 'drag') this.cur.call('drag', x, y, dx, dy, g.vx, g.vy)
      if (g.mode === 'swipe') { this.x.jump(g.from + x - g.x0); this.side = this.x.x < 0 ? 1 : -1; this.get(this.near(this.side)); this.roll.to = 1 }
      if (g.mode === 'hold') this.cur.call('holdMove', x, y, dx, dy)
    }
    up() {
      const g = this.g; if (!g) return; this.g = null; this.light.release()
      if (g.mode === 'press') { if (this.cur.call('tap', g.x, g.y) !== false) W.sound.play('tap') } else if (g.mode === 'drag') this.cur.call('dragEnd', g.vx, g.vy)
      else if (g.mode === 'swipe') { const far = this.x.x + g.vx * .12; this.roll.to = 0; if (this.order.length > 1 && Math.abs(far) > 150 && Math.sign(far) === -this.side) { const x = this.x.x, dir = this.side; this.go(this.near(dir), { via: 'roll', dir }); if (this.tr) { const s = 540; this.tr.p.x = Math.abs(x) / s; this.tr.p.v = Math.abs(g.vx) / s; this.x.jump(0) } } else { this.x.to = 0; this.x.v = g.vx } }
      else if (g.mode === 'pull') { if (g.y - g.y0 < -60) this.emit('home'); else if (g.y - g.y0 > 60) this.emit('down') }
      else if (g.mode === 'hold') { this.deep.to = 0; this.light.runs.length = 0; this.light.fade(.6); /* the light of the drop goes out with the finger, otherwise it meets on the far side after the layer has gone */ this.cur.call('lift'); W.sound.play('lift') } this.emit('up')
    }
    // ---------- the mouse. Everything it does also stirs the film from its side of the rim
    pointer(x, y, vx, vy) { const m = this.dev.mouse; m.x = x; m.y = y; m.vx = vx; m.vy = vy; m.speed = Math.hypot(vx, vy); m.still = 0; this.idle = 0; this.cur?.call('look', x, y, vx, vy) }
    click(right, down) { this.idle = 0; const m = this.dev.mouse; m[right ? 'right' : 'left'] = down; const s = W.source.mouse; if (down) { const p = W.rim(s.u + (right ? .035 : -.035), 20); this.light.pour(p[0], p[1], .5, { r: 34, vx: -260, bump: .5 }) } this.cur?.call('click', right, down); W.sound.play(down ? 'click' : 'unclick') }
    wheel(steps) { // whole detents, + is away from you
      this.idle = 0; const u = W.source.mouse.u; this.light.run(u - .05 * Math.sign(steps), u + .05 * Math.sign(steps), .16, { amount: .4, r: 20 }); W.sound.play('detent'); this.emit('wheel', steps)
      if (this.cur.def.wheel && this.cur.call('wheel', steps) !== false) return; if (faces.volume) { this.back = { id: this.cur.id === 'volume' ? this.back?.id : this.cur.id, t: 0 }; if (this.cur.id !== 'volume') this.go('volume', { via: 'rise' }); this.cur.call('wheel', steps) }
    }
    plug(on) { this.idle = 0; this.dev.plugged = on; const s = W.source.cable; if (on) this.light.flood(.8, { u: s.u }); this.emit('plug', on); W.sound.play(on ? 'plug' : 'unplug'); if (on && this.cur.id !== 'strike' && faces.strike) this.go('strike', { via: 'sink' }); this.cur.call('plug', on) }
    // ---------- once per frame
    step(dt) {
      dt = Math.min(dt, 1 / 15); this.idle += dt; const d = this.dev; d.step(dt); const g = this.g
      if (g) { g.t += dt; if (g.mode === 'press' && g.t > .38) { const took = this.cur.call('hold', g.x, g.y); if (took) g.mode = 'hold'; else if (this.cur.def.below) { g.mode = 'hold'; this.deep.to = 1; W.sound.play('drop'); this.light.ripple(g.x, g.y, 2.2, { r: 34, amount: .5 }); this.light.flood(.45, { u: W.rimOf(g.x, g.y) }) } else g.mode = 'held' } }
      if (this.back && this.cur.id === 'volume') { this.back.t += dt; if (this.back.t > 1.5 && !g) { const id = this.back.id; this.back = null; this.go(id, { via: 'sink' }) } }
      this.deep.step(dt); this.x.step(dt); this.roll.step(dt); this.cur.depth = W.clamp(this.deep.x, 0, 1.1); this.light.under = this.deep.x; this.cur.step(dt); this.cur.call('tick', dt)
      if (this.tr) { this.tr.p.step(dt); this.tr.from.step(dt); this.tr.from.call('tick', dt); this.cur.shown = W.clamp(this.tr.p.x); if (this.tr.p.rest) { this.finish(); this.cur.shown = 1 } } else if (this.swiping) { const o = this.get(this.near(this.side)); o.step(dt); o.call('tick', dt) }
      this.light.simulate(dt)
    }
    get swiping() { return !this.tr && Math.abs(this.x.x) > .5 }
    render() {
      const pen = (i, f, what = 'draw') => { const g = this.pens[i]; g.begin(); f.call(what, g); return g }, T = this.tr, c = this.cur, L = this.light, B = W.blur
      if (T) {
        const p = T.p.x, q = W.clamp(p), A = { pen: pen(0, T.from), a: 1 }, N = { pen: pen(1, T.to), a: 1 }, far = W.smooth(.0, .8, q), gone = 1 - W.smooth(.25, .9, q), come = W.smooth(.05, .6, q); let o = { top: 1 }
        if (T.via === 'roll') { const s = 540 * T.dir; A.x = -s * p; N.x = s * (1 - p); o.roll = Math.max(Math.sin(Math.PI * q) ** .7, this.roll.x) }
        if (T.via === 'sink') { A.scale = 1 + .42 * p; A.blur = B.layer * far; A.a = gone; N.scale = .8 + .2 * p; N.blur = B.far * (1 - come); N.a = come; o.top = 0 }
        if (T.via === 'rise') { A.scale = 1 - .16 * p; A.blur = B.layer * far; A.a = gone; N.scale = 1.45 - .45 * p; N.blur = B.far * (1 - come); N.a = come }
        if (T.via === 'zoom') { const r = T.rect || [170, 140, 162, 130]; N.rect = [W.mix(r[0], 0, p), W.mix(r[1], 0, p), W.mix(r[2], W.W, p), W.mix(r[3], W.H, p)]; N.a = W.smooth(0, .25, q); A.blur = B.layer * far; A.scale = 1 + .5 * p; A.x = (W.W / 2 - r[0] - r[2] / 2) * p * 1.1; A.y = (W.H / 2 - r[1] - r[3] / 2) * p * 1.1; A.a = gone }
        if (T.via === 'shrink') { const r = T.rect || [170, 140, 162, 130], z = 1 - p; A.rect = [W.mix(r[0], 0, z), W.mix(r[1], 0, z), W.mix(r[2], W.W, z), W.mix(r[3], W.H, z)]; A.a = 1 - W.smooth(.6, 1, q); N.blur = B.layer * (1 - far); N.scale = 1 + .5 * z; N.x = (W.W / 2 - r[0] - r[2] / 2) * z * 1.1; N.y = (W.H / 2 - r[1] - r[3] / 2) * z * 1.1; N.a = come; o.top = 0 }
        if (T.via === 'fade') { A.a = 1 - q; N.a = q }
        L.compose(A, N, o)
      } else if (this.swiping) { const o = this.get(this.near(this.side)); L.compose({ pen: pen(0, c), x: this.x.x }, { pen: pen(1, o), x: this.x.x + 540 * this.side }, { roll: Math.min(1, Math.max(this.roll.x, Math.abs(this.x.x) / 160)) }) }
      else if (this.deep.x > .004 && c.def.below) { const d = this.deep.x, q = W.clamp(d); L.compose({ pen: pen(0, c), scale: 1 + .5 * d, blur: B.layer * W.smooth(0, .7, q), a: 1 - W.smooth(.2, .85, q) }, { pen: pen(1, c, 'below'), scale: .78 + .22 * d, blur: B.far * (1 - W.smooth(.1, .8, q)), a: W.smooth(.08, .7, q) }, { top: 0 }) }
      else { const r = this.roll.x; L.compose({ pen: pen(0, c), x: this.x.x }, null, { roll: Math.max(0, r) }) }
    }
    frame(dt) { this.step(dt); this.render() }
  }
})()
