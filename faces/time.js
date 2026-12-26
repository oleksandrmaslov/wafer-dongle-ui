// Time. Sixty columns of dies round the rim, one for each second, and four dies cut to the clock. Reference face: other faces follow its structure.
// Sources: power comes up from the cable, seconds start at the top, a finger on the rim turns time, a hold drops to the day.
(() => {
  const W = WAFER, B = W.beat, SET = W.set.Clock, core = W.bend(W.C0)
  // ---------- small helpers, the same in time, timer and next (they are defined once, whichever face loads first)
  W.shade ||= (() => { const mem = [], a = [76, 81, 91], b = [241, 238, 230]; return l => { const k = Math.round(W.clamp(l) * 12); return k === 0 ? 'dim' : k === 12 ? 'bone' : mem[k] ||= '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k / 12).toString(16).padStart(2, '0')).join('') } })() // 0 = unlit rim die, 1 = lit
  W.soften ||= (p, room = 7) => p > 0 ? room * (1 - Math.exp(-p / room)) : p // the rim may move in only as far as there is room before the digits, outwards it is free
  W.snug ||= (n, most = 1.045) => Math.min(1, most / n.sx.x) // a die may get wider only as far as the street beside it allows
  // tiny dies that fly off a saw blade or a fuse: they stretch along their speed, fall, and cool down
  W.Sparks ||= class {
    constructor(n = 56) { this.p = Array.from({ length: n }, () => ({ x: 0, y: 0, vx: 0, vy: 0, s: 0, t: 0, d: 1 })); this.i = 0; this.live = 0; this.debt = 0 }
    spit(x, y, n, { a = -Math.PI / 2, wide = 1, v = 380, size = 4.5, life = .42 } = {}) { if (W.reduced()) return; for (; n-- > 0;) { const q = this.p[this.i = (this.i + 1) % this.p.length], r = a + (Math.random() - .5) * 2 * wide, s = v * (.35 + Math.random() * .8); q.x = x; q.y = y; q.vx = Math.cos(r) * s; q.vy = Math.sin(r) * s; q.s = size * (.55 + Math.random() * .7); q.t = q.d = life * (.5 + Math.random() * .7) } }
    // the blade of a numeral that is being cut, call it every frame
    saw(n, place, dt, rate = 70) {
      if (n.spark < .15) return; const [x, y, w, h, , , b] = place, k = n.cut.x, u = h * .335, l = h * .665, f = w * .66 * k, m = w / 2, o = w * .2 * k
      const at = { 0: [[m, h * (.5 - .23 * k), -1.57], [m, h * (.5 + .23 * k), 1.57]], 1: [[w * .34 * k, h * (1 - .7 * k), -1.57]], 2: [[f, u, 3.14], [w - f, l, 0]], 3: [[f, u, 3.14], [f, l, 3.14]], 4: [[m, h * .4 * k, -1.57], [m * k, h - (h - l) * k, 3.14]], 5: [[w - f, u, 0], [f, l, 3.14]], 6: [[w - f, u, 0]], 7: [[m * k, h - (h - u) * k, 3.14]], 8: [[m + o, u, 3.14]], 9: [[f, l, 3.14]] }[+n.ch] || []
      this.debt += dt * rate * n.spark; for (; this.debt > 1; this.debt--) { const s = at[Math.floor(Math.random() * at.length)]; if (s) { const p = b ? core(x + s[0], y + s[1]) : [x + s[0], y + s[1]]; this.spit(p[0], p[1], 1, { a: s[2], wide: .7, v: 460 }) } }
    }
    step(dt) { this.live = 0; for (const q of this.p) if (q.t > 0) { q.t -= dt; q.vy += 1300 * dt; q.vx *= 1 - 1.6 * dt; q.vy *= 1 - 1.6 * dt; q.x += q.vx * dt; q.y += q.vy * dt; this.live++ } }
    draw(g) { if (!this.live) return; const P = [new Path2D(), new Path2D(), new Path2D()]; for (const q of this.p) if (q.t > 0) { const k = q.t / q.d, v = Math.hypot(q.vx, q.vy) || 1, L = q.s * (.6 + v / 420) * .5, D = q.s * Math.min(1, k * 2) * .5, c = q.vx / v, s = q.vy / v, p = P[k > .6 ? 0 : k > .3 ? 1 : 2]; p.moveTo(q.x - c * L - s * D, q.y - s * L + c * D); p.lineTo(q.x + c * L - s * D, q.y + s * L + c * D); p.lineTo(q.x + c * L + s * D, q.y + s * L - c * D); p.lineTo(q.x - c * L + s * D, q.y - s * L - c * D); p.closePath() } g.paint(P[0], { e: 1 }); g.paint(P[1], { e: .6, a: .9 }); g.paint(P[2], { e: .25, a: .6 }) }
  }
  // the long way to change a numeral, for moments that count: heal, take light in, be cut again with sparks, answer with a ripple. Use it with yield*
  W.recut ||= function* (f, n, place, ch, { hold = 2, saw = .36, heat = .6, hue = .9 } = {}) {
    const [x, y, w, h] = place, mx = x + w / 2, my = y + h / 2; n.want = String(ch); n.fast = false; n.state = 'held'; n.cut.go(0, B * 1.6); n.sx.kick(1.1); n.sy.kick(-3.2); n.glow.to = heat
    yield B * 1.6; n.ch = n.want; const r = Math.min(w, h), s = mx < 251 ? 1 : -1; f.light.pour(mx - s * w * .24, my + h * .2, .7, { r: r * .55, hue, vx: s * 420, vy: -260 }); f.light.pour(mx + s * w * .26, my - h * .22, .5, { r: r * .4, hue: hue * .35, vx: -s * 200, vy: 180 }); n.sx.kick(-1.4); n.sy.kick(2)
    yield B * hold; n.state = 'saw'; n.glow.to = 0; n.cut.go(1, saw); W.sound.play('cut')
    yield saw; f.light.ripple(mx, my, 1.7, { r: 40, amount: .12 })
  }

  const mid = i => [SET[i][0] + SET[i][2] / 2, SET[i][1] + SET[i][3] / 2]
  const hhmm = d => String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0')

  W.face({
    id: 'time', name: 'Time', film: { cols: 60 },
    init(f) {
      f.num = [0, 1, 2, 3].map(() => f.add(new W.Numeral('0'))); f.sparks = f.add(new W.Sparks())
      f.ring = f.field(60, 0, 'bead', { link: 1500, ring: true }) // the rim as one body: a shock runs along it
      f.pop = f.field(60, 0, 'key'); f.lit = f.field(60, 0, 'key'); f.glow = new Float32Array(60) // each column by itself: push, lit, energy
      f.slide = f.field(4, 0, 'wheel'); f.lean = f.field(8, 0, 'die'); f.sink = f.field(4, 0, 'key') // digits: running, pushed away (x, y), pressed
      f.spin = f.spring(0, { k: 120, z: .5 }); f.pace = f.spring(0, 'key'); f.plate = f.spring(1, 'die'); f.street = [0, 1, 2].map(() => f.add(new W.Ramp(1))); f.open = [1, 1, 1, 1]
      f.hop = { on: false }; f.fall = -1; f.sec = -1; f.min = ''; f.shift = 0; f.at = [251, 205]
      f.num.forEach((n, i) => n.onland = () => { if (!n.fast) f.light.ripple(...mid(i), .7, { r: 50, amount: .14 }) })
    },
    clock(f) { return new Date(f.dev.now.getTime() + Math.trunc(f.shift) * 60000) },
    // everything back to a sane place, whatever was playing
    settle(f) { for (const n of ['rim', 'cut', 'minute', 'home', 'cut0', 'cut1', 'cut2', 'cut3']) f.stop(n); f.fall = -1; f.hop.on = false; f.ring.aim(0); f.pop.aim(0); f.light.calm = 1; f.street.forEach(s => s.jump(1)); f.open.fill(1); f.plate.to = 1; for (const n of f.num) { n.glow.to = 0; if (n.state === 'held') { n.ch = n.want; n.state = 'saw'; n.cut.go(1, .2) } } },

    // 1 a whole wafer lies there and takes in light from the cable, 2 the rim fills from the cable both ways, 3 two streets are sawn through it, 4 the four dies jump apart and are cut to the time
    enter(f, via) {
      const seen = via === 'roll' && Math.abs(f.dongle.x.x) > 12; f.def.settle(f); f.shift = 0; f.turning = false; f.home = null; f.armed = -1; f.spin.jump(0); const d = f.def.clock(f), hm = hhmm(d); f.sec = d.getSeconds(); f.min = hm; f.ring.jump(0); f.pop.jump(0); f.glow.fill(0); f.slide.jump(0); f.lean.jump(0)
      if (seen || W.reduced()) { f.num.forEach((n, i) => n.jump(hm[i])); f.lit.jump(i => i < f.sec ? 1 : 0); if (seen) { f.num.forEach(n => { n.sx.kick(1.4); n.sy.kick(-1.4) }); f.ring.poke(f.dongle.x.x < 0 ? .75 : .25, 300, .08) } return } // pulled in by a finger it was already read, so it only lands
      f.lit.jump(0); f.open.fill(0); f.street.forEach(s => s.jump(0)); f.plate.jump(.9); f.plate.to = 1; f.num.forEach((n, i) => { n.jump(hm[i]); n.state = 'held'; n.cut.jump(0); n.sx.jump(1); n.sy.jump(1) })
      const c = W.source.cable; f.light.pour(c.x, 330, .9, { r: 120, vy: -520, hue: 1.1 }); f.light.pour(c.x - 90, 300, .5, { r: 80, vy: -300, vx: -200, hue: .5 }); f.light.run(c.u, c.u + .5, .52, { amount: .55, r: 34, hue: 2 }); f.light.run(c.u, c.u - .5, .52, { amount: .55, r: 34, hue: 2 })
      f.run(function* () { for (let k = 0; k <= 30; k++) { for (const i of [30 + k, 29 - k]) if (i < 60 && i >= 0) { f.lit.to[i] = i < f.sec ? 1 : 0; f.pop.kick(i, 300); f.glow[i] = i < f.sec ? .5 : .2 } if (k % 2) yield .032 * (1 - k / 60) } }, 'rim')
      f.run(function* () {
        const cut = (i, wait) => f.run(function* () { yield wait; f.open[i] = 1; const n = f.num[i], [x, y] = mid(i); n.sx.kick(1.5); n.sy.kick(-1.5); f.lean.kick(i * 2, i % 2 ? 260 : -260); f.lean.kick(i * 2 + 1, i > 1 ? 220 : -220); yield B * .7; n.state = 'saw'; n.cut.go(1, .3); f.light.pour(x, y, .3, { r: 60, hue: .5 }) }, 'cut' + i)
        yield B; f.street[0].go(1, .15); W.sound.play('cut'); yield .15; f.street[1].go(1, .1); yield .1; cut(3, 0); cut(1, B); f.street[2].go(1, .1); yield .1; cut(2, 0); cut(0, B); f.ring.poke(.25, 260, .09); f.ring.poke(.75, 260, .09)
      }, 'cut')
    },
    leave(f) { f.light.calm = 1; f.light.run(0, .5, .4, { amount: .25 }); f.light.run(1, .5, .4, { amount: .25 }) },

    tick(f, dt) {
      const k = Math.exp(-dt / .42); for (let i = 0; i < 60; i++) f.glow[i] *= k
      if (!f.dongle.g) f.sink.aim(0); f.pace.to = f.turning || f.home ? 1 : 0
      f.num.forEach((n, i) => f.sparks.saw(n, SET[i], dt)); f.def.blade(f, dt); f.def.flight(f, dt); f.def.falling(f, dt)
      if (f.home) { const q = f.spin.x / f.home.from; f.shift = f.home.shift * Math.max(0, q); if (q <= .01) f.def.arrive(f) }
      const d = f.def.clock(f), s = d.getSeconds(), ms = d.getMilliseconds(), hm = hhmm(d)
      if (f.turning || f.home) { if (hm !== f.min) f.def.flick(f, hm, f.dir); return }
      if (f.playing('rim') || f.playing('minute')) return
      if (f.armed !== s && ms > 1000 - B * 2200) { f.armed = s; if (s < 59) { f.pop.to[s] = -9; const p = W.rim((s + .2) / 60, 26); f.light.pour(p[0], p[1], .16, { r: 20 }) } else if (!W.reduced()) { f.ring.aim(-9); f.light.calm = .3 } } // the next column draws back. Before a full minute the whole rim holds its breath
      if (s !== f.sec) { f.sec = s; if (s === 0 && !W.reduced()) return f.def.minute(f); if (s) f.def.second(f, s - 1); for (let j = 0; j < 60; j++) if (j !== s - 1) f.lit.to[j] = j < s ? 1 : 0 }
      if (hm !== f.min) { f.min = hm; f.num.forEach((n, i) => n.set(hm[i], { delay: (3 - i) * B * 1.5 })) }
    },
    // one second: the column has drawn back, now it snaps in, the shock and a small light run on along the rim
    second(f, i) { f.pop.to[i] = 0; f.pop.kick(i, 420); f.lit.to[i] = 1; f.lit.kick(i, 16); f.glow[i] = .8; f.ring.kick(i, 520); const u = (i + .5) / 60, p = W.rim(u, 34); f.light.pour(p[0], p[1], .3, { r: 22, hue: .2 }); f.light.run(u, u + .075, .55, { amount: .34, r: 20, hue: 1 }) },

    // the full minute: 1 the rim lets go and all light falls down both sides, 2 it meets at the bottom and splashes, 3 a spark jumps into the last digit and carries over to the next one that changes,
    // 4 each digit heals, is lit from inside, 5 is cut again with sparks, 6 the ripple reaches the rim, which starts to fill again
    minute(f) {
      f.run(function* () {
        f.ring.aim(0); f.lit.aim(1); f.pop.kick(59, 420); f.glow[59] = 1; f.fall = 0; f.fell = 0; yield () => f.fall < 0
        f.ring.poke(.5, 900, .06); f.light.ripple(251, 380, 2.4, { r: 34, amount: .7 }); f.light.pour(251, 368, .8, { r: 46, vy: -700, hue: .8 }); f.sparks.spit(251, 366, 10, { wide: .9, v: 520 }); f.light.calm = 1.6; for (const i of [0, 1, 2, 3]) f.lean.kick(i * 2 + 1, i > 1 ? -300 : -130)
        yield B * .8; const hm = hhmm(f.def.clock(f)), list = [3, 2, 1, 0].filter(i => f.num[i].want !== hm[i]); f.min = hm; let from = [251, 362]
        for (const i of list) { const to = mid(i); f.hop = { on: true, t: 0, d: .2, from, to, up: from[1] > 340 ? 60 : 92, x: from[0], y: from[1], vx: 0, vy: 0 }; yield () => !f.hop.on; f.def.hit(f, i, hm[i]); from = to; yield B * 1.4 }
        yield B * 9; f.light.calm = 1; f.sec = f.def.clock(f).getSeconds(); f.lit.aim(0); for (let j = 0; j < f.sec; j++) { f.def.second(f, j); yield B * 1.5 }
      }, 'minute')
    },
    hit(f, i, ch) { // the spark lands in digit i: its neighbours give way, then the digit is cut anew
      const [x, y] = mid(i); f.light.ripple(x, y, 1.6, { r: 36, amount: .5 }); f.sparks.spit(x, y, 7, { wide: 2.4, v: 420 })
      for (let j = 0; j < 4; j++) if (j !== i) { const [a, b] = mid(j), dx = a - x, dy = b - y, l = Math.hypot(dx, dy); f.run(function* () { yield l / W.speed; f.lean.kick(j * 2, dx / l * 190); f.lean.kick(j * 2 + 1, dy / l * 190) }) }
      f.run(function* () { yield* W.recut(f, f.num[i], SET[i], ch, { hold: 2.5, saw: .4 }); yield 100 / W.speed; f.ring.poke(W.rimOf(x, y), 420, .07) }, 'cut' + i)
    },
    falling(f, dt) { // light and columns fall by the same clock, so they can not drift apart
      if (f.fall < 0) return; f.fall = Math.min(1, f.fall + dt / .56); const q = f.fall ** 1.8, sp = 700 * f.fall ** .8 * 1.8
      for (const s of [1, -1]) { const u = s * q / 2, p = W.rim(u, 26), n = W.rim(u + s * .004, 26), l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1; f.light.pour(p[0], p[1], .34, { r: 34, vx: (n[0] - p[0]) / l * sp, vy: (n[1] - p[1]) / l * sp, hue: .09 }) }
      for (; f.fell < 30 && f.fell <= q * 30; f.fell++) for (const i of [f.fell, 59 - f.fell]) { f.lit.to[i] = 0; f.glow[i] = 1; f.pop.kick(i, 520) } if (f.fall >= 1) f.fall = -1
    },
    flight(f, dt) { const h = f.hop; if (!h.on) return; h.t += dt / h.d; const t = Math.min(1, h.t), x = W.mix(h.from[0], h.to[0], t), y = W.mix(h.from[1], h.to[1], t) - Math.sin(Math.PI * t) * h.up; h.vx = (x - h.x) / dt; h.vy = (y - h.y) / dt; h.x = x; h.y = y; f.light.pour(x, y, .5, { r: 26, vx: h.vx * .3, vy: h.vy * .3, hue: .22 }); if (h.t >= 1) h.on = false },
    blade(f, dt) { f.street.forEach((s, i) => { if (s.x < .02 || s.x >= 1) return; const p = i ? [i === 1 ? W.mix(448, 256, s.x) : W.mix(246, 54, s.x), 205] : [251, 356 - 302 * s.x]; f.sparks.spit(...core(...p), 1, { a: i ? 0 : 1.57, wide: .8, v: 560 }); f.light.pour(p[0], p[1], .28, { r: 30, vx: i ? -200 : 0, vy: i ? 0 : -200, hue: .2 }) }) },

    // ---------- touch
    press(f, x, y) { f.at = [x, y]; if (W.edge(x, y) < 46) return; const i = (x > 251) + 2 * (y > 205); f.sink.to[i] = 1 },
    hold(f) { f.light.wear({ cols: 24 }) }, lift(f) { f.light.wear({ cols: 60 }) },
    tap(f, x, y) { // the shock goes out from the finger: dies jump away from it one after the other, last of all the rim
      f.num.forEach((n, i) => { const [a, b] = mid(i), dx = a - x, dy = b - y, d = Math.hypot(dx, dy) || 1, k = Math.exp(-d / 260); f.run(function* () { yield d / W.speed; n.sx.kick(4.2 * k); n.sy.kick(-5.2 * k); f.lean.kick(i * 2, dx / d * 500 * k); f.lean.kick(i * 2 + 1, dy / d * 500 * k); n.glow.hit(.3 * k) }) })
      const u = W.rimOf(x, y); f.run(function* () { yield W.edge(x, y) / W.speed; f.ring.poke(u, -900, .05); f.light.run(u, u + .16, .5, { amount: .3 }); f.light.run(u, u - .16, .5, { amount: .3 }) })
    },
    // a finger on the rim turns it like a bezel: one column is one minute, once round is one hour
    grab(f, x, y, dx, dy) { if (W.edge(x, y) > 60 || !W.along(x, y, dx, dy)) return false; f.def.settle(f); f.home = null; f.turning = true; f.u = W.rimOf(x, y); f.spin.jump(f.spin.x); f.min = hhmm(f.def.clock(f)); return true },
    drag(f, x, y) { const u = W.rimOf(x, y), d = W.wrap(u - f.u); f.u = u; f.shift += d * 60; f.dir = Math.sign(d) || 1; f.spin.jump(f.spin.x + d * 60); f.ring.poke(u, Math.min(500, Math.abs(d) * 26000), .03); const i = Math.floor((u * 60 - f.spin.x) % 60 + 60) % 60; f.glow[i] = Math.max(f.glow[i], .8) },
    // let go: 1 the rim runs home, light ahead of it, the digits run back with it, 2 it overshoots now, 3 now is cut into all four dies
    dragEnd(f) { f.turning = false; const s = Math.sign(f.shift), a = Math.abs(f.shift); if (a < .5) { f.shift = 0; f.spin.to = 0; return } f.home = { shift: f.shift, from: s * (a > 60 ? 60 + a % 60 : a) }; f.dir = -s; f.spin.jump(f.home.from); f.spin.to = 0; f.light.run(f.u, f.u - s * Math.min(1, .25 + a / 60), .55, { amount: .6, r: 32, hue: -s * 2 }) },
    arrive(f) {
      f.home = null; f.shift = 0; const d = f.def.clock(f), hm = hhmm(d), u = d.getSeconds() / 60; f.min = hm; f.sec = d.getSeconds(); f.armed = -1; f.lit.aim(i => i < f.sec ? 1 : 0); f.light.run(u, u + .5, .6, { amount: .4, hue: 1 }); f.light.run(u, u - .5, .6, { amount: .4, hue: 1 }); f.ring.poke(u, 700, .06)
      ;[3, 2, 1, 0].forEach((i, k) => f.run(function* () { yield k * B; yield* W.recut(f, f.num[i], SET[i], hm[i], { hold: .5, saw: .28, heat: .35, hue: .7 }) }, 'cut' + i))
    },
    flick(f, hm, up) { // digits that run: each new one comes in from the side time comes from, already half cut, so it can be read
      f.min = hm; f.num.forEach((n, i) => { if (n.want === hm[i] && n.state !== 'held') return; n.ch = n.want = hm[i]; n.state = 'saw'; n.fast = true; n.cut.jump(.62); n.cut.go(1, .12); f.slide.x[i] = W.clamp(f.slide.x[i] + up * 16, -16, 16) }); W.sound.play('tick')
    },

    draw(f, g) {
      g.ring(60, i => ({ c: W.shade(f.lit.x[i]), e: f.glow[i], push: W.soften(f.ring.x[i] + f.pop.x[i], 7 + 18 * f.pace.x) }), { shift: f.spin.x % 60 })
      const [v, r, l] = f.street, solid = !f.open.every(Boolean)
      if (solid) g.put({ sx: f.plate.x }, () => f.def.plate(f, g, v.x, r.x, l.x))
      f.num.forEach((n, i) => { if (!f.open[i]) return; const [s, t] = W.stretch(f.slide.v[i], .8), k = 1 - .06 * f.sink.x[i] - .1 * Math.max(f.pace.x, Math.abs(f.slide.x[i]) / 16); n.draw(g, SET[i], { dx: f.lean.x[i * 2], dy: f.lean.x[i * 2 + 1] + f.slide.x[i], sx: t * k * W.snug(n), sy: s * k }) })
      if (f.hop.on) { const h = f.hop, [a, b] = W.stretch(Math.hypot(h.vx, h.vy), 1.6); g.die(h.x - 11, h.y - 11, 22, 22, { r: 6, e: 1, sx: a * 1.2, sy: b, rot: Math.atan2(h.vy, h.vx) }) }
      f.sparks.draw(g)
    },
    // the wafer before it is four dies: v, r, l = how far the three cuts are
    plate(f, g, v, r, l) {
      const y = 356 - 302 * v, o = { bend: 'core', e: .12 }, half = (x0, x1, k, right) => { const e = right ? x1 - (x1 - x0) * k : x0 + (x1 - x0) * k, N = [[right ? x1 : x0, 200, 12], [e, 200, 5], [e, 210, 5], [right ? x1 : x0, 210, 12]]; return k < .02 ? [[x0, 54, 20], [x1, 54, 20], [x1, 356, 20], [x0, 356, 20]] : right ? [[x0, 54, 20], [x1, 54, 20], ...N, [x1, 356, 20], [x0, 356, 20]] : [[x0, 54, 20], [x1, 54, 20], [x1, 356, 20], [x0, 356, 20], ...N.reverse()] }
      if (v < 1) g.poly([v < .02 ? [[54, 54, 20], [448, 54, 20], [448, 356, 20], [54, 356, 20]] : [[54, 54, 20], [448, 54, 20], [448, 356, 20], [256, 356, 14], [256, y, 5], [246, y, 5], [246, 356, 14], [54, 356, 20]]], o)
      else { if (r < 1) g.poly([half(256, 448, r, true)], o); if (l < 1) g.poly([half(54, 246, l, false)], o) }
      // a half that is through but not yet open waits as two solid dies
      for (let i = 0; i < 4; i++) if (!f.open[i] && v >= 1 && (i % 2 ? r : l) >= 1) f.num[i].draw(g, SET[i])
    },

    // the day under the clock. It is built up from the finger: rim first, then the lines
    below(f, g) {
      const d = f.def.clock(f), h = d.getHours(), m = d.getMinutes() / 60, k = f.depth, z = new Date(d.getTime() + (480 + d.getTimezoneOffset()) * 60000), u = W.rimOf(...f.at)
      const line = (n, y, fn) => { const q = W.smooth(.25 + n * .14, .75 + n * .14, k + .02), s = 1 + (1 - q) * .25; if (q > .01) g.put({ y, dy: (1 - q) * (y > f.at[1] ? 46 : -46), sx: s, sy: s, a: q }, fn) }
      const o = Math.abs(158 - f.at[1]) <= Math.abs(300 - f.at[1]) ? [0, 1, 2] : [2, 1, 0]
      line(o[0], 140, () => g.text(d.toLocaleDateString('en-GB', { weekday: 'long' }), 251, 165, 62, { bold: true })); line(o[1], 200, () => g.text(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), 251, 216, 41, { c: 'ash' }))
      line(o[2], 300, () => { g.text('Shenzhen', 79, 310, 38, { align: 'left', bold: true }); g.text(z.toTimeString().slice(0, 5), 425, 310, 38, { align: 'right', c: 'ash' }) })
      const at = i => W.smooth(0, .35, k * 1.35 - Math.abs(W.wrap((i + .5) / 24 - u)) * 1.9)
      g.ring(24, i => { const q = at(i); return q < .01 ? null : { c: i < h ? 'bone' : 'dim', push: (1 - q) * -22, a: q, e: (1 - q) * .5 * k } }, { gap: 5 }); if (at(h) > .5) g.ring(24, i => i === h ? { rows: Math.max(.3, m * 5), e: .3 } : null, { gap: 5 })
    },
  })
})()
