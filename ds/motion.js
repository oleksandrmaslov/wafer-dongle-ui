// WAFER design system, motion: springs, fields of springs, and scores (sequences you can read top to bottom)
(() => {
  const W = window.WAFER, SUB = 1 / 240
  const tune = t => { const s = typeof t === 'string' ? W.spring[t] : t; return [s.k, 2 * s.z * Math.sqrt(s.k)] }
  W.clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x
  W.mix = (a, b, t) => a + (b - a) * t
  W.smooth = (a, b, x) => { const t = W.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
  W.map = (x, a, b, c, d) => c + (d - c) * W.clamp((x - a) / (b - a))
  W.hash = i => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s) }
  W.wrap = (d, n = 1) => ((d % n) + n * 1.5) % n - n / 2 // shortest way round a ring

  // one value on a spring: s.to = 5 aims, s.kick(300) hits it, s.jump(5) sets it without motion, s.x is now, s.v is its speed
  W.Spring = class {
    constructor(x = 0, t = 'die') { this.x = x; this.to = x; this.v = 0;[this.k, this.c] = tune(t) }
    tune(t) { [this.k, this.c] = tune(t); return this }
    kick(v) { this.v += v; return this }
    jump(x) { this.x = this.to = x; this.v = 0; return this }
    step(dt) { for (let n = Math.ceil(dt / SUB), h = dt / n; n-- > 0;) { this.v += (this.k * (this.to - this.x) - this.c * this.v) * h; this.x += this.v * h } }
    get rest() { return Math.abs(this.to - this.x) < .002 * (1 + Math.abs(this.to)) && Math.abs(this.v) < .02 * (1 + Math.abs(this.to)) }
  }
  // many springs side by side. link > 0 ties neighbours together, so a poke runs along as a wave; ring = the ends meet
  W.Field = class {
    constructor(n, x = 0, t = 'die', { link = 0, ring = false } = {}) { this.n = n; this.x = new Float32Array(n).fill(x); this.to = new Float32Array(n).fill(x); this.v = new Float32Array(n); this.link = link; this.ring = ring;[this.k, this.c] = tune(t) }
    tune(t) { [this.k, this.c] = tune(t); return this }
    aim(f) { for (let i = 0; i < this.n; i++) this.to[i] = typeof f === 'function' ? f(i) : f; return this }
    jump(f) { this.aim(f); this.x.set(this.to); this.v.fill(0); return this }
    kick(i, v) { i = ((i | 0) % this.n + this.n) % this.n; this.v[i] += v; return this }
    // poke around a place u (0 to 1), as a soft bump w wide
    poke(u, v, w = .04) { for (let i = 0; i < this.n; i++) { const d = this.ring ? W.wrap((i + .5) / this.n - u) : (i + .5) / this.n - u; this.v[i] += v * Math.exp(-(d * d) / (w * w)) } return this }
    step(dt) {
      const { n, x, v, to, k, c, link, ring } = this
      for (let m = Math.ceil(dt / SUB), h = dt / m; m-- > 0;) {
        for (let i = 0; i < n; i++) { let a = k * (to[i] - x[i]) - c * v[i]; if (link) { const l = i ? x[i - 1] : ring ? x[n - 1] : x[i], r = i < n - 1 ? x[i + 1] : ring ? x[0] : x[i]; a += link * (l + r - 2 * x[i]) } v[i] += a * h }
        for (let i = 0; i < n; i++) x[i] += v[i] * h
      }
    }
    get rest() { for (let i = 0; i < this.n; i++) if (Math.abs(this.v[i]) > .05 || Math.abs(this.to[i] - this.x[i]) > .01) return false; return true }
  }
  // a score plays generator functions. Inside one: yield .2 waits seconds, yield spring waits until it rests, yield () => ok waits until true, yield [a, b] waits for all
  W.Score = class {
    constructor() { this.list = []; this.parts = []; this.t = 0 }
    spring(x, t) { return this.add(new W.Spring(x, t)) }
    field(n, x, t, o) { return this.add(new W.Field(n, x, t, o)) }
    add(p) { this.parts.push(p); return p } // anything with step(dt)
    run(fn, name) { if (name) this.stop(name); const r = { g: fn(), wait: 0, name, done: false }; this.list.push(r); this.go(r, 0); return r }
    stop(name) { for (const r of this.list) if (r.name === name) r.done = true }
    playing(name) { return this.list.some(r => r.name === name && !r.done) }
    go(r, dt) {
      const ready = w => typeof w === 'number' ? w <= 0 : typeof w === 'function' ? w() : Array.isArray(w) ? w.every(ready) : w && 'done' in w ? w.done : w && 'rest' in w ? w.rest : true
      if (typeof r.wait === 'number') r.wait -= dt
      for (let i = 0; i < 40 && !r.done && ready(r.wait); i++) { const left = typeof r.wait === 'number' ? r.wait : 0, n = r.g.next(); if (n.done) r.done = true; else r.wait = typeof n.value === 'number' ? n.value + left : n.value }
    }
    step(dt) { this.t += dt; for (const r of [...this.list]) if (!r.done) this.go(r, dt); this.list = this.list.filter(r => !r.done); for (const p of this.parts) p.step(dt) }
  }
  // stretch along a speed, thinner across it, same area. v in px per second
  W.stretch = (v, amount = 1) => { const s = 1 + W.clamp(Math.abs(v) / 2600 * amount, 0, .55); return [s, 1 / s] }
  // tween with the one easing curve that is not a spring: used for cuts (a saw has constant feed) and for light
  W.Ramp = class { constructor(x = 0) { this.x = x; this.a = x; this.b = x; this.t = 1; this.d = 1 } go(b, d) { this.a = this.x; this.b = b; this.t = 0; this.d = Math.max(d, .001); return this } jump(x) { this.x = this.a = this.b = x; this.t = 1; return this } step(dt) { if (this.t < 1) { this.t = Math.min(1, this.t + dt / this.d); const q = this.t; this.x = this.a + (this.b - this.a) * (q * q * (3 - 2 * q)) } } get rest() { return this.t >= 1 } get to() { return this.b } }
  // light goes up fast and falls slowly
  W.Glow = class { constructor(up = .05, down = .45) { this.x = 0; this.to = 0; this.up = up; this.down = down } hit(e = 1) { this.x = Math.max(this.x, e); return this } step(dt) { const t = this.to > this.x ? this.up : this.down; this.x += (this.to - this.x) * (1 - Math.exp(-dt / t)); if (this.x < .001 && !this.to) this.x = 0 } get rest() { return Math.abs(this.x - this.to) < .01 } }
})()
