// PC. Four values, and the rim is cut into four gauges, one for each corner. The PC speaks through the cable at the bottom.
// Steps of a new value: 1 light runs from the cable to its gauge, 2 columns stretch in or let go one after the other, 3 only the digits that changed are cut.
// Steps of a tap: 1 the chosen pair squashes, light runs out of its corner, 2 the other three sink back and slide out along the bend, 3 the gauges heal to solid columns,
// 4 they let go of their corner and close up to one ring, 5 they stretch to the last minute, 6 the digits stretch to the middle and grow, 7 name, unit and the second line come forward.
// Steps of the way back: 1 the words sink, 2 the cable pulls all columns level, 3 a saw opens four gaps, 4 the columns are cut into dies again, 5 the digits fall back into their corner, their landing wakes the other three.
(() => {
  const W = WAFER, { clamp, smooth, mix } = W, N = 60, CORNER = [3, 0, 2, 1], KEY = ['cpu', 'gpu', 'ram', 'temp'], LABEL = ['CPU %', 'GPU %', 'Memory %', 'GPU °C'], NAME = ['CPU', 'GPU', 'Memory', 'GPU'], UNIT = ['%', '%', '%', '°C']
  const spot = i => [72 + (i % 2) * 196, 62 + (i > 1) * 150], small = (i, d) => { const [x, y] = spot(i), p = W.set.Small[d]; return [x + p[0], y + 42, p[2], p[3], p[4], p[5]] }
  const large = (i, d) => { const x = i === 3 ? 104 : 118; return [x + d * 101, 142, 93, 114, 8.5, 14] }, two = v => String(clamp(Math.round(v), 0, 99)).padStart(2, '0')
  // 60 columns stand for both views. In the overview 14 of them make a gauge and every 15th hides in the gap between two gauges
  const quad = j => j / 15 | 0, step = j => { const q = quad(j), n = j % 15; return n ? (q % 2 ? 14 - n : n - 1) : -1 }, home = j => { const q = quad(j), n = j % 15; return n ? (q * 16 + n + .5) / 64 : q / 4 }, col = (q, s) => q * 15 + (q % 2 ? 14 - s : s + 1), count = v => Math.ceil(14 * v / 100)
  const scale = h => { const lo = Math.min(...h) - 6, hi = Math.max(...h) + 1; return v => 14 + 48 * clamp((v - lo) / Math.max(12, hi - lo)) }, core = W.bend(26)

  // the size of the memory is not measured, 32 GB are assumed
  const flood = (f, a, o) => { if (!W.reduced()) f.light.flood(a, o) } // no floods for people who asked for less motion
  W.face({
    id: 'pc', name: 'PC', film: { cols: 64 },
    init(f) {
      f.num = [0, 1, 2, 3].map(() => [0, 1].map(() => f.add(new W.Numeral('0')))); f.val = KEY.map(k => Math.round(f.dev.pc[k])); f.now = [...f.val]; f.hot = f.val.map(v => v > 90); f.num.forEach((p, i) => p.forEach((n, d) => n.jump(two(f.val[i])[d])))
      f.on = f.field(4, 1, 'die'); f.sunk = [0, 1, 2, 3].map(() => f.spring(0, { k: 210, z: .82 })); f.fly = [0, 1, 2, 3].map(() => [0, 1].map(() => f.spring(0, { k: 190, z: .68 }))); f.info = [0, 1, 2].map(() => f.spring(0, { k: 260, z: .72 }))
      f.slide = f.field(N, 0, { k: 230, z: .6 }); f.fuse = f.field(N, 0, { k: 300, z: .9 }); f.len = f.field(N, 0, { k: 300, z: .5 }); f.push = f.field(N, 0, 'bead', { link: 1300, ring: true }); f.glow = new Float32Array(N); f.mode = new Uint8Array(N); f.lit = new Uint8Array(N); f.turn = f.spring(0, 'wheel')
      f.sel = -1; f.last = -1; f.snap = [...f.dev.pc.history.cpu]; f.size = scale(f.snap); f.seen = f.dev.pc.history.cpu[59]; f.scrub = null; f.tag = ''; f.tip = f.spring(1, 'die'); f.top = { i: 1, v: 0, over: 0, since: 0, h: [] }; f.topn = [0, 1].map(() => f.add(new W.Numeral('0'))); f.def.settle(f); f.def.hottest(f)
    },
    rest(f) { for (const n of ['rimmove', 'move', 'back', 'round', 'tick', 'now', 'cut', 'rim', 'v0', 'v1', 'v2', 'v3']) f.stop(n); for (let i = 0; i < 4; i++) { f.val[i] = Math.round(f.dev.pc[KEY[i]]); f.hot[i] = f.val[i] > 90; f.num[i].forEach((n, d) => n.jump(two(f.val[i])[d])) } f.on.jump(1); f.def.settle(f); f.seen = f.dev.pc.history.cpu[59] },
    settle(f) { // the resting overview, at once
      f.sel = f.last = -1; f.scrub = null; f.sunk.forEach(s => s.jump(0)); f.fly.forEach(p => p.forEach(s => s.jump(0))); f.info.forEach(s => s.jump(0)); f.slide.jump(0); f.fuse.jump(0); f.push.jump(0); f.turn.jump(0); f.mode.fill(0); f.len.jump(j => step(j) < 0 ? 0 : 46); f.def.gauges(f)
    },
    gauges(f) { for (let i = 0; i < 4; i++) for (let s = 0; s < 14; s++) f.lit[col(CORNER[i], s)] = s < count(f.val[i]) ? 1 : 0 },
    hottest(f) { const P = f.dev.pc, i = [0, 1, 2, 3].reduce((a, b) => P[KEY[b]] > P[KEY[a]] ? b : a, 0), h = P.history[KEY[i]], v = Math.round(P[KEY[i]]), over = Math.max(10, Math.floor((v - 5) / 10) * 10); let n = 0; while (n < 60 && h[59 - n] >= over) n++; f.top = { i, v, over, since: Math.max(1, n), h: [...h] }; f.topn.forEach((d, k) => f.depth > .3 ? d.set(two(v)[k]) : d.jump(two(v)[k])) },
    enter(f, via) {
      const seen = via === 'roll' && Math.abs(f.dongle.x.x) > 12; f.away = false; f.def.rest(f)
      if (seen || via === 'rise') { f.num.forEach(p => p.forEach(n => { n.sx.kick(1.4); n.sy.kick(-1.4) })); for (let j = 0; j < N; j++) f.push.kick(j, 90); return }
      // 1 light leaves the cable both ways round, 2 the columns stand up behind it, 3 the gauges light up from their ends, 4 four pairs of dark dies are lit from the bottom to the top and cut
      f.on.jump(0); f.lit.fill(0); f.num.forEach(p => p.forEach(n => { n.jump(''); n.cut.jump(0) })); f.len.jump(j => step(j) < 0 ? 0 : 30); flood(f, .6, { u: W.source.cable.u })
      f.run(function* () { for (let k = 0; k <= 30; k++) { for (const j of [30 + k, 29 - k]) if (j >= 0 && j < N && step(j) >= 0) { f.len.to[j] = 46; f.len.v[j] += 500; f.push.kick(j, 130) } if (k % 2) yield .016 } for (let s = 0; s < 14; s++) { for (let i = 0; i < 4; i++) if (s < count(f.val[i])) { const j = col(CORNER[i], s); f.lit[j] = 1; f.glow[j] = .6; f.push.kick(j, 170) } yield .022 } }, 'rim')
      f.run(function* () { yield W.beat * 1.5; for (const i of [3, 2, 1, 0]) { const [x, y] = spot(i); f.light.pour(x + 80, y + 100, .35, { r: 60, vy: -500 }); f.on.to[i] = 1; for (let d = 0; d < 2; d++) { const n = f.num[i][d]; n.sy.kick(3); n.sx.kick(-1); n.set(two(f.val[i])[d], { delay: d * W.beat }) } yield W.beat * 1.6 } }, 'cut')
    },
    leave(f) { f.scrub = null; f.away = true },
    // a new value for one of the four
    change(f, i, v) {
      const was = f.val[i], q = CORNER[i]; f.val[i] = v
      if (f.sel >= 0 || f.playing('back')) { f.hot[i] = v > 90; if (i !== f.sel || !f.scrub) f.num[i].forEach((n, d) => i === f.sel ? n.set(two(v)[d]) : n.jump(two(v)[d])); return }
      f.run(function* () {
        const a = count(was), b = count(v), end = col(q, clamp(b - 1, 0, 13)), u = home(end); f.light.run(.5, .5 + W.wrap(u - .5), .26, { amount: .32, r: 18 }); yield W.beat * 3
        for (let s = a; s !== b;) { if (b > a) { f.lit[col(q, s)] = 1; s++ } else { s--; f.lit[col(q, s)] = 0 } const j = col(q, clamp(s - (b > a ? 1 : 0), 0, 13)); f.glow[j] = .7; f.push.kick(j, b > a ? 340 : -260); yield W.beat * .7 }
        if (a === b) { f.glow[end] = .5; f.push.kick(end, (v > was ? 1 : -1) * 150) } yield W.beat; f.hot[i] = v > 90; f.num[i].forEach((n, d) => n.set(two(v)[d], { delay: d * W.beat }))
      }, 'v' + i)
    },
    open(f, i) {
      f.stop('back'); f.stop('rimmove'); for (let k = 0; k < 4; k++) if (f.playing('v' + k)) { f.stop('v' + k); f.hot[k] = f.val[k] > 90; f.num[k].forEach((n, d) => k === i ? n.set(two(f.val[k])[d]) : n.jump(two(f.val[k])[d])) } f.sel = f.last = i; f.tag = NAME[i]; f.tip.jump(1); f.snap = [...f.dev.pc.history[KEY[i]]]; f.size = scale(f.snap); f.turn.jump(0); const u0 = (CORNER[i] + .5) / 4; W.sound.play('open'); f.light.wear({ cols: 0, seed: f.light.film.seed }); f.num[i].forEach(n => { n.sx.kick(3); n.sy.kick(-3.4) }); for (let s = 0; s < 14; s++) f.glow[col(CORNER[i], s)] = Math.max(f.glow[col(CORNER[i], s)], f.lit[col(CORNER[i], s)] ? .55 : .1)
      flood(f, .5, { u: u0 })
      f.run(function* () { // the rim
        const at = j => .06 + Math.abs(W.wrap(home(j) - u0)) * .62, did = new Uint8Array(N); let left = N * 3
        for (let t = 0; left > 0; t += .016) { for (let j = 0; j < N; j++) { const T = at(j); if (did[j] === 0 && t > T) { did[j] = 1; left--; f.fuse.to[j] = 1; f.push.to[j] = 12; f.push.kick(j, 150) } if (did[j] === 1 && t > T + .13) { did[j] = 2; left--; f.slide.to[j] = 1; f.slide.v[j] += 3 } if (did[j] === 2 && t > T + .24) { did[j] = 3; left--; f.push.to[j] = 0; f.mode[j] = 1; f.len.to[j] = f.size(f.snap[j]); f.len.v[j] += 260; f.glow[j] = Math.max(f.glow[j], .45 * smooth(12, 40, j)) } } yield .016 }
      }, 'rimmove')
      f.run(function* () { // the digits and the words
        const [cx, cy] = spot(i), order = [0, 1, 2, 3].filter(k => k !== i).sort((a, b) => Math.hypot(spot(a)[0] - cx, spot(a)[1] - cy) - Math.hypot(spot(b)[0] - cx, spot(b)[1] - cy)); f.sunk[i].to = 0
        yield W.beat; for (const k of order) { f.sunk[k].to = 1; yield W.beat * .6 } yield W.beat * .6; const first = i % 2 ? 0 : 1; f.fly[i][first].to = 1; yield W.beat * .9; f.fly[i][1 - first].to = 1; f.light.pour(251, 200, .3, { r: 80, vx: (251 - cx) * 2, vy: (180 - cy) * 2 }); yield W.beat * 3.4
        f.light.ripple(251, 200, .9, { r: 60, amount: .12 }); for (let k = 0; k < 3; k++) { f.info[k].to = 1; f.info[k].kick(2); yield W.beat * 1.3 }
      }, 'move')
    },
    close(f) {
      const i = f.sel; if (i < 0) return; f.sel = -1; f.scrub = null; f.stop('rimmove'); f.stop('move'); f.stop('tick'); W.sound.play('close'); f.light.wear({ cols: 64, seed: f.light.film.seed }); f.num[i].forEach((n, d) => { n.set(two(f.val[i])[d], { fast: true }); n.sx.kick(-1.4); n.sy.kick(2) }); f.info.forEach(s => s.to = 0); f.def.gauges(f)
      flood(f, .45, { u: W.source.cable.u })
      f.run(function* () {
        const at = j => .05 + Math.abs(W.wrap((j + .5) / N - .5)) * .5, did = new Uint8Array(N); let left = N * 3
        for (let t = 0; left > 0; t += .016) { for (let j = 0; j < N; j++) { const T = at(j); if (did[j] === 0 && t > T) { did[j] = 1; left--; f.len.to[j] = 46; f.push.to[j] = 0; f.push.kick(j, 120) } if (did[j] === 1 && t > .34 + (step(j) < 0 ? 0 : Math.min(j % 15, 15 - j % 15) * .012)) { did[j] = 2; left--; f.slide.to[j] = 0; f.slide.v[j] -= 4; if (step(j) < 0) { f.len.to[j] = 0; const p = W.rim(quad(j) / 4, 24); f.light.pour(p[0], p[1], .55, { r: 24 }) } } if (did[j] === 2 && t > Math.max(T, .34) + .16) { did[j] = 3; left--; f.fuse.to[j] = 0; f.mode[j] = 0; if (f.lit[j]) f.glow[j] = .4 } } yield .016 }
      }, 'rimmove')
      f.run(function* () {
        yield W.beat * 2; const first = i % 2 ? 1 : 0; f.fly[i][first].to = 0; yield W.beat; f.fly[i][1 - first].to = 0; yield W.beat * 3.4; const [x, y] = spot(i); f.light.ripple(x + 80, y + 86, 1.2, { r: 50, amount: .2 }); f.num[i].forEach(n => { n.sx.kick(2.4); n.sy.kick(-2.6) })
        const far = k => Math.hypot(spot(k)[0] - x, spot(k)[1] - y), order = [0, 1, 2, 3].filter(k => k !== i).sort((a, b) => far(a) - far(b)); for (const k of order) { f.sunk[k].to = 0; f.sunk[k].kick(-2); yield W.beat }
      }, 'back')
    },
    tap(f, x, y) { if (f.sel >= 0) f.def.close(f); else f.def.open(f, (y > 205 ? 2 : 0) + (x > 251 ? 1 : 0)) },
    // in the detail view a finger on the rim goes through the minute
    grab(f, x, y) { if (f.sel < 0 || W.edge(x, y) > 74) return false; f.scrub = { j: -1 }; f.def.pull(f, W.rimOf(x, y)); return true },
    drag(f, x, y) { if (f.scrub) f.def.pull(f, W.rimOf(x, y)) },
    pull(f, u) { const j = clamp(Math.floor(u * N), 0, N - 1), S = f.scrub; S.u = u; if (j === S.j) return; S.j = j; f.glow[j] = 1; f.len.v[j] += 420; const v = two(f.snap[j]); f.num[f.sel].forEach((n, d) => n.set(v[d], { fast: true })); f.tag = j === 59 ? 'now' : 59 - j + ' s ago'; f.tip.kick(4); W.sound.play('detent') },
    dragEnd(f) { const S = f.scrub, i = f.sel; if (!S) return; f.scrub = null; if (i < 0) return; const back = 1 - S.u; f.light.run(S.u, 1, .2 + back * .4, { amount: .5, r: 24 }); f.run(function* () { yield .16 + back * .25; f.num[i].forEach((n, d) => n.set(two(f.val[i])[d])); f.tag = NAME[i]; f.tip.kick(5); f.glow[59] = 1; f.push.kick(59, 380) }, 'now') },
    tick(f, dt) {
      if (f.away && f.dongle.cur !== f && !f.dongle.tr) { f.away = false; f.def.rest(f) } // pulled in by a finger: it has to look calm before it is entered
      const P = f.dev.pc, H = P.history, k = Math.exp(-dt / .42); for (let j = 0; j < N; j++) f.glow[j] *= k
      if (H.cpu[59] !== f.seen) { // once a second. At rest only the value that is furthest off, so that three of four can always be read
        f.seen = H.cpu[59]; f.now = KEY.map(n => Math.round(P[n])); f.def.hottest(f); f.run(function* () { const off = i => Math.abs(f.now[i] - f.val[i]), far = [0, 1, 2, 3].reduce((a, b) => off(b) > off(a) ? b : a); for (const i of f.sel >= 0 ? [f.sel, ...[0, 1, 2, 3].filter(q => q !== f.sel)] : off(far) > 1 ? [far] : []) { if (f.now[i] !== f.val[i] && !f.playing('cut')) f.def.change(f, i, f.now[i]); if (f.sel < 0) yield .24 } }, 'round')
        if (f.sel >= 0 && !f.scrub && !f.playing('rimmove')) { const h = [...H[KEY[f.sel]]]; f.run(function* () { // the minute moves on by one column: light comes up from the cable, the ring turns by one step, the new second shoots in
          f.light.run(.5, .985, .34, { amount: .3, r: 20 }); yield W.beat * 5; if (f.sel < 0 || f.scrub) return; f.snap = h; f.size = scale(h); for (let j = 0; j < N - 1; j++) { f.len.x[j] = f.len.x[j + 1]; f.len.v[j] = f.len.v[j + 1]; f.glow[j] = f.glow[j + 1] } f.len.x[59] = 2; f.len.v[59] = 500; f.glow[59] = 1; f.turn.x += 1; f.push.kick(59, 260)
        }, 'tick') }
      }
      if (f.sel >= 0 && !f.playing('rimmove')) for (let j = 0; j < N; j++) { const d = f.scrub ? Math.abs(j - f.scrub.j) : 9; f.len.to[j] = f.size(f.snap[j]) + (d === 0 ? 30 : d === 1 ? 12 : d === 2 ? 4 : 0) }
    },
    draw(f, g) {
      const by = new Map(), path = (c, e) => { const n = Math.round(clamp(e) * 20), q = c + n; let b = by.get(q); if (!b) by.set(q, b = { p: new Path2D(), c, e: n / 20 }); return b.p }, turn = f.turn.x / N, hot = f.last >= 0 ? f.snap : null
      for (let j = 0; j < N; j++) {
        const s = f.slide.x[j], z = clamp(f.fuse.x[j]), t = clamp(s), u = mix(home(j), (j + .5) / N + turn, s), isGap = step(j) < 0, hw = mix(isGap ? 0 : .5 / 64 - 3 / W.LEN / 2, .5 / N - 2.6 / W.LEN / 2, t), L = f.len.x[j]; if (L < 1.5 || hw < 1e-4) continue
        const c = f.mode[j] ? (hot && hot[j] > 90 ? 'limit' : j < 15 ? 'rim' : j < 34 ? 'ash' : 'bone') : f.lit[j] ? (f.hot[CORNER.indexOf(quad(j))] ? 'limit' : 'bone') : 'rim', p = path(c, f.glow[j]), k = Math.max(.12, 1 + f.push.x[j] / 60)
        if (z > .97) W.cell(p, u - hw, u + hw, 1.5, Math.max(3, L * k), 2); else for (let r = 0; r < 5; r++) { const [a, b] = W.ROWS[r], out = r < 4 ? mix(a, W.ROWS[r + 1][1] + .15, z) : a, m = L / 46 * k; W.cell(p, u - hw, u + hw, Math.max(.6, out * m), Math.max(1, b * m), Math.min(2.5, (b - a) / 3)) }
      }
      for (const b of by.values()) g.paint(b.p, b)
      const four = [0, 1, 2, 3].sort((a, b) => (a === f.last) - (b === f.last)) // the chosen one on top
      for (const i of four) {
        const [x, y] = spot(i), sunk = f.sunk[i].x, mine = i === f.last, c = f.hot[i] ? 'limit' : f.on.x[i] > .5 ? 'bone' : 'dim', q = clamp(sunk), glow = Math.max(0, .5 - Math.abs(f.on.x[i] - .6)) * .5; if (q > .985) continue
        const away = q > .01 ? (a, b) => { const p = core(a, b); return [mix(a, p[0], q), mix(b, p[1], q)] } : null
        const body = () => {
          const o = mine ? clamp(Math.max(f.fly[i][0].x, f.fly[i][1].x)) : 0, a = clamp(1 - o * 3); if (a > .02) g.text(LABEL[i], x + 6, y + 30 - o * 22, 32, { align: 'left', c: 'ash', a: a * (.25 + .75 * clamp(f.on.x[i])) })
          for (let d = 0; d < 2; d++) { const G = f.fly[i][d], n = f.num[i][d], A = small(i, d); if (!mine || Math.abs(G.x) < .001 && Math.abs(G.v) < .01) { n.draw(g, [...A, null], { c, ...(away ? { bend: away } : {}), ...(glow ? { e: Math.max(n.glow.x, glow) } : {}) }); continue }
            const B = large(i, d), p = A.map((v, k) => mix(v, B[k], k > 1 ? Math.max(0, G.x) : G.x)), vx = (B[0] - A[0]) * G.v, vy = (B[1] - A[1]) * G.v, ang = Math.abs(vx) > Math.abs(vy), [l, w] = W.stretch(Math.hypot(vx, vy), 1.1); n.draw(g, [...p, null], { c, sx: ang ? l : w, sy: ang ? w : l }) }
        }
        if (q < .01) body(); else { const cx = x + 80, cy = y + 90; g.put({ x: cx, y: cy, dx: Math.sign(cx - 251) * 34 * sunk, dy: Math.sign(cy - 205) * 26 * sunk, sx: 1 - .34 * sunk, a: (1 - q) ** 1.3 }, () => g.soft(q * 9, body)) }
      }
      const [a, b, e] = f.info.map(s => s.x), i = f.last; if (i < 0 || a < .02 && b < .02 && e < .02) return; const P = f.dev.pc, come = (q, x, y, from, fn) => { if (q > .02) g.put({ x, y, sx: mix(from, 1, q), a: clamp(q) }, () => g.soft((1 - clamp(q)) * 6, fn)) }
      come(a, 251, 116, 1.35, () => g.text(f.tag, 251, 128, 38, { c: 'ash', sy: f.tip.x, w: 240 })); come(b, 340, 200, 1.5, () => g.text(UNIT[i], i === 3 ? 312 : 326, 256, 74, { align: 'left', bold: true, c: 'bone', w: 84 }))
      const H = P.history[KEY[i]], [l, r] = i === 0 ? [Math.round(Math.max(...H)) + ' peak', Math.round(Math.min(...H)) + ' low'] : i === 1 ? [P.temp + ' °C', P.watts + ' W'] : i === 2 ? [(P.ram * .32).toFixed(1) + ' GB', 'of 32'] : [P.gpu + ' %', P.watts + ' W']
      come(e, 251, 330, 1.25, () => { g.text(l, 84, 306, 38, { align: 'left', bold: true }); g.text(r, 418, 306, 38, { align: 'right', c: 'ash' }) })
    },
    // one layer down: the hottest of the four and for how long, its minute stands on the rim
    below(f, g) {
      const T = f.top, k = f.depth, len = scale(T.h); g.bars(N, j => { const on = smooth(0, .3, k * 1.45 - Math.abs(W.wrap((j + .5) / N - .5)) * 1.9), in_ = 59 - j < T.since; return { len: len(T.h[j]) * on, c: T.h[j] > 90 ? 'limit' : in_ ? 'bone' : 'dim', e: in_ ? .12 * clamp(k) : 0 } })
      g.text('Hottest is ' + LABEL[T.i].replace(/ .*/, ''), 251, 118, 36, { c: 'ash' }); f.topn.forEach((n, d) => n.draw(g, [T.i === 3 ? 104 + d * 101 : 118 + d * 101, 134, 93, 114, 8.5, 14, null], { c: T.v > 90 ? 'limit' : 'bone' })); g.text(UNIT[T.i], T.i === 3 ? 312 : 326, 248, 74, { align: 'left', bold: true, w: 84 }); g.text(`over ${T.over} for ${T.since} s`, 251, 304, 38, { bold: true })
    },
  })
})()
