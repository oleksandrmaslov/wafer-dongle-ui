// Music. The song stands round the glass as 132 bars. The wheel moves the orange one, the bass comes from the cable at the bottom and pushes the film.
// Below: the cover, a round wafer that turns like a record.
(() => {
  const W = window.WAFER, N = 132, R0 = 1.5, { clamp, mix, smooth, wrap, hash } = W, TAU = Math.PI * 2
  const KEY = [0, 1, 2].map(i => [86 + i * 113, 218, 104, 104]), fold = W.bend(66), BPM = [96, 124, 72]
  const noise = i => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s) }
  // the outline of a song, always the same for the same song: broken and dusty, stepped and exact, long swells
  const SHAPE = [
    i => Math.abs(Math.sin(i * .21) * .5 + Math.sin(i * .047 + 1) * .35 + (noise(i) - .5) * .7),
    i => { const b = Math.floor(i / 6), k = i % 6; return .22 + .62 * noise(b + 40) * (1 - k * .11) + (k === 0 ? .2 : 0) },
    i => .16 + .6 * Math.sin(i / N * TAU * 2 + .6) ** 2 * (.7 + .3 * Math.sin(i / N * TAU * 5)) + .06 * noise(i + 7),
  ]
  const OUT = SHAPE.map(f => Float32Array.from({ length: N }, (_, i) => clamp(f(i))))
  const outline = t => OUT[((t % OUT.length) + OUT.length) % OUT.length]
  const music = () => W.sound.music, now = m => Math.min(N - 1, Math.floor(m.pos * N))
  // the die in the play key. m = 0 pause (cut by one street), 1 play (cut to a triangle). On the way it heals: the street closes, then the corners go
  const playDie = m => {
    const heal = smooth(0, .42, m), cut = smooth(.4, 1, m), g = 5 * (1 - heal), x0 = mix(-18, -15, cut), x1 = mix(18, 23, cut), t = 23, b = mix(23, 1.5, cut), r = mix(3, 5, cut), mid = mix(23, 23 * .56, cut)
    if (g < .35) return [[[x0, -t - cut * 2, r], [0, -mix(23, 14.2, cut), 0], [x1, -b, r], [x1, b, r], [0, mix(23, 14.2, cut), 0], [x0, t + cut * 2, r]]]
    return [[[x0, -t, r], [-g, -mid, r], [-g, mid, r], [x0, t, r]], [[g, -mid, r], [x1, -b, r], [x1, b, r], [g, mid, r]]]
  }
  const SKIP = d => [[[16 * d, -23, 3], [24 * d, -23, 3], [24 * d, 23, 3], [16 * d, 23, 3]], [[-20 * d, -22, 5], [12 * d, 0, 5], [-20 * d, 22, 5]]]
  const shift = (loops, x, y, s) => loops.map(L => L.map(p => [x + p[0] * s, y + p[1] * s, p[2]]))
  // where every letter of a line starts, so that it can be laid round the drum
  const ruler = document.createElement('canvas').getContext('2d'), known = {}
  const letters = (s, size, bold) => known[s + size] ||= (() => { ruler.font = `${bold ? 600 : 500} ${size}px Geist, Inter, system-ui, sans-serif`; if ('letterSpacing' in ruler) ruler.letterSpacing = -.025 * size + 'px'; const w = ruler.measureText(s).width; return [...s].map((c, i) => [c, ruler.measureText(s.slice(0, i + 1)).width - ruler.measureText(c).width / 2 - w / 2]) })()

  W.face({
    id: 'music', name: 'Music', film: { cols: 0, ribbons: 1.6, reach: 66 },
    init(f) {
      W.sound.attach?.(f.dev)
      f.len = f.field(N, 0, 'die'); f.wave = f.field(N, 0, { k: 210, z: .2 }, { link: 5200, ring: true }) // the bars, and the wave that the orange bar sends through them
      f.goal = new Uint8Array(N); f.when = new Float32Array(N).fill(1e9); f.heat = new Float32Array(N); f.low = new Float32Array(N); f.sp = new Float32Array(N)
      f.o = f.spring(0, 'wheel'); f.oLen = f.spring(30, 'die'); f.oHeat = f.add(new W.Glow(.03, .4)); f.pull = f.spring(0, 'die'); f.pullT = 0 // the orange bar: place in bars, length
      f.off = f.spring(0, { k: 150, z: .78 }) // the drum, in bars
      f.keys = KEY.map(() => ({ s: f.spring(1, 'key'), x: f.spring(0, 'key'), glow: f.add(new W.Glow(.03, .5)) })); f.icon = f.add(new W.Ramp(0)); f.pop = f.spring(1, 'die')
      f.breath = f.add(new W.Glow(.02, .2)); f.beatUp = false; f.turn = 0; f.swap = 0; f.lastBeat = 0
      const m = f.dev.music; f.track = f.seen = m.track; f.out = outline(m.track); f.on = m.playing; f.names = [f.def.title(f, m.track, 0)]; f.o.jump(now(m)); f.icon.jump(m.playing ? 0 : 1); f.goal.fill(m.playing ? 2 : 1) // a finger can pull it into view before it was ever entered
    },
    // ---------- coming in: 1 the title is there, 2 light runs round from the orange bar, 3 the bars stand up behind it, 4 the keys give a little
    enter(f) {
      const m = f.dev.music; for (const n of ['play', 'change']) f.stop(n); f.scrub = false; f.def.let(f); f.track = f.seen = m.track; f.out = outline(m.track); f.on = m.playing; f.swap = 0; f.off.jump(0); f.icon.jump(m.playing ? 0 : 1); f.names = [f.def.title(f, m.track, 0)]; f.o.jump(now(m)); f.pull.jump(0)
      f.goal.fill(0); f.len.jump(3.5); f.wave.jump(0); f.oLen.jump(8); f.oLen.to = m.playing ? 60 : 34; f.when.fill(1e9); f.def.sweep(f, .03, .34)
      f.run(function* () { const u = f.o.x / N; f.light.run(u, u + .5, .5, { amount: .55, r: 34 }); f.light.run(u, u - .5, .5, { amount: .55, r: 34 }); yield W.beat; for (const k of [1, 0, 2]) { f.keys[k].s.kick(-2.4); yield W.beat } }, 'enter')
    },
    leave(f) { f.light.calm = 1; f.stop('enter') },
    title(f, t, q) { const [a, b] = f.dev.music.list[t] || ['', '']; const n = { a, b, q: new W.Spring(q, { k: 190, z: .74 }), dir: 1 }; return n },
    // every bar gets a new aim, one after the other, from the orange bar round both sides
    sweep(f, wait, dur) { const u = Math.round(f.o.x); for (let i = 0; i < N; i++) f.when[i] = f.t + wait + Math.abs(wrap(i - u, N)) / (N / 2) * dur },
    // light runs across the glass in a straight line, and arrives before the change
    *beam(f, x0, y0, x1, y1, n, amount = .24) { for (let i = 0; i <= n; i++) { const q = (i / n) ** 1.4, d = 1 / n * 60; f.light.pour(mix(x0, x1, q), mix(y0, y1, q), amount, { r: 24, vx: (x1 - x0) * d * .22, vy: (y1 - y0) * d * .22 }); yield 1 / 60 } },
    orange(f, len = 30) { return W.rim((f.o.x + f.off.x + .5) / N, len) },
    // ---------- play. 1 the key is pressed in, 2 its die is cut anew, 3 light runs to the orange bar, 4 that one jumps up, 5 the bars rise round both sides, 6 the two waves meet and ring
    play(f, on, fromKey) {
      f.on = on; f.icon.go(on ? 0 : 1, .26); f.pop.kick(on ? 5 : -4); f.keys[1].glow.hit(.5)
      f.run(function* () {
        const p = f.def.orange(f); if (fromKey) yield* f.def.beam(f, 251, 270, p[0], p[1], 8); const u = f.o.x / N
        if (on) { f.oLen.to = 60; f.oLen.kick(620); f.oHeat.hit(1); f.light.ripple(p[0], p[1], 1.4, { r: 30, amount: .5 }) } else { f.oLen.kick(200); f.oHeat.hit(.6) }
        f.def.sweep(f, .02, .46); f.light.run(u, u + .5, .5, { amount: on ? .7 : .3, r: 32 }); f.light.run(u, u - .5, .5, { amount: on ? .7 : .3, r: 32 }); yield .5
        const o = W.rim(u + .5, 26); f.light.ripple(o[0], o[1], on ? 1.2 : .7, { amount: on ? .35 : .15 }); f.wave.poke(u + .5, on ? 260 : 130, .04)
        if (!on) { yield W.beat; f.oLen.to = 34; f.oLen.kick(-420); yield W.beat * 2; const q = f.def.orange(f, 20); f.light.ripple(q[0], q[1], .9, { amount: .25 }) }
      }, 'play')
    },
    // ---------- another song. 1 the key is pressed in, 2 light runs from it to the rim, 3 the rim is swept round to the start, 4 the old title goes round the bend, 5 the new one comes from the other side, 6 the bars stand up with the new outline
    change(f, dir, own) {
      const m = f.dev.music, n = m.list.length; f.def.settle(f); if (own) { m.track = ((m.track + dir) % n + n) % n; m.pos = 0; music()?.next?.(dir); W.sound.play('roll', { gain: .7 }) } f.seen = m.track; f.stop('play'); f.stop('enter')
      const at = ((Math.round(f.o.x) % N) + N) % N; let T = dir > 0 ? N - at : -at; if (Math.abs(T) < N * .34) T += dir * N; const still = W.reduced(); f.swap = T; f.next = m.track; f.off.to = T; f.off.kick(dir * 260)
      const old = f.names[f.names.length - 1]; old.dir = dir; old.q.to = dir * 1.25; old.q.tune({ k: 120, z: .9 }).kick(dir * 2.2); if (f.names.length > 2) f.names.shift()
      f.when.fill(1e9); for (let i = 0; i < N; i++) f.goal[i] = 0
      if (still) { f.def.settle(f); f.off.jump(0); f.names = [f.def.title(f, m.track, 0)]; f.def.sweep(f, 0, .2); return }
      f.run(function* () {
        const u = f.o.x / N; f.light.run(u, u + T / N, .46, { amount: .6, r: 32 }); f.oHeat.hit(.8); f.oLen.kick(240); yield W.beat * 1.5; const t = f.def.title(f, m.track, -dir * 1.15); t.dir = dir; t.q.to = 0; t.q.kick(dir * 2); f.names.push(t); yield W.beat * 2.5
        f.def.settle(f); f.def.sweep(f, 0, .42); f.light.run(0, .5, .55, { amount: .5, r: 34 }); f.light.run(1, .5, .55, { amount: .5, r: 34 }); yield W.beat * 2; const p = f.def.orange(f); f.light.ripple(p[0], p[1], 1.3, { r: 28, amount: .4 }); f.oLen.kick(300)
      }, 'change')
    },
    // the drum has gone round far enough: count the bars again from the top. Nothing moves on the glass
    settle(f) {
      const T = f.swap; if (!T) return; f.swap = 0; const turn = a => { const b = a.slice(); for (let i = 0; i < N; i++) a[(((i + T) % N) + N) % N] = b[i] }; for (const a of [f.len.x, f.len.v, f.len.to, f.wave.x, f.wave.v, f.heat]) turn(a)
      f.off.x -= T; f.off.to -= T; f.o.jump((((f.o.x + T) % N) + N) % N); f.track = f.next; f.out = outline(f.track)
    },
    // ---------- every frame
    tick(f, dt) {
      const m = f.dev.music, L = f.len, o = f.o; W.sound.frame?.(f.dev)
      if (m.track !== f.seen) f.def.change(f, 1, false); if (m.playing !== f.on) f.def.play(f, m.playing, false)
      if (!m.live) { const b = m.pos * m.len * BPM[m.track % 3] / 60; m.beat = m.playing ? Math.exp(-(b % 1) * 5) : m.beat * Math.exp(-dt / .1) }
      if (m.beat > .82 && !f.beatUp && m.playing) { f.beatUp = true; f.breath.hit(1); const k = .5 + .5 * m.spectrum[2]; f.light.push(251, 400, 0, -300 * k, { r: 70, amount: .05 * k }); f.light.push(150, 398, -620 * k, -60, { r: 54 }); f.light.push(352, 398, 620 * k, -60, { r: 54 }); f.wave.poke(.5, 90 * k, .07) } if (m.beat < .5) f.beatUp = false
      f.light.calm = mix(f.light.calm, m.playing ? 1.7 : 1, 1 - Math.exp(-dt / .4))
      if (!f.swap) { o.to = now(m); const d = o.to - o.x; if (Math.abs(d) > N * .6 && !f.scrub) o.jump(o.to) }
      if ((f.pullT -= dt) < 0 && !f.scrub) f.pull.to = 0
      const on = f.on
      for (let i = 0; i < N; i++) {
        if (f.when[i] <= f.t) { f.when[i] = 1e9; f.goal[i] = on ? 2 : 1; L.v[i] += on ? 210 : -90; f.heat[i] = Math.max(f.heat[i], on ? .5 : .2) }
        const b = Math.min(65, Math.abs(wrap(i + .5 - N / 2, N)) / (N / 2) * 66 | 0), s = m.spectrum[b], w = f.out[i], q = f.goal[i], to = f.swap || !q ? 5 + 8 * w : q === 2 ? 10 + 48 * Math.min(1.06, w * (.62 + .72 * s) + .2 * s) : 7 + 11 * w
        L.to[i] = to; f.sp[i] += (s - f.sp[i]) * .3; const lo = 3.5; if (L.x[i] < lo) { L.x[i] = lo + (lo - L.x[i]) * .5; L.v[i] = Math.abs(L.v[i]) * .55 } // it bounces off the rim
        f.heat[i] *= Math.exp(-dt / .32)
      }
      for (const n of f.names) n.q.step(dt); if (f.names.length > 1 && Math.abs(f.names[0].q.x) > 1.12) f.names.shift()
      f.turn += dt * (m.playing ? .32 : .05) * (1 + 2 * f.depth)
    },
    // ---------- touch and wheel
    at(x, y) { return KEY.findIndex(([a, b, w, h]) => x > a - 5 && x < a + w + 5 && y > b - 8 && y < b + h + 12) },
    seek(f, pos, v = 0) { const m = f.dev.music, a = now(m); m.pos = clamp(pos, 0, .99999); music()?.seek?.(m.pos); const b = now(m); f.pull.to = 1; f.pullT = .3; if (a !== b) { f.wave.poke((b + .5) / N, 150 + Math.min(260, Math.abs(b - a) * 40), .022); f.oHeat.hit(.5); const p = W.rim((b + .5) / N, 34); f.light.pour(p[0], p[1], .3, { r: 26, vx: (p[0] - (f.px?.[0] ?? p[0])) * 14, vy: (p[1] - (f.px?.[1] ?? p[1])) * 14 }); f.px = p } return b - a },
    wheel(f, steps) { f.def.settle(f); const d = f.def.seek(f, f.dev.music.pos + steps / N); f.oLen.kick(d ? 130 : -260); if (!d) f.wave.poke(f.dev.music.pos, -160, .03) },
    press(f, x, y) { const k = f.def.at(x, y); f.held = k; if (k >= 0) { f.keys[k].s.to = .9; f.keys[k].glow.to = .3 } },
    let(f) { for (const k of f.keys) { k.s.to = 1; k.glow.to = 0 } f.held = -1 },
    tap(f, x, y) {
      const k = f.def.at(x, y); f.def.let(f)
      if (k < 0) { if (W.edge(x, y) < 66) { f.def.settle(f); f.def.seek(f, W.rimOf(x, y)); f.oLen.kick(300); return } for (const n of f.names) n.q.kick((x - 251) / 251 * .5); return false }
      const key = f.keys[k]; key.s.kick(-3.2); key.glow.hit(.7); f.light.pour(x, y, .4, { r: 46 }); for (const i of [k - 1, k + 1]) if (f.keys[i]) f.run(function* () { yield 113 / W.speed; f.keys[i].s.kick(-1.6); f.keys[i].x.kick((i - k) * 60) })
      if (k === 1) { const m = f.dev.music; m.playing = !m.playing; m.playing ? music()?.play?.() : music()?.pause?.(); f.def.play(f, m.playing, true) }
      else { const d = k - 1; key.x.kick(d * 420); f.run(function* () { const p = [d > 0 ? 470 : 32, 268]; yield* f.def.beam(f, KEY[k][0] + 52, 270, p[0], p[1], 5, .22) }); f.def.change(f, d, true) }
    },
    grab(f, x, y, dx, dy) { f.def.let(f); if (W.edge(x, y) > 70 || !W.along(x, y, dx, dy)) return false; f.def.settle(f); f.scrub = true; f.def.seek(f, W.rimOf(x, y)); f.oLen.kick(300); return true },
    drag(f, x, y) { const m = f.dev.music, d = wrap(W.rimOf(x, y) - m.pos); if (f.def.seek(f, m.pos + d)) W.sound.play('detent', { gain: .5, pitch: 1 + m.pos * .4 }) }, // over the top it stops: a song has a start and an end
    dragEnd(f) { f.scrub = false; const p = f.def.orange(f); f.light.ripple(p[0], p[1], 1.2, { amount: .3 }); f.oLen.kick(-260); f.pullT = 0 },
    hold(f) { f.def.let(f); return false },
    // ---------- drawing
    draw(f, g) {
      const m = f.dev.music, gap = 1.3 / W.LEN, lit = [], dim = [], o = f.o.x, on = m.playing, split = o + .5, turn = f.off.x
      const pull = f.pull.x * 15, near = (i, k) => { const d = wrap(i + .5 - split, N) / k; return Math.exp(-d * d) }
      for (let i = 0; i < N; i++) {
        const d = Math.abs(wrap(i - o, N)); if (d < .55) continue; const len = Math.max(2, f.len.x[i] + f.wave.x[i] + (Math.abs(pull) > .1 ? pull * near(i, 3.4) : 0)), past = i < o, e = Math.min(1, f.heat[i] + (on && past ? Math.max(0, f.sp[i] - .45) * .5 : 0)), k = e * 6 + .5 | 0
        const P = (past ? lit : dim)[k] ||= new Path2D(), a = (i + turn) / N; W.cell(P, a + gap, a + 1 / N - gap, R0, R0 + Math.min(len, 86), 2)
      }
      dim.forEach((p, k) => g.paint(p, { c: 'rim', e: k / 6 })); lit.forEach((p, k) => g.paint(p, { c: 'bone', e: k / 6 }))
      const P = new Path2D(), v = f.o.v + f.off.v, st = Math.min(1.7, Math.abs(v) / 110) / N * .5, a = (o + turn) / N; W.cell(P, a + gap - st, a + 1 / N - gap + st, R0, R0 + Math.max(6, f.oLen.x + pull * .9 + f.wave.x[Math.round(o) % N] * .3) * (1 - Math.min(.34, st * N * .4)), 2); g.paint(P, { c: 'melt', e: f.oHeat.x * .7 })
      // the title. While it changes it is laid round a drum, letter by letter
      const br = 1 + .014 * f.breath.x; for (const n of f.names) {
        const q = n.q.x; if (Math.abs(q) < .004 && Math.abs(n.q.v) < .05) { g.text(n.a, 251, 139.5, 50, { bold: true, sx: br, sy: br, w: 366 }); g.text(n.b, 251, 184, 34, { c: 'ash', w: 340 }); continue }
        const D = 208, [sl, th] = W.stretch(n.q.v * 330, 1.6), draw = (s, y, size, o) => { for (const [c, x] of letters(s, size, o.bold)) { const a = (x * sl + q * 330) / D; if (Math.abs(a) > 1.5) continue; const k = Math.cos(a); g.text(c, 251 + D * Math.sin(a), y + (1 - k) * 10 * (y > 160 ? -1 : 1), size, { ...o, sx: Math.max(.04, k) * sl, sy: mix(1, th, .7), a: smooth(1.45, .85, Math.abs(a)) * smooth(1, .5, Math.abs(q)) }) } }
        g.soft(9 * smooth(.12, 1, Math.abs(q)), () => { draw(n.a, 139.5, 50, { bold: true }); draw(n.b, 184, 34, { c: 'ash' }) })
      }
      // the keys
      KEY.forEach(([x, y, w, h], i) => {
        const k = f.keys[i], s = k.s.x, cx = x + w / 2, cy = y + h / 2, e = k.glow.x, c = i === 1; g.die(x, y, w, h, { c: c ? 'bone' : 'dim', e, r: 20, bend: fold, sx: s * (2 - Math.min(1.04, s)) * .5 + s * .5, sy: s, dx: k.x.x * .25 })
        if (c) { const p = clamp(f.pop.x, .7, 1.3); g.poly(shift(playDie(f.icon.x), cx, cy, s), { c: 'black', keep: true, sx: 2 - p, sy: p }) } else { const v = W.stretch(k.x.v, 2.2); g.poly(shift(SKIP(i - 1), cx, cy, s), { c: 'bone', keep: true, dx: k.x.x, sx: v[0], sy: v[1] }) }
      })
    },
    // ---------- the cover: a round wafer, made of dies and film. It is laid from the middle outwards while the finger goes down
    below(f, g) {
      const t = f.track % 3, m = f.dev.music, rot = f.turn, c = Math.cos(rot), s = Math.sin(rot), n = 25, cell = 15.6, R = 192, dep = f.depth
      const turn = (x, y) => { const X = (x - 251) / 502 * n * cell, Y = (y - 205) / 410 * n * cell; return [251 + X * c - Y * s, 205 + X * s + Y * c] }
      g.wafer(n, n, (i, x, y, a, b) => {
        const X = (a - 12) * cell, Y = (b - 12) * cell, d = Math.hypot(X, Y); if (d > R - 8 || Y > R - 26) return null; const grow = smooth(0, .35, dep * 1.5 - d / R); if (grow < .02) return null
        let v, e = 0
        if (t === 0) { const k = Math.abs(a - b * .5 - 6) % 7, q = Math.abs((b * 2 + a) % 9 - 4); v = k < 1.1 ? 0 : q < 1 ? 1 : noise(i) > .62 ? 1 : 2; if (d < 40) v = d < 18 ? 0 : 3 } // streets crossing in the dark
        else if (t === 1) { const k = Math.max(Math.abs(a - 12), Math.abs(b - 12)); v = k % 3 === 0 ? 3 : (a + b) % 2 ? 2 : 1; if (k === 0) v = 0; if (a === 12 || b === 12) v = k % 2 ? 3 : 1 } // nested squares, exact
        else { const k = Math.hypot(X + 48, Y - 30); v = k < 74 ? 3 : k < 104 ? 2 : Math.hypot(X + 48, Y - 30) % 44 < 15 ? 2 : 1 } // one moon and its rings
        if (!v) return null; if (v === 3) e = .06 + .3 * m.spectrum[Math.min(65, d / R * 40 | 0)] * (m.playing ? 1 : 0)
        return { c: ['', 'dim', 'ash', 'bone'][v], e, s: grow }
      }, { gap: 2.4, bend: turn, r: 3 })
      // light stands still and the wafer turns under it: two streaks, like on a real one
      if (dep > .5 && f.def.last !== f.t) { f.def.last = f.t; const w = f.t * .23, k = 1 + Math.floor(f.t * 60) % 5, r = k * 36; for (const h of [0, Math.PI]) f.light.pour(251 + Math.cos(w + h) * r, 205 + Math.sin(w + h) * r, .055 * dep, { r: 40, vx: -Math.sin(w + h) * 60, vy: Math.cos(w + h) * 60 }) }
    },
  })
})()
