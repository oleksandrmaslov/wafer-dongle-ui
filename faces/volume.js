// Volume. Two digits as large as the glass, half full of light. The wheel pulls the orange line, the liquid comes after it and sloshes.
// It arrives with the first detent and is gone again soon after the last one (dongle.js looks after both).
(() => {
  const W = window.WAFER, GW = W.W, GH = W.H, { clamp, mix, smooth } = W, glass = W.bend(0), MODES = 6, HALF = 6
  // a digit that runs: the saw only goes back half way, so that it can be read while the wheel turns
  class Run extends W.Numeral { set(ch) { ch = String(ch); if (ch === this.want) return this; this.want = this.ch = ch; this.fast = true; this.state = 'saw'; this.cut.x = Math.max(.34, Math.min(this.cut.x, 1) - .4); this.cut.go(1, .15); this.sx.kick(1.1); this.sy.kick(-1.3); return this } }
  const place = (a, b, q) => [mix(a[0], b[0], q), 0, mix(a[2], b[2], q), GH, mix(a[4], b[4], q), 30, 'glass'], TWO = W.set.Full, ONE = [-18, 0, 150, GH, 36, 30, 'glass'], THREE = [[110, 0, 191, GH, 38, 30, 'glass'], [311, 0, 191, GH, 38, 30, 'glass']]
  const yOf = v => GH * (1 - v / 100), yLine = v => clamp(yOf(v), HALF + 1, GH - HALF - 1)

  W.face({
    id: 'volume', name: 'Volume', film: { cols: 0 },
    init(f) {
      f.num = [f.add(new Run('4')), f.add(new Run('8'))]; f.one = f.add(new Run('1')); f.three = f.spring(0, { k: 330, z: .62 }) // 100 needs a third digit: it pushes the other two aside
      f.R = f.spring(0, { k: 1500, z: .62 }); f.L = f.spring(0, { k: 620, z: .5 }); f.bow = f.spring(0, { k: 900, z: .2 }); f.thick = f.spring(1, 'die') // the line is pulled at its right end, the left end comes after
      f.level = f.spring(0, { k: 150, z: .52 }); f.a = Array.from({ length: MODES }, (_, n) => f.spring(0, { k: 105 * (n + 1), z: .12 + .035 * n })) // the liquid, and the six ways it can slosh
      f.hollow = f.spring(0, 'die'); f.fun = f.spring(0, { k: 300, z: .7 }); f.sq = f.spring(0, { k: 520, z: .3 }); f.lit = f.add(new W.Glow(.03, .35)); f.hot = f.add(new W.Glow(.02, .3)); f.fine = 48; f.v = -1
    },
    // the surface of the liquid, and of the line that swims on it
    surface(f) { const a = f.a.map(s => s.x), y = f.level.x, u = f.fun.x; return x => { let s = y; const c = clamp(x / GW) * Math.PI; for (let n = 0; n < MODES; n++) s += a[n] * Math.cos((n + 1) * c); if (Math.abs(u) > .3) s += u * Math.exp(-(((x - 251) / 46) ** 2)); return s } },
    line(f) { const a = f.a.map(s => s.x), l = f.L.x, r = f.R.x, b = f.bow.x; return x => { const q = clamp(x / GW), c = q * Math.PI; return mix(l, r, q * q * (3 - 2 * q)) + b * Math.sin(c) + .3 * (a[0] * Math.cos(c) + a[1] * Math.cos(2 * c) + a[2] * Math.cos(3 * c)) } },
    splash(f, x, v) { if (W.reduced()) v *= .2; for (let n = 0; n < MODES; n++) f.a[n].kick(v * Math.cos((n + 1) * Math.PI * clamp(x / GW)) / (1 + n * .35)) },
    // ---------- coming in, in under 150 ms: 1 the digits are there at once, 2 light runs along the line from the mouse, 3 the liquid rises to it and sloshes
    enter(f) {
      f.dragging = false; const v = f.fine = f.v = f.dev.volume, y = yLine(v), s = String(Math.min(99, v)).padStart(2, '0'); if (f.dongle.tr) f.dongle.tr.p.tune({ k: 640, z: .86 }); f.light.fade?.(.6) // whatever still shines from the face before must not cover the number
      const d = v >= 100 ? '00' : s; f.num.forEach((n, i) => { n.jump(d[i]); n.sx.jump(1); n.sy.jump(1) }); f.three.jump(v >= 100 ? 1 : 0); f.hollow.jump(v ? 0 : 1); f.fun.jump(0); f.sq.jump(0); f.bow.jump(0); f.thick.jump(1); f.a.forEach(a => a.jump(0))
      f.R.jump(y); f.L.jump(y); f.level.jump(v ? Math.min(GH, y + 54) : GH + 30); f.level.to = v ? yOf(v) : GH + 30; f.def.splash(f, 470, -120); f.lit.hit(.5); f.stop('drain'); f.stop('full')
      f.run(function* () { for (let i = 0; i <= 6; i++) { const x = mix(500, 20, i / 6); f.light.pour(x, f.def.line(f)(x), .26, { r: 34, vx: -1100 }); yield 1 / 60 } }, 'enter')
    },
    leave(f) { const y = f.R.x; f.light.pour(300, y, .2, { r: 50, vx: 900 }); f.light.pour(440, y, .3, { r: 40, vx: 900 }) },
    // ---------- a new level. x = where the pull comes from
    to(f, v, x = 470) {
      const d = f.dev, old = f.v; f.fine = clamp(v, 0, 100); const n = Math.round(f.fine), up = f.fine > old ? 1 : -1, y = yLine(f.fine); d.volume = n; W.sound.music?.volume?.(n / 100); if (f.dongle.back) f.dongle.back.t = 0
      f.R.to = f.L.to = y; if (n === old) return 0; f.v = n; const step = Math.min(3.5, Math.abs(n - old) / 2); f.def.splash(f, x, -up * 95 * step); f.bow.kick(-up * 130 * step * (x > 160 && x < 340 ? 1.6 : .6)); f.lit.hit(.55); f.hot.hit(.6); f.light.push(x - 40, clamp(y, 30, 380), -260, -up * 520, { r: 60, amount: .14 })
      const s = n >= 100 ? '00' : String(n).padStart(2, '0'); f.num.forEach((k, i) => k.set(s[i])); f.three.to = n >= 100 ? 1 : 0
      if (n > 0) { f.level.to = yOf(n); f.fun.to = 0; f.hollow.to = 0; f.stop('drain'); if (old === 0) { f.level.jump(GH + 6); f.level.to = yOf(n); f.hollow.kick(-3); W.sound.play('drop', { gain: .6 }) } }
      if (n < 100) f.stop('full'); if (n === 0) f.def.drain(f); if (n === 100) f.def.full(f); return n - old
    },
    // ---------- nothing left. 1 the line lands on the bottom, 2 the liquid turns into the drain, 3 light runs down both sides to the cable, 4 the digits are hollow, 5 the shells ring
    drain(f) {
      f.run(function* () {
        f.level.to = GH - 4; f.fun.to = 74; W.sound.play('drop'); f.light.run(.27, .5, .34, { amount: .55, r: 34, tail: 1.2 }); f.light.run(.73, .5, .34, { amount: .55, r: 34, tail: 1.2 }); yield W.beat * 1.5; f.thick.kick(-9); f.bow.kick(220)
        f.light.push(251, 330, 0, 900, { r: 60, amount: .1 }); f.level.to = GH + 46; yield W.beat * 2; f.hollow.to = 1; f.hollow.kick(3); f.num.forEach((n, i) => { n.sx.kick(i ? 1.5 : 1.8); n.sy.kick(-1.8) }); yield W.beat; f.light.ripple(251, 396, 2, { r: 30, amount: .22 }); f.fun.to = 0; f.bow.kick(-140)
      }, 'drain')
    },
    // ---------- no room left. 1 the third digit comes in over the edge, 2 the liquid hits the top, 3 everything is squashed, 4 light runs round, 5 it settles
    full(f) {
      f.run(function* () { f.level.kick(-700); f.three.kick(2); yield W.beat * 1.5; W.sound.play('full', { gain: .7 }); f.sq.kick(2.1); f.thick.kick(-10); f.bow.kick(-260); f.lit.hit(.8); f.light.ripple(251, 14, 2.2, { r: 36, amount: .5 }); if (!W.reduced()) f.light.flood(.32, { u: 0 }); yield W.beat * 2; f.num.forEach((n, i) => n.sx.kick(i ? -1 : 1)) }, 'full')
    },
    // ---------- every frame
    tick(f, dt) {
      if (f.v !== f.dev.volume && !f.dragging) { const v = f.dev.volume; f.def.to(f, v) } // someone else turned it
      const up = -f.level.v, s = f.def.surface(f), k = Math.min(1, Math.abs(up) / 700); f.lit.to = k * .4
      if (k > .06 && f.v > 0) for (const x of [90, 251, 412]) f.light.push(x, clamp(s(x) + 14, 10, 400), 0, -up * 1.1, { r: 66, amount: .05 * k }) // the liquid takes the light along
      if (f.level.x < 0 && f.level.v < 0) { f.sq.kick(-f.level.v / 1900); f.level.v *= -.35 } // against the top
      f.sq.x = Math.min(f.sq.x, .11); if (f.thick.x < .5) { f.thick.x = .5; f.thick.v = Math.abs(f.thick.v) * .4 }
    },
    // ---------- input
    wheel(f, steps) { const m = f.def.to(f, Math.round(f.fine) + steps * 2); f.R.kick(-steps * 420); if (!m) { f.sq.kick(steps > 0 ? .8 : 0); f.thick.kick(-6); f.bow.kick(-steps * 160); const y = f.R.to; f.light.ripple(470, y, .9, { amount: .3 }) } },
    grab(f) { f.dragging = true; f.fine = f.dev.volume; f.lastTick = f.v; return true },
    drag(f, x, y, dx, dy) { f.def.to(f, f.fine - dy / GH * 100, x); f.def.splash(f, x, dy * 5); if (Math.abs(f.v - f.lastTick) >= 2) { f.lastTick = f.v; W.sound.play('detent', { gain: .5, pitch: .8 + f.v / 160 }) } },
    dragEnd(f, vx, vy) { f.dragging = false; f.fine = f.v; f.def.splash(f, 251, clamp(vy * .3, -260, 260)); f.R.to = f.L.to = yLine(f.v); if (f.dongle.back) f.dongle.back.t = 0 },
    tap(f, x, y) { f.def.splash(f, x, 150); f.bow.kick(120); if (f.dongle.back) f.dongle.back.t = 0 },
    // ---------- drawing
    draw(f, g) {
      const q = f.three.x, h = clamp(f.hollow.x, 0, 1.08), s = f.def.surface(f), l = f.def.line(f), sq = f.sq.x, at = [0, 1].map(i => place(TWO[i], THREE[i], q))
      const digits = (c, e) => { f.num.forEach((n, i) => { if (h > .01 && n.ch === '0') f.def.shell(g, at[i], n, h, c, e); else n.draw(g, at[i], { c, e }) }); if (q > .02) f.one.draw(g, [ONE[0] - (1 - q) * 176, ...ONE.slice(1)], { c, e }) }
      g.put({ sx: 1 + sq * .35, sy: 1 - sq, y: GH }, () => {
        digits('dim', h > .3 ? .1 * f.lit.x : 0); if (f.level.x < GH + 20) g.pour(s, () => digits('bone', .1 * f.lit.x)) // the unlit number, and the same number full of light
        if (f.lit.x > .03 && f.level.x < GH + 10) { const p = new Path2D(); for (let x = -8; x <= GW + 8; x += 10) p.lineTo(x, s(x)); for (let x = GW + 8; x >= -8; x -= 10) p.lineTo(x, s(x) + 26); g.clip(p, () => digits('bone', f.lit.x)) } // the light lies near the surface
        const p = new Path2D(), t = HALF * f.thick.x, side = (x, k) => { const a = glass(x, clamp(l(x), t, GH - t) + t * k); p.lineTo(a[0], a[1]) }
        for (let i = 0; i < 6; i++) side(t - t * Math.cos(i * .3), -Math.sin(i * .3)); for (let i = 1; i < 40; i++) side(mix(t, GW - t, i / 40), -1); for (let i = 0; i <= 10; i++) side(GW - t + t * Math.sin(i * Math.PI / 10), -Math.cos(i * Math.PI / 10)); for (let i = 39; i > 0; i--) side(mix(t, GW - t, i / 40), 1); for (let i = 5; i > 0; i--) side(t - t * Math.cos(i * .3), Math.sin(i * .3)); p.closePath(); g.paint(p, { c: 'melt', e: f.hot.x * .7 })
      })
    },
    // a nought that has been hollowed out: only its wall is left
    shell(g, [x, y, w, H, s, r], n, h, c, e) {
      const cx = x + w / 2, a = mix(s / 2, w / 2 - 20, h), b = mix(H * .23, H / 2 - 20, h), q = mix(s / 2, 24, h), box = (X, Y, A, B, R) => [[X - A, Y - B, R], [X + A, Y - B, R], [X + A, Y + B, R], [X - A, Y + B, R]]
      const sharp = L => L.map(p => glass.corner(p[0], p[1]) ? [p[0], p[1], 0] : p); g.poly([sharp(box(cx, H / 2, w / 2, H / 2, r)), box(cx, H / 2, a, b, q)], { c: h > .5 && c === 'dim' ? 'rim' : c, e, bend: 'glass' })
    },
  })
})()
