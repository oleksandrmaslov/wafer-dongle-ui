// Timer. The rim is a fuse: sixty columns are the time that is left, the head column is orange because the wheel moves it.
// Sources: the wheel and its light come from the right, the fuse burns back to the top, the end falls into the middle and bursts out from there.
// Resting it is a dial (full rim = the longest time it was set to, over that it folds up to an hour), running the full rim is the time that was set.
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


  const C = [251, 205], DIST = Array.from({ length: 60 }, (_, i) => { const p = W.rim((i + .5) / 60, 24); return Math.hypot(p[0] - C[0], p[1] - C[1]) })
  const mid = i => [SET[i][0] + SET[i][2] / 2, SET[i][1] + SET[i][3] / 2], mmss = t => { t = Math.max(0, Math.ceil(t - 1e-6)); return String(Math.floor(t / 60)).padStart(2, '0') + String(t % 60).padStart(2, '0') }

  W.face({
    id: 'timer', name: 'Timer', film: { cols: 60 },
    init(f) {
      const T = f.dev.timer; if (!T.running && T.len === T.left && T.left % 60) T.len = Math.max(1500, Math.ceil(T.left / 60) * 60) // 18:24 can only be what is left of a longer time: 25 minutes
      f.num = [0, 1, 2, 3].map(() => f.add(new W.Numeral('0'))); f.sparks = f.add(new W.Sparks())
      f.ring = f.field(60, 0, 'bead', { link: 1500, ring: true }); f.pop = f.field(60, 0, 'key'); f.lit = f.field(60, 0, 'key'); f.alive = f.field(60, 1, 'die'); f.glow = new Float32Array(60)
      f.slide = f.field(4, 0, 'wheel'); f.lean = f.field(8, 0, 'die'); f.sink = f.field(4, 0, 'key'); f.pace = f.spring(0, 'key')
      f.head = f.spring(0, { k: 700, z: .42 }) // the head column: a place on the rim, in columns
      f.pull = f.spring(0, 'sheet') // gather: 1 = the whole glass has drawn in
      f.point = f.spring(0, 'die') // 1 = everything has fallen into one point
      f.burn = f.add(new W.Glow(.08, .7)); f.full = T.len; f.on = false; f.done = T.done; f.over = false; f.wave = -1; f.fly = { on: false }; f.turned = 0; f.air = 0; f.at = C; f.text = '0000'
    },
    // ---------- helpers
    col(f) { return Math.max(0, Math.ceil(60 * f.dev.timer.left / f.full - 1e-3) - 1) }, // the column where the head belongs
    spot(f, v = 24) { return W.rim((f.head.x + .5) / 60, v) },
    settle(f) { for (const n of ['wind', 'go', 'end', 'cut0', 'cut1', 'cut2', 'cut3']) f.stop(n); f.ring.aim(0); f.pull.to = 0; f.point.to = 0; f.wave = -1; f.fly.on = false; f.head.tune({ k: 700, z: .42 }); f.light.calm = 1; for (const n of f.num) { n.glow.to = 0; if (n.state === 'held') { n.ch = n.want; n.state = 'saw'; n.cut.go(1, .2) } } },
    flick(f, text, dir = 1) { // running digits: each new one comes in from the side it is turned from, already half cut, so it can be read
      f.text = text; f.num.forEach((n, i) => { if (n.want === text[i] && n.state !== 'held') return; f.stop('cut' + i); n.glow.to = 0; n.ch = n.want = text[i]; n.state = 'saw'; n.fast = true; n.cut.jump(.62); n.cut.go(1, .12); f.slide.x[i] = W.clamp(f.slide.x[i] + dir * 16, -16, 16) })
    },
    recut(f, text, order, step, o) { f.text = text; order.forEach((i, k) => f.run(function* () { yield k * step; yield* W.recut(f, f.num[i], SET[i], text[i], o) }, 'cut' + i)) },

    // 1 light comes from the mouse and runs to the top, 2 the head winds the rim up like a spring, digits run with it, 3 it overshoots, 4 the time is cut
    enter(f, via) {
      const seen = via === 'roll' && Math.abs(f.dongle.x.x) > 12, T = f.dev.timer; f.def.settle(f); f.sink.jump(0); f.slide.jump(0); f.lean.jump(0); f.pop.jump(0); f.ring.jump(0); f.glow.fill(0); f.alive.jump(1); f.pull.jump(0); f.point.jump(0); f.on = T.running; f.burn.x = 0; f.burn.to = 0; f.full = Math.max(f.full, T.left, 60); f.over = !T.running && T.left <= 0; f.num.forEach(n => n.jump('0')); f.text = '0000'
      if (f.over) { f.lit.jump(0); f.head.jump(0); if (f.done !== T.done) { f.done = T.done; return f.def.finale(f) } f.lit.aim(1); f.head.jump(0); f.light.flood(.5, { u: W.source.mouse.u }); f.air = 0; f.def.recut(f, '0000', [3, 1, 2, 0], B * .8, { hold: 0, saw: .3, heat: .3 }); return }
      f.done = T.done; const to = f.def.col(f), now = mmss(T.left); if (seen || W.reduced()) { f.head.jump(to); f.lit.jump(i => i < to ? 1 : 0); f.num.forEach((n, i) => { n.jump(now[i]); if (seen) { n.sx.kick(1.4); n.sy.kick(-1.4) } }); f.text = now; f.burn.to = f.on ? 1 : 0; return }
      f.lit.jump(0); f.head.jump(0); f.light.run(.25, 0, .16, { amount: .7, r: 32, hue: 2 }); f.light.pour(...W.rim(.25, 30), .6, { r: 50, vy: -500, hue: .6 }); f.pop.poke(.2, 420, .06)
      f.run(function* () {
        yield B * 2; f.head.tune({ k: 120, z: .64 }); f.head.to = to; f.head.kick(60); f.light.run(0, (to + 3) / 60, .4, { amount: .7, r: 34, hue: 2 }); yield () => f.head.x > to * .97 || f.head.v < 0
        f.def.recut(f, mmss(T.left), [1, 3, 0, 2], B * .7, { hold: .4, saw: .28, heat: .4 }); const p = f.def.spot(f); f.light.ripple(p[0], p[1], 1.6, { amount: .5 }); yield B * 5; f.head.tune({ k: 700, z: .42 }); if (f.on) f.def.ignite(f)
      }, 'wind')
    },
    leave(f) { f.light.calm = 1; f.light.run((f.head.x + .5) / 60, .25, .35, { amount: .3 }) },

    tick(f, dt) {
      const T = f.dev.timer, k = Math.exp(-dt / .42), winding = f.playing('wind'); for (let i = 0; i < 60; i++) f.glow[i] *= k
      if (!f.dongle.g) f.sink.aim(0); f.turned = Math.max(0, f.turned - dt); f.pace.to = f.turned > 0 || winding && !f.playing('cut1') ? 1 : 0; f.num.forEach((n, i) => f.sparks.saw(n, SET[i], dt)); f.def.fuse(f, dt); f.def.burst(f, dt)
      if (T.done !== f.done) { f.done = T.done; return f.def.finale(f) }
      if (f.over && T.left > 0 && !f.playing('end')) { const r = T.running; f.def.reset(f); T.running = f.on = r } // somebody else gave it new time
      if (T.running !== f.on && !f.playing('go') && !f.over) T.running ? f.def.start(f) : f.def.pause(f) // somebody else started or stopped it
      const last = T.running && T.left <= 10 && !f.over, tense = last ? 1 - T.left / 10 : 0
      if (f.over) f.def.breathe(f, dt); else {
        if (T.left > f.full) f.full = T.left; if (!winding) f.head.to = f.def.col(f)
        for (let i = 0; i < 60; i++) { const on = i < f.head.x - .25 ? 1 : 0; if (on !== f.lit.to[i]) { f.lit.to[i] = on; f.pop.kick(i, on ? 360 : -200); f.glow[i] = on ? .55 : .3 } }
        // the last ten seconds eat the rim from the far side: what is left closes in on the head
        const keep = last ? Math.ceil(T.left - 1e-6) * 3 : 31; for (let i = 0; i < 60; i++) { const far = Math.min(i, 59 - i), on = far < keep ? 1 : 0; if (on < f.alive.to[i]) { f.glow[i] = .7; f.pop.kick(i, 500) } f.alive.to[i] = on }
        f.light.calm = 1 + 2 * tense
        if (winding && !f.playing('cut1')) { const t = mmss(T.left * W.clamp(f.head.x / Math.max(1, f.def.col(f)), 0, 1)); if (t !== f.text) f.def.flick(f, t, 1) } else if (!winding) { const t = mmss(T.left); if (t !== f.text) f.def.second(f, t, last, tense) }
      }
    },
    // one second is gone. Calm for most of the time, in the last ten each one hits harder than the one before
    second(f, t, last, tense) {
      const old = f.text; f.text = t
      if (!last) { for (let i = 0; i < 4; i++) if (t[i] !== old[i]) { f.num[i].set(t[i], { fast: i === 3, delay: (3 - i) * B * 1.5 }); if (i === 3) { f.num[3].sy.kick(-1.4); f.num[3].sx.kick(.8) } } if (f.on) f.ring.kick(Math.round(f.head.x), -160); return }
      const h = .35 + .65 * tense, u = (f.head.x + .5) / 60, n = +t.slice(2) * 3 / 60; W.sound.play('tick'); for (let i = 0; i < 60; i++) f.ring.kick(i, 150 * h); f.light.run(n, u, .3, { amount: .5 * h, r: 30, hue: 1 }); f.light.run(-n, u, .3, { amount: .5 * h, r: 30, hue: 1 }); f.light.ripple(...f.def.spot(f), 1 + 1.6 * tense, { amount: .4 * h })
      f.num.forEach((q, i) => { const [x, y] = mid(i), d = Math.hypot(x - 258, y - 30); f.run(function* () { yield d / W.speed / 2; q.sx.kick(1.1 * h); q.sy.kick(-5.6 * h); f.lean.kick(i * 2 + 1, 240 * h); q.glow.hit(.25 * h); f.light.pour(x + (i % 2 ? -50 : 50) * (h - .3), y - 40, .5 * h, { r: 58, vy: 420 * h, vx: (i % 2 ? 160 : -160) * h, hue: .9 * h }); if (q.want !== t[i]) q.set(t[i]) }) })
    },
    // the head while it burns: a glow that lives in the film, and small sparks on the burnt side
    fuse(f, dt) {
      const b = f.burn.x; if (b < .03 || f.over) return; const T = f.dev.timer, hot = b * (T.left <= 10 ? 1.8 : 1), u = (f.head.x + .5) / 60, p = W.rim(u, 24), q = W.rim(u + .012, 30), a = Math.atan2(q[1] - p[1], q[0] - p[0]); f.light.pour(p[0], p[1], 2.5 * hot * dt, { r: 40, vx: (q[0] - p[0]) * 60 * dt, vy: (q[1] - p[1]) * 60 * dt, hue: 2.2 * hot * dt }); f.air -= dt * hot; if (f.air < 0) { f.air = .07 + Math.random() * .2; f.sparks.spit(q[0], q[1], 1 + (Math.random() * 2 | 0), { a, wide: .9, v: 250, size: 5.5, life: .5 }) }
    },

    // ---------- start and pause
    // 1 gather: the glass draws in and light comes together at the head, 2 release: it opens, light runs once round and pulls the set time over the whole rim, 3 it comes back to the head and lights the fuse
    start(f) {
      const T = f.dev.timer; f.on = true; f.def.wound(f); W.sound.play('charge')
      f.run(function* () {
        const u = (f.head.x + .5) / 60; if (!W.reduced()) { f.pull.to = 1; f.light.run(u + .4, u, .26, { amount: .5, r: 30, hue: 1 }); f.light.run(u - .4, u, .26, { amount: .5, r: 30, hue: 1 }); yield B * 4.5 }
        T.running = true; f.pull.to = 0; f.pull.kick(-10); f.full = Math.max(T.len, T.left); f.light.ripple(...C, 1.8, { r: 50, amount: .3 }); f.light.run(u, u + 1, .62, { amount: .8, r: 34, hue: 5 }); f.num.forEach((n, i) => { const [x, y] = mid(i); f.lean.kick(i * 2, (x - 251) * 2.4); f.lean.kick(i * 2 + 1, (y - 205) * 2.4) }); W.sound.play('open')
        for (let t = 0, k = 0; k < 60; t += .016) { const e = 60 * (1 - Math.max(0, 1 - t / .62) ** 2.2); for (; k < e; k++) { const i = (Math.round(f.head.x) + k) % 60; f.pop.kick(i, 440); f.glow[i] = Math.max(f.glow[i], .8); const p = W.rim((i + .5) / 60, 54); f.num.forEach((n, j) => { const [x, y] = mid(j), d = Math.hypot(p[0] - x, p[1] - y); if (d < 118) { f.lean.kick(j * 2, (x - p[0]) * .34); f.lean.kick(j * 2 + 1, (y - p[1]) * .34); n.glow.hit(.1) } }); if (k % 4 === 0) { const q = W.rim((i + .5) / 60, 78), z = W.rim((i + 1.5) / 60, 78); f.light.pour(q[0], q[1], .42, { r: 42, hue: .5, vx: (z[0] - q[0]) * 14, vy: (z[1] - q[1]) * 14 }) } } yield .016 }
        f.def.ignite(f)
      }, 'go')
    },
    ignite(f) { f.burn.to = 1; f.burn.hit(1); const p = f.def.spot(f), q = W.rim((f.head.x + 1.2) / 60, 32); f.light.ripple(p[0], p[1], 2, { r: 30, amount: .8 }); f.sparks.spit(p[0], p[1], 16, { a: Math.atan2(q[1] - p[1], q[0] - p[0]), wide: 1.5, v: 520 }); f.ring.poke((f.head.x + .5) / 60, 620, .05); f.head.kick(-26); W.sound.play('land') },
    // 1 the fuse goes out, 2 its light runs down to the lowest point, 3 dies drop, land heavily and stay
    pause(f) {
      const T = f.dev.timer; T.running = false; f.on = false; f.stop('go'); f.pull.to = 0; f.burn.to = 0; const u = (f.head.x + .5) / 60; f.light.run(u, .5, .7, { amount: .4, r: 34 }); f.sparks.spit(...f.def.spot(f), 6, { a: 1.57, wide: .5, v: 90, life: .7 }); W.sound.play('close')
      f.num.forEach((n, i) => f.run(function* () { yield (i < 2 ? 1.6 : .4) * B + (i % 2) * B * .5; f.lean.kick(i * 2 + 1, i < 2 ? 150 : 210); yield B * 1.2; n.sy.kick(-5); n.sx.kick(1.2) })); f.run(function* () { yield B * 2.6; f.ring.poke(.5, -1100, .12); f.light.ripple(251, 352, 1.6, { r: 60, amount: .12 }) })
    },
    wound(f) { f.stop('wind'); f.head.tune({ k: 700, z: .42 }); f.head.to = f.def.col(f); const t = mmss(f.dev.timer.left); if (t !== f.text) f.def.flick(f, t) }, // the entrance is cut short by a touch

    // ---------- the end. 1 the fuse is through: the head lets go of the rim, 2 it falls to the middle and everything falls in with it, 3 silence, one hot die is left,
    // 4 it bursts: a wave of dies and light, 5 the wave hits the rim and throws it out, 6 the four dies fly to their places and are cut to 00 00, which breathes
    finale(f) {
      f.def.settle(f); f.over = true; f.on = false; f.burn.to = 0; f.def.flick(f, '0000', 0); f.light.calm = 0; const p = f.def.spot(f); f.lit.aim(0); W.sound.play('charge')
      if (W.reduced()) { f.alive.aim(1); f.lit.aim(1); f.light.calm = 1; f.air = 0; return }
      f.run(function* () {
        f.sparks.spit(p[0], p[1], 14, { a: 1.57, wide: 1.5, v: 420 }); f.light.ripple(p[0], p[1], 1.6, { amount: .8 }); f.head.jump(0); f.pop.kick(0, 700); yield B * 1.5
        f.alive.aim(0); f.fly = { on: true, t: 0, d: .3, from: p, x: p[0], y: p[1], vx: 0, vy: 0 }; f.point.tune({ k: 60, z: 1 }); f.point.v = 0
        for (let t = 0; t < 1; t += .016 / .3) { f.point.jump(t ** 2.6); for (let j = 0; j < 4; j++) { const a = j * 1.571 + t * 2.4, r = 210 * (1 - t) + 20, x = C[0] + Math.cos(a) * r * 1.15, y = C[1] + Math.sin(a) * r * .9; f.light.pour(x, y, .2, { r: 40, vx: (C[0] - x) * 2.4, vy: (C[1] - y) * 2.4, hue: .12 }) } yield .016 }
        f.point.jump(1); f.fly.on = false; yield B * 2.5
        W.sound.play('done'); f.wave = 0; f.hitrim = new Uint8Array(60); f.light.ripple(...C, 3, { r: 60, amount: 1 }); f.light.pour(...C, .9, { r: 130, hue: 1.6, bump: 2 }); f.sparks.spit(...C, 34, { wide: 3.14, v: 900, size: 6, life: .5 }); f.num.forEach(n => { n.state = 'held'; n.cut.jump(0); n.want = n.ch = '0' })
        yield B; f.point.tune({ k: 230, z: .52 }); f.point.to = 0; yield B * 3.5; f.light.calm = 1; f.def.recut(f, '0000', [0, 1, 3, 2], B, { hold: 1.2, saw: .4, heat: .5, hue: 1.1 }); f.air = 0
      }, 'end')
    },
    burst(f, dt) { // the wave travels at the speed of the dies, a rim column answers when it gets there
      if (f.wave >= 0) { f.wave += dt * W.speed; for (let i = 0; i < 60; i++) if (!f.hitrim[i] && f.wave > DIST[i]) { f.hitrim[i] = 1; f.alive.to[i] = 1; f.alive.kick(i, 12); f.lit.to[i] = 1; f.pop.kick(i, -900); f.glow[i] = 1; if (i % 6 === 0) { const p = W.rim((i + .5) / 60, 26); f.light.pour(p[0], p[1], .6, { r: 44, hue: .3 }) } } if (f.wave > 460) f.wave = -1 }
      const h = f.fly; if (h.on) { h.t = Math.min(1, h.t + dt / h.d); const q = h.t ** 1.8, x = W.mix(h.from[0], C[0], q), y = W.mix(h.from[1], C[1], q); h.vx = (x - h.x) / dt; h.vy = (y - h.y) / dt; h.x = x; h.y = y; f.light.pour(x, y, .35, { r: 28, vx: h.vx * .3, vy: h.vy * .3, hue: .15 }) }
    },
    breathe(f, dt) { // 00 00 is awake and waits: one breath every 3 seconds, and light goes round with it
      if (f.playing('end') || W.reduced()) return; const was = f.air; f.air += dt / 3.2; const s = .5 - .5 * Math.cos(f.air * 6.283); f.ring.aim(-5 * s); f.num.forEach(n => { if (n.state === 'rest') { n.sx.to = n.sy.to = 1 - .045 * s; n.glow.to = .16 * s } }); const a = f.air * 3.9; f.light.pour(251 + 150 * Math.cos(a), 205 + 105 * Math.sin(a * 1.3), 1.5 * dt * (.4 + s), { r: 82, hue: 2.6 * dt, vx: -Math.sin(a) * 9, vy: Math.cos(a * 1.3) * 9 }); if (Math.floor(was) !== Math.floor(f.air)) { f.light.flood(.42, { u: 0 }); f.ring.poke(0, -500, .08) }
    },
    reset(f) { // the touch goes through the dies, then the rim is wound up again with the same time
      const T = f.dev.timer; f.def.settle(f); f.over = false; f.on = false; f.wave = -1; f.fly.on = false; T.left = T.len; T.running = false; f.full = T.len; f.alive.aim(1); f.head.jump(0); f.num.forEach(n => { n.sx.to = n.sy.to = 1 }); W.sound.play('open')
      f.run(function* () { const to = f.def.col(f); f.light.run(0, (to + 1) / 60, .5, { amount: .7, r: 34, hue: 2 }); f.head.tune({ k: 105, z: .7 }); f.head.to = to; yield () => f.head.x > to * .95 || f.head.v < 0; f.def.recut(f, mmss(T.left), [3, 2, 1, 0], B * .7, { hold: .4, saw: .3, heat: .4 }); yield B * 5 }, 'wind')
    },

    // ---------- input
    wheel(f, steps) { // one detent is one minute. When it runs it can be made longer or shorter, when it rests a new time is set
      const T = f.dev.timer; if (f.over) { f.def.reset(f); return true } const s = Math.sign(steps), was = T.left; f.turned = .22
      if (f.on) { const l = T.left + 60 * steps; if (l > 0 && l <= 3600) { T.left = l; T.len = Math.max(T.len, l) } } else { const m = W.clamp((steps > 0 ? Math.floor(T.left / 60 + 1e-6) : Math.ceil(T.left / 60 - 1e-6)) + steps, 1, 60); if (T.left >= 60 || steps > 0) T.left = T.len = m * 60 }
      if (T.left > f.full) f.full = f.on ? T.left : 3600 // at rest a full rim folds up to the scale of an hour, from here one column is one minute. While it burns the fuse is only made longer
      f.stop('wind'); f.head.tune({ k: 700, z: .42 }); f.head.kick(s * (was === T.left ? 40 : 18)); f.head.to = f.def.col(f); const u = (f.head.to + .5) / 60; f.light.run(.25, .25 + W.wrap(u - .25), .16, { amount: .35, r: 24, hue: 1 }); f.pop.kick(f.head.to, 380)
      f.def.flick(f, mmss(T.left), s); return true
    },
    press(f, x, y) { f.at = [x, y]; f.sink.to[(x > 251) + 2 * (y > 205)] = 1 },
    tap(f, x, y) {
      f.num.forEach((n, i) => { const [a, b] = mid(i), dx = a - x, dy = b - y, d = Math.hypot(dx, dy) || 1, k = Math.exp(-d / 260); f.run(function* () { yield d / W.speed; n.sx.kick(2.6 * k); n.sy.kick(-3.4 * k); f.lean.kick(i * 2, dx / d * 320 * k); f.lean.kick(i * 2 + 1, dy / d * 320 * k) }) })
      if (f.over) return f.playing('end') ? undefined : f.def.reset(f); f.on ? f.def.pause(f) : f.dev.timer.left > 0 ? f.def.start(f) : f.def.reset(f)
    },

    draw(f, g) {
      const a = f.pull.x, br = f.over ? 1 : 0, sc = 1 - f.point.x, big = sc > 1 ? 1 + (sc - 1) * .35 : sc
      g.ring(60, i => { const l = W.clamp(f.alive.x[i]); return l < .03 ? null : { c: W.shade(f.lit.x[i]), e: f.glow[i], push: W.soften(f.ring.x[i] + f.pop.x[i], 7) + a * 26, rows: l * 5, a: W.smooth(0, .5, l) } })
      if (!f.over) f.def.head(f, g, a)
      if (f.wave >= 0) { const r = f.wave; g.wafer(15, 12, (i, x, y) => { const X = x * 251, Y = y * 205, d = Math.hypot(X, Y), q = (r - d) / 130; if (q < 0 || q > 1) return null; const b = Math.sin(Math.PI * q ** .6); return { s: .25 + .75 * b, e: b, a: Math.min(1, b * 1.4), dx: X / (d + 1) * 16 * b, dy: Y / (d + 1) * 16 * b } }) }
      if (big > .035) g.put({ sx: big * (1 - .24 * a) }, () => f.num.forEach((n, i) => { const [s, t] = W.stretch(f.slide.v[i], .8), k = 1 - .06 * f.sink.x[i] - .1 * Math.max(f.pace.x, Math.abs(f.slide.x[i]) / 16); n.draw(g, SET[i], { dx: f.lean.x[i * 2], dy: f.lean.x[i * 2 + 1] + f.slide.x[i], sx: t * k * W.snug(n), sy: s * k }) }))
      if (f.fly.on) { const h = f.fly, [s, t] = W.stretch(Math.hypot(h.vx, h.vy), 1.4); g.die(h.x - 13, h.y - 13, 26, 26, { r: 6, c: 'melt', e: 1, sx: s, sy: t, rot: Math.atan2(h.vy, h.vx) }) } else if (f.point.x > .9) g.die(C[0] - 9, C[1] - 9, 18, 18, { r: 5, e: 1 })
      f.sparks.draw(g)
    },
    head(f, g, a) { // five orange dies in one column. It slides freely over the rim and stretches along it
      const u = (f.head.x + .5) / 60, [s, t] = W.stretch(f.head.v / 60 * W.LEN, 1.2), hw = (.5 / 60 - 1.5 / W.LEN) * s, i = ((Math.round(f.head.x) % 60) + 60) % 60, push = 1 + (W.soften(f.ring.x[i] + f.pop.x[i], 9) + a * 26) / 60, p = new Path2D(); W.ROWS.forEach(([v0, v1]) => W.cell(p, u - hw, u + hw, Math.max(.6, (23 + (v0 - 23) * t) * push), Math.max(1.2, (23 + (v1 - 23) * t) * push), Math.min(2.5, (v1 - v0) / 3)))
      const b = f.burn.x; g.paint(p, { c: 'melt', e: W.clamp(b * (.62 + .1 * Math.sin(f.t * 9) + .07 * Math.sin(f.t * 23)) + f.glow[i] * .4) })
    },

    // under it: when it will end, as four cut dies, the way there as an arc on the clock, and the time that was set
    below(f, g) {
      const T = f.dev.timer, k = f.depth, now = f.dev.now, end = new Date(now.getTime() + T.left * 1000), t = String(end.getHours()).padStart(2, '0') + String(end.getMinutes()).padStart(2, '0'), m0 = now.getMinutes() + now.getSeconds() / 60, len = Math.max(1, T.left / 60)
      for (let i = 0; i < 4; i++) { const p = W.set.Row[i], q = W.smooth(.3, .75, k - Math.abs(p[0] + 45 - f.at[0]) / 1500 + .05), s = 1 + (1 - q) * .3; if (q > .01) g.digit(t[i], p, { cut: W.smooth(.35, 1, q), a: Math.min(1, q * 2), sx: s, sy: s, dy: (1 - q) * 40 }) }
      const q = W.smooth(.55, .95, k); if (q > .01) g.put({ dy: (1 - q) * 30, a: q }, () => { g.text(f.over ? 'Ended' : 'Ends', 79, 316, 40, { align: 'left', bold: true }); g.text(Math.round(T.len / 60) + ' min set', 425, 316, 40, { align: 'right', c: 'ash' }) })
      const reach = W.smooth(.25, 1, k) * len; g.ring(60, i => { const d = ((i + .5 - m0) % 60 + 60) % 60, on = d < reach; return { c: on ? 'bone' : 'dim', e: on ? .7 * W.clamp(1 - (reach - d) / 5) * (1 - W.smooth(.9, 1, k)) : 0, rows: on ? 5 : 1 } })
    },
  })
})()
