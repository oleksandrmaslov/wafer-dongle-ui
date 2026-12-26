// Game. Frames per second, really measured. The digits are a stack of 14 slices, lit up to where the rate stands against the best this screen can do.
// The rim is a ring of the last 120 frames, a new one replaces the oldest, clockwise. A late frame is yellow, and because a late frame is what tears a picture, it tears the digits.
// Steps of a spike: 1 its bar shoots out, 2 it shakes its neighbours, 3 the shock runs to the digits, 4 the slices tear apart one after the other, 5 they snap back.
// Steps of the bench (tap): 1 the digits heal to solid dies, 2 they grow over the whole glass, 3 the saw cuts them finer, three times, 4 all 384 dies run on five tracks round a calm eye, 5 they fall back to the block, 6 the result is cut.
// Below 100 frames the first die has no width: the other two take its room.
(() => {
  const W = WAFER, { clamp, smooth, mix } = W, N = 120, S = 14, TOP = 54, HIGH = 238, Y = Array.from({ length: S + 1 }, (_, k) => TOP + 2 * Math.round(k * HIGH / S / 2)), core = W.bend(W.C0), cloth = W.drape()
  const WORDS = { 60: 'Sixty hertz', 75: 'Seventy-five hertz', 90: 'Ninety hertz', 100: 'One hundred hertz', 120: 'One twenty hertz', 144: 'One forty-four hertz', 165: 'One sixty-five hertz', 240: 'Two forty hertz', 360: 'Three sixty hertz' }
  // the outline of a digit without painting it, so that it can be cut into slices
  const outline = (g, n, place, dots) => { let p = null; n.draw({ digit(ch, pl, o) { W.Pen.prototype.digit.call({ trace: g.trace, paint(q) { p = q }, dot(...a) { dots.push(a) } }, ch, pl, o) } }, place); return p }
  const blank = (g, place) => { let p = null; W.Pen.prototype.digit.call({ trace: g.trace, paint(q) { p = q }, dot() { } }, '', place, { cut: 0 }); return p }
  // dies that may overlap: painted as one shape. The pen itself would punch holes where two of them meet
  const union = g => ({ paint(p, o) { for (const c of g.both) { c.globalAlpha = g.alpha * (o.a ?? 1); c.fillStyle = c === g.c ? W.color[o.c] : `rgb(${clamp(o.e || 0) * 255 | 0} 0 0)`; c.fill(p) } } })
  const place = (f, d) => { const z = f.three.x, A = d ? W.set.Pair[d - 1] : [W.C0, W.C0, 0, HIGH, 11, 2], B = W.set.Triple[d]; return [0, 1, 2, 3, 4, 5].map(k => mix(A[k], B[k], k === 2 ? Math.max(0, z) : z)).concat('core') }
  const GRID = [[6, 1], [6, 4], [12, 8], [24, 16]]

  // five tracks round the calm eye, 384 dies on them. Each die goes to the track that is nearest to where it was cut
  const TRACK = (() => { const [c, r] = GRID[3], all = []; for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) { const px = (x + .5) / c * W.W, py = (y + .5) / r * W.H, b = cloth(px, py); all.push({ x: px, y: py, b, e: W.edge(...b), u: W.rimOf(...b) }) } all.sort((a, b) => a.e - b.e); const out = []; for (let k = 0; k < 5; k++) { const ring = all.slice(k * 77, k * 77 + 77).sort((a, b) => a.u - b.u); ring.forEach((d, i) => { d.k = k; d.v = [12, 32, 53, 75, 97][k]; d.u = (i + .5 * (k % 2)) / ring.length; out.push(d) }) } return out })()

  const flood = (f, a, o) => { if (!W.reduced()) f.light.flood(a, o) } // no floods for people who asked for less motion
  W.face({
    id: 'game', name: 'Game', film: { cols: 0 },
    init(f) {
      f.show = false; f.num = [0, 1, 2].map(() => f.add(new W.Numeral('0'))); f.val = -1; f.wait = 0; f.odd = 0; f.three = f.spring(0, { k: 200, z: .66 }); f.level = f.spring(1, 'float'); f.tear = f.field(S, 0, { k: 620, z: .34 }, { link: 260 }); f.rowglow = new Float32Array(S); f.was = S
      f.len = f.field(N, 9, { k: 340, z: .4 }, { link: 700, ring: true }); f.kind = new Uint8Array(N); f.age = new Uint8Array(N); f.glow = new Float32Array(N); f.i = f.dev.fps.i; f.med = 16.7; f.sorted = new Float32Array(N).fill(16.7); f.calm = 0; f.word = f.spring(1, 'sheet'); f.left = 'fps'; f.right = ''; f.dark = 0
      f.bench = f.spring(0, { k: 150, z: .7 }); f.gap = f.spring(3, 'die'); f.eye = f.spring(0, 'sheet'); f.spin = f.spring(0, { k: 9, z: 1 }); f.grid = 0; f.turned = 0; f.busy = false; f.pulse = 0; f.rim = f.spring(1, 'sheet'); f.sum = [0, 0, 999]; f.hold = 0; f.def.measure(f, true); f.def.read(f, true)
    },
    measure(f, all) { f.sorted.set(f.dev.fps.times); f.sorted.sort(); f.med = f.sorted[N / 2] || 16.7; if (all) for (let i = 0; i < N; i++) f.def.bar(f, i) },
    bar(f, i) { const q = f.dev.fps.times[i] / f.med; f.kind[i] = q > 1.6 ? 1 : 0; f.len.to[i] = q > 1.6 ? Math.min(46, 30 + (q - 1.6) * 10) : clamp(10 + (q - 1) * 30, 5, 22) },
    write(f, v, jump) { // only the digits that changed are cut
      v = clamp(Math.round(v), 0, 999); f.val = v; const s3 = v >= 100 || f.three.to === 1 && v >= 96; f.three.to = s3 ? 1 : 0; const s = String(v).padStart(3, '0'); f.num.forEach((n, i) => { if (!i && !s3) return; jump ? n.jump(s[i]) : n.set(s[i], { delay: (2 - i) * W.beat * 1.2 }) }); if (jump) f.three.jump(f.three.to)
    },
    read(f, jump) { const F = f.dev.fps, v = F.now; f.level.to = clamp(v / Math.max(1, F.max), .04, 1); f.right = Math.round(F.low) + ' low'; const d = Math.abs(v - f.val); if (jump || d > Math.max(1.4, f.val * .02) || d >= .6 && ++f.odd > 4) { f.odd = 0; f.def.write(f, v, jump) } if (jump) f.level.jump(f.level.to) },
    rest(f) { for (const n of ['bench', 'settle', 'cut', 'rim', 'tear']) f.stop(n); f.busy = f.show = false; f.bench.tune({ k: 150, z: .7 }); f.spin.tune({ k: 9, z: 1 }); f.bench.jump(0); f.eye.jump(0); f.spin.jump(0); f.rim.jump(1); f.hold = f.dark = 0; f.left = 'fps'; f.word.jump(1); f.i = f.dev.fps.i; f.def.measure(f, true); f.def.read(f, true) },
    enter(f, via) {
      const seen = via === 'roll' && Math.abs(f.dongle.x.x) > 12 || via === 'rise'; f.away = false; f.def.rest(f)
      if (seen) { for (let k = 0; k < S; k++) f.tear.kick(k, (k % 2 ? -1 : 1) * 120); return }
      // 1 light comes up from the cable, 2 the bars stand up behind it, 3 the slices light up one after the other from below, each slides in, 4 the digits are cut
      const s = String(f.val).padStart(3, '0'); f.len.x.fill(1); f.dark = 1; f.level.jump(0); f.was = 0; f.num.forEach(n => { n.jump(''); n.cut.jump(0) }); flood(f, .55, { u: W.source.cable.u })
      f.run(function* () { for (let k = 0; k <= 60; k++) { for (const i of [60 + k, 59 - k]) if (i >= 0 && i < N) { f.len.v[i] += 420; f.glow[i] = .6 } if (k % 4 === 3) yield .02 } f.dark = 0 }, 'rim')
      f.run(function* () { yield W.beat * 2; const to = clamp(f.dev.fps.now / Math.max(1, f.dev.fps.max), .04, 1); f.light.pour(251, 330, .5, { r: 70, vy: -700 }); for (let k = 1; k <= S; k++) { f.level.jump(Math.min(to, to * k / S)); if (k > 8) yield .014; else yield .024 } f.level.jump(to); for (let i = 0; i < 3; i++) { f.num[i].set(s[i]); f.num[i].sx.kick(1); f.num[i].sy.kick(1); yield W.beat * 1.2 } }, 'cut')
    },
    leave(f) { f.stop('bench'); f.light.calm = 1; f.away = true },
    spike(f, i, q) {
      const u = (i + .5) / N, p = W.rim(u, 20), hit = clamp((q - 1.2) / 2.4, .3, 1); f.len.v[i] += 760; f.glow[i] = .8; if (f.calm > 0 || f.busy) return; f.calm = .42
      f.light.pour(p[0], p[1], .55, { r: 26, vx: (251 - p[0]) * 3, vy: (205 - p[1]) * 3, bump: .7 }); for (let d = 1; d < 7; d++) { const v = 520 * hit * (d % 2 ? -1 : 1) / d; f.len.kick(i + d, v); f.len.kick(i - d, v) } if (W.reduced()) return
      const side = p[0] < 251 ? 1 : -1; f.run(function* () { const order = Array.from({ length: S }, (_, k) => k).sort((a, b) => Math.abs(Y[a] + 8 - p[1]) - Math.abs(Y[b] + 8 - p[1])); yield Math.abs(p[0] - 251) > 150 ? W.beat : W.beat * .5; let n = 0; for (const k of order) { const v = side * (n % 3 === 1 ? -.7 : 1) * (560 - n * 26) * hit; f.tear.kick(k, v); f.rowglow[k] = Math.max(f.rowglow[k], .45 * hit); if (++n % 2) yield .014 } f.num.forEach(d => { d.sx.kick(.7 * hit); d.sy.kick(-.7 * hit) }) }, 'tear')
    },
    tap(f, x, y) {
      if (f.busy) return false; f.busy = true; f.sum = [0, 0, 999]; f.stop('cut'); f.stop('settle'); f.hold = 0; W.sound.play('open'); f.grid = 0; f.turned = 0; f.gap.jump(9); f.eye.jump(0); f.spin.jump(0); f.num.forEach(n => { n.set(''); n.sx.kick(2); n.sy.kick(-3) }); f.word.to = 0; flood(f, .4, { u: W.rimOf(x, y) })
      if (W.reduced()) { f.run(function* () { yield 1.4; f.left = 'bench'; f.busy = false; f.hold = 3.4; f.word.to = 1; f.val = -1; f.def.write(f, f.sum[1] ? f.sum[0] / f.sum[1] : f.dev.fps.now) }, 'bench'); return }
      const blade = function* (k) { // a cut: blades of light cross the glass, then all dies jump apart
        const flip = k % 2; for (let t = 0; t <= 1; t += .2) { for (let n = 0; n < 3; n++) f.light.pour(flip ? 90 + n * 160 : mix(-10, 512, t), flip ? mix(-10, 420, t) : 70 + n * 135, .24, { r: 26, vx: flip ? 0 : 1300, vy: flip ? 1300 : 0 }); yield .02 } f.grid = k; f.gap.jump(1); f.gap.kick(130); f.pulse = 1; f.light.ripple(251, 205, 2, { r: 60, amount: .15 }); W.sound.play('cut')
      }
      f.run(function* () {
        yield W.beat * 2.4; f.show = true; f.rim.to = 0; f.bench.jump(0); f.bench.to = 1; f.gap.to = 4; yield W.beat * 3.4; for (const k of [1, 2, 3]) { yield* blade(k); f.gap.to = 3; yield W.beat * 1.6 } f.eye.to = 1
        f.spin.to = 9; f.light.calm = 3; for (let t = 0; t < .74; t += .032) { const a = t * 7; for (let n = 0; n < 2; n++) { const b = a + n * Math.PI; f.light.pour(251 + Math.cos(b) * 150, 205 + Math.sin(b) * 118, .09, { r: 40, vx: -Math.sin(b) * 900, vy: Math.cos(b) * 900 }) } yield .032 }
        f.light.calm = 1; f.eye.to = 0; f.spin.tune({ k: 60, z: 1 }); f.spin.to = 0; yield W.beat * 2; f.bench.tune({ k: 210, z: .78 }); f.bench.to = 0; f.gap.to = 0; f.pulse = .6; f.rim.to = 1; for (let i = 0; i < N; i++) f.len.v[i] += 260 * Math.sin(i * .5); yield W.beat * 4.2
        const v = f.sum[1] ? f.sum[0] / f.sum[1] : f.dev.fps.now; f.show = false; f.left = 'bench'; f.right = Math.round(Math.min(f.sum[2], f.dev.fps.low)) + ' low'; f.num.forEach(n => { n.jump(''); n.cut.jump(0); n.sx.kick(2.6); n.sy.kick(-2.2) }); f.light.ripple(251, 175, 2.4, { r: 70, amount: .5 }); flood(f, .4, { u: 0 }); W.sound.play('land'); f.def.write(f, v); for (let k = 0; k < S; k++) f.tear.kick(k, (k % 2 ? -1 : 1) * 260); f.word.to = 1; f.spin.tune({ k: 9, z: 1 }); f.bench.tune({ k: 150, z: .7 }); f.busy = false; f.hold = 3.4
      }, 'bench')
    },
    tick(f, dt) {
      if (f.away && f.dongle.cur !== f && !f.dongle.tr) { f.away = false; f.def.rest(f) } // pulled in by a finger: it has to look calm before it is entered
      const F = f.dev.fps, a = Math.exp(-dt / .3); f.calm -= dt; f.pulse *= Math.exp(-dt / .22); for (let i = 0; i < N; i++) f.glow[i] *= a; for (let k = 0; k < S; k++) f.rowglow[k] *= a
      for (let n = 0; f.i !== F.i && n < N; n++) { const i = f.i, q = F.times[i] / f.med; f.def.bar(f, i); if (q > 1.6) f.def.spike(f, i, q); else { f.len.v[i] += 90; f.glow[i] = Math.max(f.glow[i], .22) } f.i = (f.i + 1) % N } for (let i = 0; i < N; i++) f.age[i] = (F.i - 1 - i + 2 * N) % N
      if (f.busy) { f.turned += f.spin.x * dt * .11; f.sum[0] += F.now; f.sum[1]++; f.sum[2] = Math.min(f.sum[2], F.low); return }
      if (f.hold > 0) { f.hold -= dt; if (f.hold <= 0) f.run(function* () { f.word.to = 0; yield W.beat * 3; f.left = 'fps'; f.word.to = 1; f.def.read(f) }, 'settle') }
      f.wait += dt; if (f.wait > .5) { f.wait = 0; f.def.measure(f); if (f.hold <= 0 && !f.playing('cut') && !f.playing('settle')) f.def.read(f) }
      const n = Math.round(f.level.x * S); while (f.was !== n) { const up = n > f.was, k = S - (up ? f.was + 1 : f.was); f.was += up ? 1 : -1; if (k >= 0 && k < S) { f.tear.kick(k, (k % 2 ? 1 : -1) * 230); f.rowglow[k] = up ? .7 : .3 } } // a slice gets lit: it slides in
    },
    draw(f, g) {
      const R = f.rim.x; if (R > .02) g.bars(N, i => { const a = f.age[i], s = f.kind[i]; return { len: Math.max(0, f.len.x[i]) * R, c: s ? 'limit' : a < 12 && !f.dark ? 'bone' : 'ash', e: f.glow[i], a: s ? 1 : a > 104 ? mix(1, .3, (a - 104) / 15) : 1 } }, { gap: 3.4 })
      if (f.show) return f.def.heavy(f, g)
      const all = new Path2D(), dots = [], P = [0, 1, 2].map(d => place(f, d)); f.num.forEach((n, d) => { if (P[d][2] < 14) return; const p = n.ch === '' && n.cut.x < .03 && n.state === 'rest' ? blank(g, P[d]) : outline(g, n, P[d], dots); if (p) all.addPath(p) })
      const ly = Math.round((TOP + HIGH * (1 - f.level.x)) / 2) * 2, e0 = Math.max(...f.num.map(n => n.glow.x)) * .7; let k = 0
      while (k < S) { // neighbours that sit at the same place are drawn as one slice, so at rest there is no seam
        const dx = f.tear.x[k], e = f.rowglow[k]; let m = k + 1; while (m < S && Math.abs(f.tear.x[m] - dx) < .25 && Math.abs(f.rowglow[m] - e) < .03) m++; const y0 = k ? Y[k] : 0, y1 = m < S ? Y[m] : 420, near = Math.abs(dx) < .25 ? 0 : dx, r = new Path2D(), l = new Path2D(); r.rect(-80, y0, 662, y1 - y0); const from = Math.max(y0, ly); if (from < y1) l.rect(-80, from, 662, y1 - from)
        const st = W.stretch(f.tear.v[k], .5); g.clip(r, () => g.put({ dx: near, sx: near ? st[0] : 1, sy: 1 }, () => g.paint(all, { c: 'dim', e: e * .4 }))); if (from < y1) g.clip(l, () => g.put({ dx: near, sx: near ? st[0] : 1, sy: 1 }, () => g.paint(all, { c: 'bone', e: Math.max(e, e0) }))); k = m
      }
      for (const [x, y, r, o] of dots) g.dot(x, y, r, o)
      const w = f.word.x, a = clamp(w * 1.4 - .3), dy = (1 - w) * 26; if (a > .02) { g.text(f.left, 78, 346 + dy, 38, { align: 'left', bold: true, a, sy: mix(.5, 1, w) }); g.text(f.right, 424, 346 + dy * 1.6, 38, { align: 'right', c: 'ash', a, sy: mix(.5, 1, w) }) }
    },
    // the bench picture: one block that grows over the glass and is cut finer and finer. q = how far it has grown
    heavy(f, g) {
      const q = f.bench.x, eye = f.eye.x, spin = f.spin.x, t = f.t, [cols, rows] = GRID[f.grid], C = f.grid ? cols : f.three.to ? 3 : 2, gap = Math.max(.6, f.gap.x), B = (x, y) => { const a = core(W.C0 + x / W.W * 394, W.C0 + y / W.H * HIGH); if (q < .001) return a; const b = cloth(x, y); return [mix(a[0], b[0], q), mix(a[1], b[1], q)] }; B.corner = (x, y) => Math.abs(x - 251) > 243 && Math.abs(y - 205) > 197
      const cell = (x, y) => { // where a die is: pushed out of the eye, turned round it, lifted by the shock of a cut
        const r = Math.hypot(x, y) + 1e-3, d = clamp(1 - r / 1.25), out = r + eye * .5 * Math.exp(-r * 1.5) * (1 - r / 1.6), th = eye * .12 * Math.sin(t * 5 - r * 5) * d, c = Math.cos(th), s = Math.sin(th), k = out / r, X = (x * c - y * s) * k, Y = (x * s + y * c) * k, ring = Math.max(0, Math.sin(r * 5.5 - t * 9)) ** 3
        return { c: 'bone', dx: (X - x) * 251, dy: (Y - y) * 205, s: 1 - eye * (.2 + .34 * d) * (1 + .25 * Math.sin(t * 8 + r * 9)) + f.pulse * .12 * Math.sin(r * 9), e: clamp(f.pulse * .55 * (1 - r * .5) + eye * ring * .55) }
      }
      if (f.grid < 2) { const w = W.W / C, h = W.H / rows, n = f.grid ? rows : 1, H = W.H / n; for (let y = 0; y < n; y++) for (let x = 0; x < C; x++) { const v = cell((x + .5) / C * 2 - 1, (y + .5) / n * 2 - 1); g.die(x * w + gap / 2, y * H + gap / 2, w - gap, H - gap, { r: mix(20, 9, clamp(q)), bend: B, e: v.e, sx: v.s, sy: v.s }) } } else if (f.grid === 2 || eye < .02) W.Pen.prototype.wafer.call(union(g), cols, rows, (i, x, y) => cell(x, y), { gap, bend: B, r: 4 })
      else { // the finest cut: dies leave the grid for their track, the inner ones first, and run. The inner tracks are faster
        const by = new Map(), U = union(g), hw = (W.W / cols - gap) / 2 * mix(394 / W.W, 1, clamp(q)), hh = (W.H / rows - gap) / 2 * mix(HIGH / W.H, 1, clamp(q)); for (const d of TRACK) {
          const m = clamp(eye * 1.5 - (4 - d.k) * .12), z = m * m * (3 - 2 * m), u = d.u + f.turned * (.5 + .24 * d.k), a = B(d.x, d.y), p = W.rim(u, d.v), n = W.rim(u + .002, d.v), rot = (Math.atan2(n[1] - p[1], n[0] - p[0]) + 7 * Math.PI / 4) % (Math.PI / 2) - Math.PI / 4, x = mix(a[0], p[0], z), y = mix(a[1], p[1], z), run = Math.min(1.5, 1 + Math.abs(spin) * .035 * (1 + d.k * .3)), wave = Math.max(0, Math.sin((d.u - t * .55) * Math.PI * 4 + d.k * .7)) ** 4
          const e = Math.round(clamp(f.pulse * .4 * (1 - z) + z * (.06 + wave * .6)) * 16) / 16; let b = by.get(e); if (!b) by.set(e, b = new Path2D()); const long = Math.abs(rot) < Math.PI / 4 && Math.abs(Math.cos(Math.atan2(n[1] - p[1], n[0] - p[0]))) > .7071, sx = mix(hw, 6.6 * (long ? run : 1 / run), z), sy = mix(hh, 6.6 * (long ? 1 / run : run), z), cs = Math.cos(rot * z), sn = Math.sin(rot * z), V = (i, j) => [x + i * cs - j * sn, y + i * sn + j * cs], r = Math.min(3.5, sx, sy)
          const o = [V(-sx, -sy), V(sx, -sy), V(sx, sy), V(-sx, sy)], h = [V(-sx + r, -sy), V(sx - r, -sy), V(sx, -sy + r), V(sx, sy - r), V(sx - r, sy), V(-sx + r, sy), V(-sx, sy - r), V(-sx, -sy + r)]; b.moveTo(...h[0]); for (let i = 0; i < 4; i++) { b.lineTo(...h[i * 2 + 1]); b.quadraticCurveTo(...o[(i + 1) % 4], ...h[(i * 2 + 2) % 8]) }
        } for (const [e, b] of by) U.paint(b, { c: 'bone', e }) }
      const a = smooth(.55, 1, eye); if (a > .02) g.put({ y: 200, sx: mix(.7, 1, eye) }, () => g.text('bench', 251, 218, 46, { bold: true, a }))
    },
    // one layer down: all 120 frames in order, the fast ones first, and what the screen could do, in words
    below(f, g) {
      const k = f.depth, F = f.dev.fps, hz = [60, 75, 90, 100, 120, 144, 165, 240, 360].reduce((a, b) => Math.abs(b - F.max) < Math.abs(a - F.max) ? b : a), med = Math.round(1000 / f.med); g.bars(N, i => { const q = f.sorted[i] / f.med, on = smooth(0, .3, k * 1.5 - i / N * 1.1); return { len: (q > 1.6 ? 40 : clamp(16 + (q - 1) * 46, 6, 34)) * on, c: q > 1.6 ? 'limit' : i < 60 ? 'bone' : 'ash', e: i === 60 ? .6 : 0 } }, { gap: 3.4 })
      g.text(WORDS[hz], 251, 138, 48, { bold: true, w: 350 }); g.text('is what this screen can do', 251, 180, 30, { c: 'ash', w: 350 }); for (const [x, v, s] of [[158, med, 'median'], [344, Math.round(F.low), 'low']]) { g.text(String(v), x, 272, 72, { bold: true }); g.text(s, x, 312, 34, { c: 'ash' }) }
    },
  })
})()
