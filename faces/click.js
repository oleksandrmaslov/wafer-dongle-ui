// Click point. Both buttons as two stacks of springs. The travel of the button lights the stack from the top, the orange line is where the click fires.
// Sources: the button presses from above, the wheel moves the line (the right side, next to the mouse, goes first), a finger can take the line.
(() => {
  const W = window.WAFER, { clamp, mix, smooth } = W, B = W.beat, H = W.H, SIDES = [0, 1], N = 12, S = 13, DET = 24, LO = 3, HI = 21, TOTAL = .6, WAY = .07
  const X = c => c * 256, WX = 246, names = ['Left', 'Right'], next = f => { const t = f.t; return () => f.t > t }, one = x => Math.abs(x - 1) < 8e-4 ? 1 : x
  const quiet = W.reduced(), less = quiet ? .33 : 1, flood = (f, a, o) => { if (!quiet) f.light.flood(a, o) } // reduced motion: no floods, and every shock only a third as strong
  const deep = v => v <= 0 ? 0 : v <= 1 ? H * (v - WAY * v ** 4) : H * (1 - WAY + .22 * (v - 1)) // how far down a travel is on the glass. At the end the springs lie on each other
  const travelAt = y => { let v = y / H; for (let i = 0; i < 5; i++) v = y / H + WAY * v ** 4; return v }
  const lineY = (f, c) => deep(f.line[c].x) - 2
  const pct = f => Math.round(f.dev.clickPoint * 100), mm = f => (f.dev.clickPoint * TOTAL).toFixed(2)
  // the borders of the 12 dies: above the travel they open up, below it they are squeezed together. st = the shock that runs through
  const borders = (f, c, out) => {
    const v = f.dev.travel[c].x, y = deep(v), L = clamp(9 * v, 0, 10), o = f.open[c].x, st = f.st[c].x
    for (let j = 0; j <= N; j++) { let b = v <= 0 ? j * H / N + v * H * .55 * Math.sin(Math.PI * j / N) : j <= L ? j * y / L : y + (j - L) * (H - y) / (N - L); b += st[j]; if (o !== 1) b = H - (H - b) * o; out[j] = b } out[0] = o < 1 ? out[0] : 0; out[N] = H; for (let j = 1; j <= N; j++) if (out[j] < out[j - 1] + 3) out[j] = out[j - 1] + 3; return out
  }
  const index = (f, c, y) => { const b = borders(f, c, f.tmp); let j = 0; while (j < N - 1 && b[j + 1] < y) j++; return j }
  const shock = (f, c, y, v, wide = 1) => { const i = index(f, c, y), s = f.st[c].v; for (let j = 1; j < N; j++) { const d = (j - i - .5) / wide; s[j] += v * less * Math.exp(-d * d / 2) } }
  const pluck = (f, c, v, mode = 1) => { const s = f.str[c].v; for (let i = 1; i < S - 1; i++) s[i] += v * less * Math.sin(Math.PI * mode * i / (S - 1)) } // the string, hit in the middle
  // a row of springs between two fixed ends (a ds field has free ends): the string of the line, and the stack
  class Chord {
    constructor(n, k, c, link, soft) { this.n = n; this.k = k; this.c = c; this.link = link; this.soft = soft; this.x = new Float32Array(n); this.v = new Float32Array(n) }
    step(dt) { const { n, k, c, link, soft, x, v } = this, m = Math.ceil(dt * 480), h = dt / m; for (let q = 0; q < m; q++) { for (let i = 1; i < n - 1; i++) v[i] += (link * (x[i - 1] + x[i + 1] - 2 * x[i]) + soft * (v[i - 1] + v[i + 1] - 2 * v[i]) - k * x[i] - c * v[i]) * h; for (let i = 1; i < n - 1; i++) x[i] += v[i] * h } }
  }
  const value = f => { f.told = f.t }

  W.face({
    id: 'click', name: 'Click', film: { cols: 0 },
    init(f) {
      f.st = SIDES.map(() => f.add(new Chord(N + 1, 90, 5.5, 900, 3))); f.str = SIDES.map(() => f.add(new Chord(S, 800, 4.2, 70000, 26))); f.line = SIDES.map(() => f.spring(f.dev.clickPoint, 'wheel')); f.open = SIDES.map(() => f.spring(1, { k: 190, z: .52 })); f.e = SIDES.map(() => new Float32Array(N)); f.hot = SIDES.map(() => f.add(new W.Glow(.02, .4))); f.stop1 = f.add(new W.Glow(.03, .35)); f.stopAt = -1
      f.fired = [false, false]; f.front = [9, 9]; f.fireY = [0, 0]; f.deepest = [0, 0]; f.shoot = SIDES.map(() => f.spring(1, { k: 210, z: .62 })); f.lab = SIDES.map(() => ({ y: f.spring(0, { k: 360, z: .3 }), r: f.spring(0, { k: 300, z: .28 }), s: f.spring(1, 'die'), in: f.spring(1, { k: 380, z: .5 }), t: f.spring(0, 'die'), word: '' })); f.told = -9; f.tmp = new Float32Array(N + 1); f.b = SIDES.map(() => new Float32Array(N + 1)); f.pull = null; f.seen = -9; f.wasV = [0, 0]
      SIDES.forEach(c => f.lab[c].word = names[c])
    },
    // 1 the stacks lie pressed together at the bottom and spring open, the one next to the mouse first. 2 the orange line shoots in from the side of the mouse. 3 it rings, and light runs along it
    enter(f, via, dir = 1) {
      const soft = f.dev.t - f.seen < .12; f.stop('in'); f.pull = null; f.told = -9; SIDES.forEach(c => { f.fired[c] = f.dev.travel[c].x > f.dev.clickPoint; f.front[c] = 9; f.line[c].jump(f.dev.clickPoint); f.lab[c].word = names[c]; f.lab[c].t.jump(0) }); if (soft) { SIDES.forEach(c => { shock(f, c, 205, 160 * dir, 4); pluck(f, c, 420) }); flood(f, .35, { u: .25 }); return }
      SIDES.forEach(c => { f.open[c].jump(.42); f.shoot[c].jump(0); f.lab[c].in.jump(0) })
      f.run(function* () {
        flood(f, .45, { u: .25 }); f.open[1].to = 1; f.open[1].kick(2); yield B; f.open[0].to = 1; f.open[0].kick(2); yield B * 1.5; const y = lineY(f, 1); f.light.pour(480, y, .6, { r: 34, vx: -500 }); f.shoot[1].to = 1; yield B * 1.4; f.light.pour(236, y, .5, { r: 30, vx: -500 }); f.shoot[0].to = 1; f.lab[1].in.to = 1; yield B; f.lab[0].in.to = 1; pluck(f, 1, 520); yield B; pluck(f, 0, 520); f.light.ripple(20, y, .8, { r: 28, amount: .25 })
      }, 'in')
    },
    leave(f) { f.stop('in'); SIDES.forEach(c => { f.open[c].to = 1; f.shoot[c].to = 1; f.lab[c].in.to = 1 }); f.pull = null },

    tick(f, dt) {
      const d = f.dev, L = f.light, here = f.dongle.cur === f; if (!here && !f.dongle.tr) { if (d.t - f.seen > .12) SIDES.forEach(c => { f.line[c].jump(d.clickPoint); f.lab[c].word = names[c]; f.lab[c].t.jump(0); f.lab[c].in.jump(1); f.open[c].jump(1); f.shoot[c].jump(1) }); f.seen = d.t }
      for (const c of SIDES) {
        const v = d.travel[c].x, e = f.e[c], s = f.str[c], sp = d.travel[c].v
        for (let j = 0; j < N; j++) e[j] *= Math.exp(-dt / .24)
        if (v > .06 && f.wasV[c] <= .06) L.pour(X(c) + 123, 6, .2, { r: 60, vy: 220 }) // the button touches the stack
        if (sp > 2 && here) L.push(X(c) + 123, deep(v), 0, 220, { r: 80, amount: .01 })
        if (!f.fired[c] && v >= d.clickPoint) f.def.fire(f, c); else if (f.fired[c] && v < d.clickPoint - .03) f.def.free(f, c)
        if (v >= .985 && f.wasV[c] < .985) { shock(f, c, 392, -330, 1.8); L.ripple(X(c) + 123, 398, 1.1, { r: 50, amount: .2 }) } // the springs lie on each other: a thud comes back up
        f.wasV[c] = v
        // the flash runs from the line outwards, die by die
        const a = f.front[c]; if (a < .7) { const n = a + dt, b = borders(f, c, f.tmp); for (let j = 0; j < N; j++) { const m = Math.abs((b[j] + b[j + 1]) / 2 - f.fireY[c]) / W.speed; if (m >= a - .001 && m < n + .001) e[j] = Math.max(e[j], 1 - m * 1.1) } f.front[c] = n }
        // the line follows the wheel, the string between its ends is dragged behind it
        const l = f.line[c]; if (Math.abs(l.v) > .02) for (let i = 1; i < S - 1; i++) s.v[i] -= l.v * H * dt * 26 * Math.sin(Math.PI * i / (S - 1))
        if (f.pull && f.pull.c === c) { const p = f.pull, w = (p.x - X(c)) / WX * (S - 1), y0 = lineY(f, c); for (let i = 1; i < S - 1; i++) { const g = Math.max(0, 1 - Math.abs(i - w) / 5); s.v[i] += (clamp(p.y - y0, -26, 26) * g - s.x[i]) * dt * 1500 } }
        const lab = f.lab[c], want = f.t - f.told < 1.1 || f.pull ? c ? mm(f) + ' mm' : pct(f) + ' %' : names[c], num = /\d/; if (lab.word !== want && !f.playing('word' + c)) { if (num.test(lab.word) && num.test(want)) lab.word = want; else f.run(function* () { const up = f.way || 1; yield c ? 0 : B; lab.t.to = -30 * up; yield B * 1.5; lab.word = f.t - f.told < 1.1 || f.pull ? c ? mm(f) + ' mm' : pct(f) + ' %' : names[c]; lab.t.jump(30 * up); lab.t.to = 0 }, 'word' + c) }
      }
    },
    // the travel crosses the line: 1 the line is struck and rings, 2 the flash runs from the line outwards and the grey becomes white, 3 a shock goes down through the springs, 4 it reaches the label and knocks it
    fire(f, c) {
      const y = lineY(f, c), L = f.light, x = X(c) + 123; f.fired[c] = true; f.front[c] = 0; f.fireY[c] = y; f.hot[c].hit(1); pluck(f, c, 1750); pluck(f, c, 700, 3)
      L.pour(x, y, .3, { r: 40 }); L.pour(x - 70, y, .16, { r: 34, vx: -260 }); L.pour(x + 70, y, .16, { r: 34, vx: 260 }); L.ripple(x, y, 2, { r: 34, amount: .1 }); shock(f, c, y + 14, 620, 1.3)
      f.run(function* () { yield Math.max(0, 300 - y) / W.speed * .6; const l = f.lab[c]; l.y.kick(y > 330 ? -430 : 430); l.r.kick(c ? -1.5 : 1.5); l.s.kick(-1.6); L.ripple(x, 327, .8, { r: 40, amount: .15 }) })
    },
    // let go: 1 the line rings softly the other way, 2 the springs push up and shoot past, 3 light goes up and out, 4 the label hops
    free(f, c) {
      const y = lineY(f, c), L = f.light, x = X(c) + 123, s = f.st[c].v; f.fired[c] = false; f.front[c] = 9; pluck(f, c, -900); for (let j = 1; j < N; j++) s[j] -= 560 * less * Math.sin(Math.PI * (j / N) ** .7)
      L.pour(x, y, .22, { r: 60, vy: -500 }); f.run(function* () { yield B; const l = f.lab[c]; l.y.kick(-260); l.r.kick(c ? .7 : -.7); yield B; L.ripple(x, 14, 1, { r: 40, amount: .2 }) })
    },
    // one detent: 1 the line next to the mouse snaps on, the other follows, 2 its middle hangs behind and rings, 3 the springs it passes are pushed, the film is dragged along, 4 the labels say the value for a moment
    move(f, k, dir) {
      const old = Math.round(f.dev.clickPoint * DET), to = clamp(k, LO, HI); value(f); f.way = dir
      if (to === old && Math.abs(f.dev.clickPoint * DET - old) < .01) { SIDES.forEach(c => { f.line[c].kick(dir * 1.6); pluck(f, c, dir * 300) }); f.stopAt = lineY(f, 1) + dir * 24; f.stop1.hit(1); return }
      f.dev.clickPoint = to / DET; const y = deep(to / DET) - 2; for (const c of [1, 0]) f.run(function* () { yield c ? 0 : B * .7; f.line[c].to = to / DET; f.hot[c].hit(.45); shock(f, c, y, dir * 130, 1.4); f.light.push(X(c) + 123, y - dir * 14, 0, dir * 420, { r: 70, amount: .16 }); f.light.pour(c ? 490 : 12, y, .18, { r: 26 }) }, 'line' + c)
    },
    wheel(f, steps) { const now = f.dev.clickPoint * DET, dir = -Math.sign(steps), base = dir > 0 ? Math.floor(now + .01) : Math.ceil(now - .01); f.def.move(f, base - steps, dir) },
    look(f, x, y, vx, vy) { if (f.dongle.cur === f) f.light.push(251 + x * 200, 205 + y * 160, vx * .12, vy * .12, { r: 60 }) },
    tap(f, x, y) { const c = x > 251 ? 1 : 0; shock(f, c, y, 240, 1.2); pluck(f, c, 380 * (y > lineY(f, c) ? -1 : 1)); if (y > 280) { f.lab[c].y.kick(260); f.lab[c].s.kick(-1.4) } },
    // a finger takes the line. It sticks to the detents, and the string hangs on the finger
    grab(f, x, y, dx, dy) { const c = x > 251 ? 1 : 0; if (Math.abs(dy) <= Math.abs(dx) || Math.abs(y - lineY(f, c)) > 40) return false; f.pull = { c, x, y, off: 0 }; f.hot[c].hit(.8); return true },
    drag(f, x, y, dx, dy) { const p = f.pull; if (!p) return; p.x = clamp(x, X(p.c) + 20, X(p.c) + WX - 20); p.y = y; const v = travelAt(y + 2) * DET, k = clamp(Math.round(v), LO, HI), old = Math.round(f.dev.clickPoint * DET); if (k !== old) { W.sound.play('detent'); f.def.move(f, k, Math.sign(k - old)) } const s = f.dev.clickPoint * DET + clamp(v - k, -.5, .5) * .5; SIDES.forEach(c => { if (!f.playing('line' + c)) f.line[c].to = s / DET }) },
    dragEnd(f) { const p = f.pull; if (!p) return; f.pull = null; value(f); SIDES.forEach(c => { f.line[c].to = f.dev.clickPoint; pluck(f, c, c === p.c ? 300 : 160) }); f.light.ripple(p.x, lineY(f, p.c), 1.2, { r: 30, amount: .3 }) },

    draw(f, g) {
      for (const c of SIDES) {
        const v = f.dev.travel[c].x, y = deep(v), b = borders(f, c, f.b[c]), dim = new Path2D(), x = X(c), a = f.front[c], fy = f.fireY[c], reach = a * W.speed * 1.25
        const cell = (p, y0, y1) => { const h = y1 - y0; if (h < .8) return; g.trace(p, [[[x, y0, Math.min(5, h / 2.2)], [x + WX, y0, Math.min(5, h / 2.2)], [x + WX, y1, Math.min(5, h / 2.2)], [x, y1, Math.min(5, h / 2.2)]]], x + WX / 2, (y0 + y1) / 2, { bend: 'glass', step: 34 }) }
        const lit = []; for (let j = 0; j < N; j++) { const h = b[j + 1] - b[j], gap = Math.min(2, h * .16), y0 = b[j] + gap, y1 = b[j + 1] - gap; if (y0 > H + 2 || y1 < -2) continue; if (v > .004 && y > y0 + 1) { lit.push(j); if (y < y1) cell(dim, y0, y1) } else cell(dim, y0, y1) }
        g.paint(dim, { c: 'dim', e: 0 })
        for (const j of lit) { const h = b[j + 1] - b[j], gap = Math.min(2, h * .16), p = new Path2D(), m = (b[j] + b[j + 1]) / 2; cell(p, b[j] + gap, Math.min(b[j + 1] - gap, y)); g.paint(p, { c: f.fired[c] && (a > .6 || Math.abs(m - fy) < reach + 12) ? 'bone' : 'ash', e: f.e[c][j] }) }
        for (let j = 0; j < N; j++) if (!lit.includes(j) && f.e[c][j] > .05) { const h = b[j + 1] - b[j], gap = Math.min(2, h * .16), p = new Path2D(); cell(p, b[j] + gap, b[j + 1] - gap); g.paint(p, { c: 'dim', e: f.e[c][j] * .35 }) }
        if (f.stop1.x > .03) g.die(x, clamp(f.stopAt - 7, 4, H - 18), WX, 14, { c: 'limit', bend: 'glass', r: 7, a: Math.min(1, f.stop1.x * 1.6), e: f.stop1.x * .7 })
        // the line: a string between two ends
        const ly = lineY(f, c), k = f.shoot[c].x, sv = f.line[c].v * H, [sa] = W.stretch(sv, 1.2), th = 7 * sa, in_ = (1 - 1 / sa) * 26, q = clamp(k, 0, 1.06), x0 = c ? mix(x + WX, x, q) + in_ : mix(x + WX, x, q) + in_, x1 = x + WX - in_, s = f.str[c].x, top = [], bot = []
        if (k > .02) { for (let i = 0; i < S; i++) { const px = mix(x0, x1, i / (S - 1)), edge = i === 0 || i === S - 1, dy = s[i]; top.push([px, ly - th + dy, edge ? 7 : 16]); bot.unshift([px, ly + th + dy, edge ? 7 : 16]) } g.poly([[...top, ...bot]], { c: 'melt', bend: 'glass', step: 40, e: f.hot[c].x }) }
        const l = f.lab[c], cx = c ? 348 : 154, sc = one(l.s.x), ty = l.t.x, inn = Math.max(0, one(l.in.x))
        if (inn > .02)         g.put({ x: cx, y: 327, dy: l.y.x, sx: (2 - sc) * inn, sy: sc * inn, rot: Math.abs(l.r.x) < 1e-3 ? 0 : l.r.x * .8 }, () => { g.die(cx - 82, 296, 164, 62, { c: 'black', r: 16, keep: true }); if (l.word) g.text(l.word, cx, 340.5 + ty, 38, { bold: true, a: clamp(1 - Math.abs(ty) / 26) }) })
      }
    },
    // one layer below: the value itself. The rim has one die for each detent of the wheel, the orange one is where you are
    below(f, g) {
      const k = f.depth, at = (a, b) => smooth(a, b, k), rise = q => (1 - q) * 26, a = at(.2, .6), b = at(.3, .75), c = at(.5, 1), s = String(pct(f)).padStart(2, '0'), l = 251 - (2 * 106 + 76) / 2, i0 = Math.round(f.dev.clickPoint * DET) - 1
      g.text('Click at', 251, 104 + rise(a), 38, { a, c: 'ash' }); for (let i = 0; i < 2; i++) g.digit(s[i], [l + i * 106, 126 + rise(b), 98, 124, 9, 16, null], { cut: smooth(.4 + i * .1, .94 + i * .04, k), a: b }); g.text('%', l + 2 * 106 + 76, 250 + rise(b), 72, { align: 'right', bold: true, a: b })
      g.text(mm(f) + ' mm of 0.60', 251, 318 + rise(c), 38, { bold: true, a: c })
      g.ring(DET, i => { const on = smooth(0, .35, k * 1.6 - i / DET); return { c: i === i0 ? 'melt' : i < i0 ? 'bone' : 'dim', rows: i === i0 ? 5 : 4, push: (1 - on) * -26, a: on, e: i === i0 ? .3 : 0 } }, { gap: 5 })
    },
  })
})()
