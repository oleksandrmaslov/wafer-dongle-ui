// WAFER sound. Everything is made here, from numbers: no files, no samples.
// Effects are small things that are hit, rubbed or dropped: glass, a silicon die, a wheel with detents, a fine saw, one drop of liquid.
// Music is three tracks that write themselves while they play. The same place in a song always sounds the same, so it can be scrubbed.
//   WAFER.sound.start()                         from a click: opens the audio and takes the mute off
//   WAFER.sound.play('tap', { gain, pitch, pan })
//   WAFER.sound.music.play() pause() next(dir) seek(0 to 1) volume(0 to 1)
//   WAFER.sound.attach(dev)                     follows dev.music and writes its spectrum and beat. dev.music stays the truth
//   WAFER.sound.muted = true or false
//   WAFER.sound.render('tap') or render(1, 20, 60)   the same sound into a buffer, for tests: an effect, or track, seconds, from second
(() => {
  const W = window.WAFER = window.WAFER || {}, SR = 48000, TAU = Math.PI * 2, { sin, exp, min, max, floor, abs, PI } = Math
  const hash = (a, b = 0, c = 0) => { const s = sin(a * 127.1 + b * 311.7 + c * 74.7 + 3.3) * 43758.5453; return s - floor(s) }, db = x => 10 ** (x / 20)

  // ==================== effects: drawn sample by sample once, then only played
  class Tape {
    constructor(d, seed = 1) { this.a = new Float32Array(floor(d * SR)); this.s = seed * 7919 + 17 }
    rnd() { this.s = (this.s * 16807) % 2147483647; return this.s / 1073741823.5 - 1 }
    // something is struck: a few tones that die away. list = [hertz, seconds, loudness]. A soft contact (seconds) takes the high ones out
    hit(list, { at = 0, g = 1, contact = .0004 } = {}) { const i0 = floor(at * SR), n0 = max(2, contact * SR); for (const [f, d, k] of list) { const w = TAU * f / SR, amp = g * k / (1 + (f * contact * 2.2) ** 2), n = min(this.a.length - i0, d * 7 * SR), q = exp(-1 / (d * SR)); let e = amp; for (let i = 0; i < n; i++) { this.a[i0 + i] += e * sin(w * i) * (i < n0 ? .5 - .5 * Math.cos(PI * i / n0) : 1); e *= q } } return this }
    // something is rubbed: noise through one moving band. f = [from, to] hertz, env(q) = loudness from 0 to 1
    rub(f, d, { at = 0, g = 1, q = 1.2, low = false, env = q => sin(PI * q), teeth = 0, bite = 0 } = {}) {
      const i0 = floor(at * SR), n = min(this.a.length - i0, floor(d * SR)); let a = 0, b = 0
      for (let i = 0; i < n; i++) { const u = i / n, F = f[0] * (f[1] / f[0]) ** u, k = Math.tan(PI * min(.45, F / SR)), h = 1 / (1 + k / q + k * k), x = this.rnd(), v1 = h * (a + k * (x - b)), v2 = b + k * v1; a = 2 * v1 - a; b = 2 * v2 - b; const t = teeth ? 1 - bite * ((i * teeth / SR) % 1) : 1; this.a[i0 + i] += (low ? v2 : v1 / q * 1.4) * env(u) * g * t } return this
    }
    // something bends: one tone that slides
    slide(f, d, { at = 0, g = 1, curve = 1, env = q => sin(PI * q) ** .7, second = 0 } = {}) { const i0 = floor(at * SR), n = min(this.a.length - i0, floor(d * SR)); let p = 0; for (let i = 0; i < n; i++) { const u = i / n, F = f[0] * (f[1] / f[0]) ** (u ** curve); p += TAU * F / SR; this.a[i0 + i] += (sin(p) + second * sin(2 * p)) * env(u) * g } return this }
    done(peak) { const a = this.a; let m = 0, l = 0, o = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; o = x - l + .9985 * o; l = x; a[i] = o; } for (const x of a) m = max(m, abs(x)); const k = db(peak) / (m || 1), n = a.length, f = min(n >> 2, 480); for (let i = 0; i < n; i++) a[i] *= k * (i > n - f ? (n - i) / f : 1); return a }
  }
  const GLASS = (f, d, k = 1) => [[f, d, 1], [f * 2.32, d * .6, .5], [f * 4.25, d * .34, .28], [f * 6.63, d * .2, .14]].map(m => [m[0], m[1], m[2] * k]), SILICON = (f, d) => [[f, d, 1], [f * 1.73, d * .75, .62], [f * 2.71, d * .5, .45], [f * 4.6, d * .3, .3]]
  const up = q => q ** 1.8 * (1 - q) * 3.9, fade = q => (1 - q) ** 2, swell = q => min(1, q * 9) * (1 - q) ** 1.4
  // name: [length, peak in dBFS, how it is made, how many variants]
  const FX = {
    detent: [.05, -22, (t, v) => t.hit([[1980 + v * 60, .0042, 1], [3720, .003, .7], [6100, .0018, .4]], { g: .45, contact: .0001 }).hit([[430 + v * 9, .009, .8], [2240, .0045, 1], [4150, .003, .6]], { at: .0072, contact: .00012 }), 4], // over the tooth, and into its place
    click: [.06, -17, (t, v) => t.hit([[610, .007, .9], [240, .011, .7]], { contact: .0009, g: .8 }).hit([[3350 + v * 70, .0036, 1], [5150, .0026, .8], [7900, .0016, .5]], { at: .0032, contact: .00006, g: 1.7 }), 3],
    unclick: [.05, -21, (t, v) => t.hit([[3900 + v * 80, .0028, 1], [6200, .002, .6]], { contact: .00008 }).hit([[820, .006, .7], [1900, .004, .5]], { at: .0026, contact: .0005 }), 3],
    touch: [.07, -29, t => t.rub([700, 420], .045, { low: true, q: .7, env: swell, g: 1.3 }).hit(GLASS(1180, .009), { g: .1, contact: .0014 })],
    tap: [.14, -19, (t, v) => t.hit([[172, .016, .7]], { contact: .0016 }).hit(GLASS(1240 + v * 25, .017), { contact: .0002, g: 1.1 }), 3],
    land: [.3, -15, (t, v) => t.hit([[128, .034, 1.1], [205, .02, .5]], { contact: .0012 }).hit(SILICON(890 + v * 20, .026), { contact: .00016, g: 1.25 }).hit(SILICON(930, .018), { at: .052, g: .34, contact: .0002 }).hit(SILICON(955, .014), { at: .083, g: .12 }), 3], // a die falls on a wafer: once, and twice more, much less
    cut: [.3, -26, (t, v) => t.rub([4700, 7300], .255, { q: 5, teeth: 212 + v * 8, bite: .8, env: q => min(1, q * 7) * (1 - q ** 5) }).rub([2300, 3100], .255, { q: 9, teeth: 106, bite: .6, g: .4, env: q => min(1, q * 7) * (1 - q ** 5) }).hit(SILICON(2050, .008), { at: .256, g: .55 }), 3], // a fine saw, and the piece comes free
    charge: [.72, -20, t => { t.slide([58, 116], .56, { g: .16, second: .5, env: up }); [0, 1, 2, 3, 4].forEach(i => t.hit(GLASS([523, 659, 784, 1047, 1319][i], .05 + i * .012), { at: .05 + i * .085, g: .5 + i * .12, contact: .0003 })) }],
    full: [.75, -18, t => t.hit([[98, .05, .5]], { contact: .003 }).hit([[392, .2, .8], [588, .17, .6], [784, .13, .45], [1176, .07, .3]], { contact: .0012 })],
    low: [.6, -18, t => t.hit([[311, .06, 1], [622, .03, .3], [933, .02, .12]], { contact: .002 }).hit([[233, .09, 1], [466, .045, .3], [700, .02, .12]], { at: .17, contact: .002 })],
    tick: [.03, -29, (t, v) => t.hit([[3150 + v * 90, .0032, 1], [5700, .002, .5]], { contact: .0001 }), 3],
    done: [1.5, -14, t => [[587, 0], [784, .16], [1175, .32]].forEach(([f, at], i) => t.hit([[f, .24, 1], [f * 2.01, .12, .3], [f * 3.9, .05, .16], [f * 5.4, .02, .08]], { at, g: .8 + i * .1, contact: .0007 }))],
    open: [.34, -20, t => t.hit([[165, .02, 1], [390, .012, .5]], { contact: .001 }).rub([520, 2900], .26, { at: .03, q: 1.6, g: .5, env: up }).hit(GLASS(880, .04), { at: .02, g: .3 })],
    close: [.32, -20, t => t.rub([2600, 480], .22, { q: 1.6, g: .45, env: q => sin(PI * q) }).hit([[182, .02, .9], [420, .012, .5]], { at: .2, contact: .001 }).hit(SILICON(1100, .012), { at: .2, g: .4 })],
    error: [.34, -18, t => t.hit([[196, .032, 1], [392, .014, .4], [610, .01, .3]], { contact: .0016 }).hit([[185, .036, 1], [370, .014, .4], [580, .01, .3]], { at: .105, contact: .0016 })],
    lost: [.16, -23, t => t.slide([2350, 860], .07, { g: .7, curve: .6, env: q => (floor(q * 9) % 2 ? .15 : 1) * (1 - q) }).rub([3800, 1500], .06, { at: .012, q: 2, g: .5, env: q => (floor(q * 7) % 2 ? 0 : 1) * (1 - q) })], // a hole in the stream
    roll: [.46, -24, t => { t.rub([900, 1500], .4, { q: 1.1, g: .28, env: q => sin(PI * q) }); let at = .008, d = .018; for (let i = 0; i < 11; i++) { t.hit([[1700 + i * 26, .004, 1], [3400, .003, .6], [420, .007, .5]], { at, g: .8 * (1 - i / 14), contact: .00015 }); at += d; d *= 1.16 } }], // the drum: detents that come to rest
    sink: [.34, -25, t => t.slide([330, 128], .3, { curve: .7, env: swell }).rub([900, 260], .3, { low: true, g: .5, env: swell })],
    rise: [.3, -26, t => t.slide([150, 340], .26, { curve: 1.2, env: q => sin(PI * q) }).rub([300, 1300], .26, { low: true, g: .5, env: q => sin(PI * q) })],
    zoom: [.4, -22, t => t.slide([196, 392], .34, { g: .5, env: up }).rub([600, 4200], .34, { q: 1.4, g: .7, env: up }).hit(GLASS(1570, .03), { at: .3, g: .16 })],
    shrink: [.4, -22, t => t.slide([392, 185], .3, { g: .5, env: q => sin(PI * q) }).rub([3800, 520], .28, { q: 1.4, g: .6, env: q => sin(PI * q ** .8) }).hit(SILICON(1240, .014), { at: .285, g: .5 })],
    drop: [.24, -19, t => t.slide([410, 1180], .15, { curve: 1.5, env: q => min(1, q * 14) * exp(-q * 4.2) }).slide([760, 1500], .07, { at: .075, g: .22, curve: 1.4, env: q => min(1, q * 10) * exp(-q * 4) }).hit([[120, .02, .3]], { contact: .003 })], // one bubble closes
    lift: [.16, -22, t => t.rub([420, 1900], .06, { q: 1.3, g: .8, env: swell }).slide([470, 790], .1, { at: .012, g: .5, env: fade }).hit(SILICON(1650, .008), { at: .006, g: .35 })],
    plug: [.42, -13, t => t.rub([1700, 2600], .06, { q: 2, g: .35, teeth: 90, bite: .7 }).hit([[118, .04, 1], [246, .028, .8], [612, .018, .6], [1720, .009, .5], [3300, .005, .35]], { at: .058, contact: .0003 }).hit([[520, .012, .3], [2100, .006, .25]], { at: .088 })],
    unplug: [.3, -17, t => t.hit([[225, .02, 1], [560, .014, .7], [1850, .007, .5]], { contact: .0004 }).rub([2500, 1300], .07, { at: .012, q: 2, g: .4, teeth: 84, bite: .7, env: fade }).hit([[150, .022, .4]], { at: .07, contact: .002 })],
  }
  const made = {}, make = (name, v = 0) => made[name + v] ||= (() => { const [d, peak, fn] = FX[name], t = new Tape(d, v * 13 + name.length + 1); fn(t, v); return t.done(peak) })()
  const PAN = { detent: .22, click: .22, unclick: .22, plug: 0 } // the mouse is on the right

  // ==================== music
  const hz = m => 440 * 2 ** ((m - 69) / 12), LEN = 212
  const curve = (() => { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * 1.6) / Math.tanh(1.6) } return c })()
  const noises = new WeakMap(), noise = ctx => { let b = noises.get(ctx); if (!b) { b = ctx.createBuffer(1, SR * 2, SR); const a = b.getChannelData(0); let s = 4711; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 1073741823.5 - 1 } noises.set(ctx, b) } return b }

  class Band { // one player with its instruments. in = everything that sounds goes there
    constructor(ctx, out) {
      const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g }; this.ctx = ctx; this.G = G; this.out = G(0, out); this.dry = G(1, this.out); this.duck = G(1, this.dry)
      const c = this.room = ctx.createConvolver(), n = floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate); // an impulse has to have the rate of the device
      for (let k = 0; k < 2; k++) { const a = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const q = i / n, x = (hash(i, k, 9) * 2 - 1) * exp(-q * 6.2) * min(1, i / 300); l += (x - l) * (.55 - .4 * q); a[i] = l } } c.buffer = ir; c.connect(G(.9, this.dry)); this.rev = G(1, c)
      const d = this.echo = ctx.createDelay(1.5), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; const fb = G(.42, d); d.connect(f); f.connect(fb); f.connect(G(.8, this.duck)); this.del = G(1, d)
    }
    pan(p, to) { if (!p || !this.ctx.createStereoPanner) return to; const n = this.ctx.createStereoPanner(); n.pan.value = max(-1, min(1, p)); n.connect(to); return n }
    env(t, a, d, g, to, hold = 0) { const n = this.G(0, to), p = n.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(g, t + a); if (hold) p.setValueAtTime(g, t + a + hold); p.setTargetAtTime(0, t + a + hold, d / 3); return n }
    osc(type, f, t, end, to, det = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o }
    filt(type, f, q, to) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b }
    kick(t, g, f = 46, d = .3) { const e = this.env(t, .002, d, g, this.dry), o = this.osc('sine', f * 3.4, t, t + d * 2.4, e); o.frequency.exponentialRampToValueAtTime(f * 1.25, t + .035); o.frequency.exponentialRampToValueAtTime(f, t + .14); this.hiss(t, .008, g * .16, 'bandpass', 2600, 1); const p = this.duck.gain; p.setTargetAtTime(1 - .5 * min(1, g * 1.4), t, .006); p.setTargetAtTime(1, t + .05, .075) }
    hiss(t, d, g, type, f, q = .7, pan = 0, send = 0, a = .001) { const s = this.ctx.createBufferSource(); s.buffer = noise(this.ctx); s.loop = true; const e = this.env(t, a, d, g, this.pan(pan, this.dry)), b = this.filt(type, f, q, e); s.connect(b); if (send) e.connect(this.G(send, this.rev)); s.start(t, hash(t * 91) * 1.6); s.stop(t + a + d * 2.5 + .02) }
    // the bass: two saws a hair apart, a filter that opens like a blade going in
    blade(t, m, d, g, open = 900) { const f = hz(m), sh = this.ctx.createWaveShaper(); sh.curve = curve; sh.connect(this.duck); const e = this.env(t, .006, .12, g, sh, max(.02, d - .05)), b = this.filt('lowpass', 150, 7, e), p = b.frequency; p.setValueAtTime(220, t); p.exponentialRampToValueAtTime(open, t + .03); p.exponentialRampToValueAtTime(300, t + min(.5, d)); this.osc('sawtooth', f, t, t + d + .3, b, -7); this.osc('sawtooth', f, t, t + d + .3, b, 7); this.osc('sine', f, t, t + d + .3, this.G(.22, e)) }
    round(t, m, d, g) { const e = this.env(t, .005, .1, g, this.duck, max(.02, d - .04)), b = this.filt('lowpass', 1100, 1.5, e); this.osc('sawtooth', hz(m), t, t + d + .3, this.G(.5, b)); this.osc('sine', hz(m), t, t + d + .3, this.G(.3, e)) }
    pluck(t, m, d, g, { type = 'triangle', cut = 3000, q = 2, pan = 0, rev = .2, del = 0 } = {}) { const e = this.env(t, .002, d, g, this.pan(pan, this.duck)), b = this.filt('lowpass', cut, q, e), p = b.frequency; p.setValueAtTime(cut, t); p.exponentialRampToValueAtTime(max(200, cut * .16), t + d * .8); this.osc(type, hz(m), t, t + d * 2.2, b); if (rev) e.connect(this.G(rev, this.rev)); if (del) e.connect(this.G(del, this.del)) }
    tine(t, m, d, g, pan = 0) { const e = this.env(t, .003, d, g, this.pan(pan, this.duck)), f = hz(m), c = this.osc('sine', f, t, t + d * 2.4, e), k = this.env(t, .001, d * .3, f * 1.5, c.frequency); this.osc('sine', f * 2, t, t + d * 2.4, k); this.osc('sine', f, t, t + d * 2.4, this.G(.35, e), 5); e.connect(this.G(.35, this.rev)) }
    bell(t, m, g, pan = 0, d = 1.4) { const to = this.pan(pan, this.dry), f = hz(m); for (const [r, k, l] of [[1, 1, 1], [2.32, .3, .5], [4.25, .12, .25]]) { const e = this.env(t, .003, d * l, g * k, to); this.osc('sine', f * r, t, t + d * l * 2.4, e); e.connect(this.G(.6, this.rev)) } }
    pad(t, m, d, g, { pan = 0, a = 1.4, r = 2.2, cut = 900, peak = 1500, wide = 8 } = {}) { const e = this.G(0, this.pan(pan, this.duck)), p = e.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(g, t + a); p.setValueAtTime(g, t + max(a, d)); p.linearRampToValueAtTime(0, t + max(a, d) + r); const end = t + max(a, d) + r + .05, b = this.filt('lowpass', cut, .8, e); b.frequency.setValueAtTime(cut, t); b.frequency.linearRampToValueAtTime(peak, t + d * .55); b.frequency.linearRampToValueAtTime(cut, end); const s = this.G(.34, b); this.osc('sawtooth', hz(m), t, end, s, -wide); this.osc('sawtooth', hz(m), t, end, s, wide); this.osc('sine', hz(m), t, end, this.G(.5, b)); e.connect(this.G(.5, this.rev)) }
    dust(t, d, g) { const b = this.ctx.createBuffer(2, SR * 4, SR); for (let k = 0; k < 2; k++) { const a = b.getChannelData(k); for (let i = 0; i < 90; i++) { const at = floor(hash(i, k, 1) * (SR * 4 - 200)), v = hash(i, k, 2) ** 4, n = 6 + floor(hash(i, k, 3) * 60); for (let j = 0; j < n; j++) a[at + j] += v * (hash(i, j, k) * 2 - 1) * exp(-j / n * 4) } } const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(this.filt('highpass', 900, .5, this.G(g, this.dry))); s.start(t); s.stop(t + d); this.tail = s }
  }

  // ---------- the three tracks. step(b, t, bar, s, d, first): bar and sixteenth, d = length of a sixteenth. first = we just came in here
  const CH1 = [[50, [53, 57, 60, 64]], [46, [53, 57, 58, 62]], [43, [53, 58, 60, 62]], [45, [52, 55, 58, 61]]], CH2 = [[49, [56, 59, 63, 64]], [45, [56, 59, 61, 64]], [52, [56, 59, 63, 66]], [47, [54, 58, 61, 66]]], CH3 = [[41, [57, 60, 64, 67]], [38, [57, 60, 65, 67]], [46, [58, 62, 65, 69]], [48, [55, 60, 62, 67]]]
  const PENTA = [62, 65, 67, 69, 72, 74, 77], ARP = [0, 2, 1, 3, 2, 0, 3, 1, 2, 3, 0, 2]
  const TRACKS = [
    { bpm: 96, swing: .16, echo: 3, gain: .36, bars: [2, 1], // Dicing Street: dusty and dark, a saw for a bass
      step(b, t, bar, s, d, first, q) {
        const k = (bar >> 1) % 4, c = CH1[k], full = bar > 1 && q < .97, brk = q > .46 && q < .54, drums = full && !brk
        if (first) b.dust(t, 600, .6)
        if (drums) { if (s === 0 || s === 10 || (s === 7 && hash(bar, 1) > .45) || (s === 14 && bar % 4 === 3)) b.kick(t, s === 0 ? .4 : .3, 50, .22); if (s === 4 || s === 12) { b.hiss(t + .012, .13, .5, 'bandpass', 1750, .8, 0, .3); b.pluck(t + .012, 50, .08, .2, { cut: 900, rev: .15 }) } if (s === 15 && hash(bar, 4) > .6) b.hiss(t, .05, .09, 'bandpass', 1900, 1) }
        if (q < .97) b.hiss(t, s % 4 === 2 ? .07 : .026, (s % 2 ? .1 : .2) * (.6 + .6 * hash(bar, s)), 'highpass', 6200, .7, s % 4 === 1 ? .5 : -.35)
        if (bar > 1) { const P = bar % 2 ? [[0, 3, 0], [6, 2, 0], [8, 2, 12], [11, 4, 7]] : [[0, 5, 0], [7, 2, 0], [10, 3, [3, 4][k % 2]], [14, 2, k === 1 ? -1 : -2]]; for (const [at, n, up] of brk ? [[0, 14, 0]] : P) if (at === s) b.blade(t, c[0] - 12 + up, n * d, .17, brk ? 900 : 1300 + 1500 * hash(bar, at)) }
        if (s === 0 || s === 6 || (s === 11 && hash(bar, 7) > .5)) c[1].forEach((m, i) => b.tine(t + i * .009, m, s ? .26 : .7, .16, (i - 1.5) * .5))
        if (first && s) c[1].forEach((m, i) => b.tine(t, m, .4, .12, (i - 1.5) * .28))
        if (q > .2 && s % 2 === 0 && hash(bar, s, 5) > .8) b.pluck(t, PENTA[floor(hash(bar, s, 6) * 7)] + 12, .34, .2, { cut: 3600, pan: hash(s, bar) - .5, rev: .4, del: .5 })
      } },
    { bpm: 124, swing: 0, echo: 3, gain: .56, // Etch Rate: bright and exact, three against four
      step(b, t, bar, s, d, first, q) {
        const c = CH2[(bar >> 1) % 4], i = bar * 16 + s, full = bar > 1 && q < .97, brk = q > .5 && q < .57
        if (full && !brk && s % 4 === 0) b.kick(t, .36, 54, .17); if (full && s % 4 === 2) b.hiss(t, .05, .26, 'highpass', 7600, .7, .3); if (full && !brk && (s === 4 || s === 12)) b.hiss(t, .1, .42, 'bandpass', 2100, .9, -.15, .4); if (full && s % 4 === 3 && hash(bar, s) > .5) b.hiss(t, .018, .16, 'highpass', 9000, .7, -.5)
        const n = ARP[i % 12], m = c[1][n] + (i % 3 === 0 ? 12 : 0) + (hash(bar >> 2, s) > .82 ? 12 : 0), open = 1500 + 3300 * (.5 + .5 * sin(i / 64 * TAU / 4)); b.pluck(t, m, .11, i % 3 === 0 ? .17 : .11, { type: 'square', cut: open, q: 3, pan: ((i % 4) - 1.5) * .45, rev: .2, del: .34 })
        if (full && !brk && s % 4 === 2) b.round(t, c[0] - 12 + (s === 14 ? 12 : 0), d * 1.6, .24); if (full && s % 8 === 5) b.round(t, c[0] - 12, d * .8, .15)
        if ((s === 0 && bar % 2 === 0) || first) c[1].forEach((m, k) => b.pad(t, m, d * (32 - (bar % 2 * 16 + s)) - .1, .085, { a: first ? .08 : .25, r: .4, cut: 1500, peak: 3400, pan: (k - 1.5) * .6 }))
        if (q > .15 && (i * 5) % 32 === 0) b.bell(t, c[1][floor(hash(bar, 3) * 4)] + 24, .1, hash(bar, s) - .5, .5)
      } },
    { bpm: 72, swing: 0, echo: 4, gain: .76, // Clean Room: slow and wide, filtered air
      step(b, t, bar, s, d, first, q) {
        const c = CH3[(bar >> 1) % 4], left = d * (32 - (bar % 2 * 16 + s))
        if ((s === 0 && bar % 2 === 0) || first) { c[1].forEach((m, k) => { b.pad(t, m, left - .6, .1, { a: first && s + bar % 2 ? .3 : 1.5, r: 2.6, cut: 700, peak: 2100 + 900 * hash(bar, k), pan: (k - 1.5) * .6, wide: 10 }); if (k > 1) b.pad(t + .2, m + 12, left - .8, .06, { a: 2, r: 2.6, cut: 1800, peak: 5200, pan: (1.5 - k) * .7, wide: 12 }) }); b.pad(t, c[0] - (c[0] > 43 ? 12 : 0), left - .3, .1, { a: first ? .2 : .7, r: 1.4, cut: 260, peak: 420, wide: 3 }) }
        if (s === 0 || s === 8) b.kick(t, s ? .11 : .17, 46, .3); if (s === 4 || s === 12) b.hiss(t, .035, .12, 'bandpass', 5200, 2, s === 4 ? .35 : -.35, .5)
        if (hash(bar, s, 2) > .87) b.bell(t, [69, 72, 74, 76, 79, 81, 84][floor(hash(bar, s, 3) * 7)], .12 + .06 * hash(s, bar), hash(bar, s, 4) * 1.4 - .7, 1.9)
        if (s === 0 && bar % 4 === 2) b.hiss(t, 1.6, .05, 'bandpass', 3600, .8, 0, .6, 1.5)
      } },
  ]

  // the player: writes a little ahead of what is heard
  class Player {
    constructor(ctx, out) { this.ctx = ctx; this.out = out; this.on = false; this.track = 0; this.at = .41 * LEN; this.len = LEN; this.t0 = 0; this.next = 0; this.band = null }
    get T() { return TRACKS[((this.track % 3) + 3) % 3] } get step() { return 60 / this.T.bpm / 4 }
    get pos() { return this.on ? this.ctx.currentTime - this.t0 : this.at } // seconds into the song
    begin(delay = .05, ramp = .02) { this.end(); const c = this.ctx, t = c.currentTime + delay, b = this.band = new Band(c, this.out); b.echo.delayTime.value = this.step * this.T.echo; b.out.gain.setValueAtTime(0, c.currentTime); b.out.gain.setValueAtTime(0, t); b.out.gain.linearRampToValueAtTime(this.T.gain, t + ramp); this.t0 = t - this.at; this.next = Math.ceil(this.at / this.step - .02); this.first = true; this.on = true; this.write(.25) }
    end(d = .05) { const b = this.band; if (!b) return; if (this.on) this.at = max(0, this.pos); this.on = false; this.band = null; const c = this.ctx, g = b.out.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, d / 3); if (c.resume) setTimeout(() => { try { b.tail?.stop() } catch { } b.out.disconnect() }, 900) }
    write(ahead) { const T = this.T, d = this.step, to = this.pos + ahead, bars = this.len * T.bpm / 240; for (let n = 0; this.next * d < to && n < 4000; n++, this.next++) { const i = this.next, bar = floor(i / 16), s = i % 16, t = max(this.ctx.currentTime + .002, this.t0 + i * d + (s % 2 ? T.swing * d : 0)); T.step(this.band, t, bar, s, d, this.first, min(.999, bar / bars)); this.first = false } }
    seek(sec) { sec = max(0, min(this.len - .1, sec)); if (this.on) { this.end(.03); this.at = sec; this.begin(.03) } else this.at = sec }
  }

  // ==================== the desk
  const loud = v => v <= 0 ? 0 : (v / .48) ** (v < .48 ? 1.3 : .8) // 48 is where it was mixed. 100 is 5 dB more
  const desk = ctx => { const G = v => { const g = ctx.createGain(); g.gain.value = v; return g }, master = G(1), fx = G(1), vol = G(1), trim = G(.72), tape = ctx.createDynamicsCompressor(), stop = ctx.createDynamicsCompressor(); tape.threshold.value = -22; tape.ratio.value = 2.2; tape.attack.value = .012; tape.release.value = .18; tape.knee.value = 12; stop.threshold.value = -5; stop.ratio.value = 20; stop.attack.value = .002; stop.release.value = .08; stop.knee.value = 3; const air = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 2800; air.gain.value = 5; low.type = 'lowshelf'; low.frequency.value = 95; low.gain.value = -3; tape.connect(low); low.connect(air); air.connect(vol); vol.connect(stop); stop.connect(trim); trim.connect(master); fx.connect(master); master.connect(ctx.destination); return { master, fx, vol, tape, air } }
  let ctx = null, D = null, P = null, A = null, data = null, dev = null, muted = true, level = .48, seen = -1, raf = 0, wait = 0; const last = {}, buffers = {}, voices = []
  const EDGE = Array.from({ length: 67 }, (_, i) => 38 * (11500 / 38) ** (i / 66)), band = new Float32Array(66)
  const follow = () => { try { heed() } catch (e) { console.warn('WAFER sound', e); dev = null } } // sound may fail, the display may not
  const heed = () => { if (!ctx || !dev || ctx.state !== 'running') return; if (abs(dev.volume / 100 - level) > .004) S.music.volume(dev.volume / 100); const m = dev.music, tr = ((m.track % 3) + 3) % 3; P.len = m.len || LEN; if (tr !== P.track) { const on = P.on; P.end(.09); P.track = tr; P.at = m.pos * P.len; if (on || m.playing) P.begin(.1, .05) } if (m.playing !== P.on) { if (m.playing) { P.at = m.pos * P.len; P.begin() } else P.end(.1) } else if (abs(m.pos * P.len - P.pos) > (P.on ? .3 : .01) && ctx.currentTime > wait) { wait = ctx.currentTime + .09; P.seek(m.pos * P.len) } }

  const S = W.sound = {
    start() {
      if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C({ latencyHint: 'interactive' }); D = desk(ctx); D.vol.gain.value = loud(level); D.master.gain.value = 0; P = new Player(ctx, D.tape); A = ctx.createAnalyser(); A.fftSize = 4096; A.smoothingTimeConstant = .5; A.minDecibels = -100; D.air.connect(A); data = new Float32Array(A.frequencyBinCount)
        setInterval(() => { if (P.on) P.write(document.hidden ? 1.6 : .22) }, 60); let i = 0; const names = Object.keys(FX), warm = () => { if (i < names.length) { make(names[i++]); setTimeout(warm, 12) } }; setTimeout(warm, 60) // drawn in small pieces, so that nothing stutters
      }
      if (ctx.state !== 'running') ctx.resume(); S.muted = false
    },
    get muted() { return muted }, set muted(v) { muted = !!v; if (D) D.master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .02) },
    get ready() { return !!ctx && ctx.state === 'running' },
    play(name, { gain = 1, pitch = 1, pan } = {}) {
      if (muted || !ctx || ctx.state !== 'running' || !FX[name]) return; const t = ctx.currentTime; if (t - (last[name] ?? -1) < .016) return; last[name] = t; while (voices.length && voices[0] < t) voices.shift(); if (voices.length > 18) return
      const n = FX[name][3] || 1, v = floor(Math.random() * n), k = name + v, b = buffers[k] ||= (() => { const a = make(name, v), b = ctx.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); return b })(), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = pitch * (n > 1 ? .985 + Math.random() * .03 : 1); g.gain.value = min(1.5, gain); s.connect(g); const p = pan ?? PAN[name] ?? 0; if (p && ctx.createStereoPanner) { const q = ctx.createStereoPanner(); q.pan.value = p; g.connect(q); q.connect(D.fx) } else g.connect(D.fx); s.start(); voices.push(t + b.duration / pitch); voices.sort((a, b) => a - b)
    },
    music: {
      play() { if (dev) dev.music.playing = true; else if (P && !P.on) P.begin(); follow() }, pause() { if (dev) dev.music.playing = false; else if (P) P.end(.1); follow() },
      next(dir = 1) { if (dev) follow(); else if (P) { const on = P.on; P.end(.09); P.track = (P.track + dir + 3) % 3; P.at = 0; if (on) P.begin(.1, .05) } }, // with a device its track has been set already
      seek(pos) { if (dev) { if (P && P.on && ctx.currentTime < wait) return; follow() } else if (P) P.seek(pos * P.len) },
      volume(v) { level = max(0, min(1, v)); if (D) D.vol.gain.setTargetAtTime(loud(level), ctx.currentTime, .025) }, get level() { return level },
    },
    attach(d) { dev = d; if (d) { S.music.volume(d.volume / 100); if (!raf) { const loop = () => { raf = requestAnimationFrame(loop); S.frame(dev) }; raf = requestAnimationFrame(loop) } } return S },
    // once per picture: the display hears what is played. May be called more often, only the first call of a moment counts
    frame(d = dev) {
      if (!d) return; if (!dev) dev = d; const m = d.music; if (!ctx || ctx.state !== 'running') { m.live = false; return } const now = ctx.currentTime; if (now === seen) return; const dt = min(.1, max(.004, now - seen)); seen = now; follow(); m.live = P.on; if (!P.on) { m.beat *= exp(-dt / .1); return } P.write(.22)
      A.getFloatFrequencyData(data); const hzBin = ctx.sampleRate / A.fftSize; for (let i = 0; i < 66; i++) { const a = EDGE[i] / hzBin, b = EDGE[i + 1] / hzBin; let v = -160; if (b - a < 1.5) { const c = (a + b) / 2, k = floor(c); const x = max(-160, data[k]), y = max(-160, data[k + 1]); v = x + (y - x) * (c - k) } else for (let k = Math.ceil(a); k <= b; k++) v = max(v, data[k]); const x = max(0, min(1, (v + 68 + i * .42) / 46)); band[i] += (x - band[i]) * (1 - exp(-dt / (x > band[i] ? .018 : .13))); m.spectrum[i] = band[i] }
      const beat = P.pos * P.T.bpm / 60, k = P.T.bpm < 80 ? 2 : 1; m.beat = exp(-((beat / k) % 1) * k * 5)
    },
    names: Object.keys(FX),
    // for tests: into a buffer instead of a loudspeaker
    async render(what, seconds = 12, from = .41 * LEN, volume = .48) {
      const fx = typeof what === 'string', C = window.OfflineAudioContext, c = new C(2, floor(SR * (fx ? FX[what][0] + .02 : seconds)), SR), d = desk(c); d.vol.gain.value = loud(volume); if (fx) { const a = make(what), b = c.createBuffer(1, a.length, SR), s = c.createBufferSource(); b.copyToChannel(a, 0); s.buffer = b; s.connect(d.fx); s.start() } else { const p = new Player(c, d.tape); p.track = what; p.at = from; p.begin(.01); p.write(seconds + 1) } return c.startRendering()
    },
  }
})()
