// Link. The packets of the last second as dies on belts, 19 belts that run from the mouse side (right) over the whole glass to the left.
// Mouse moves: the belts run, one bright die for every report. Mouse rests: the belts snap into their places, the gaps fill up, a slow swell stays.
// Steps of a click: 1 light at the mouse side, 2 one bright packet shoots in, 3 it takes the way round the window, 4 dies lift out of its way, 5 they fall back on springs.
// Steps of a lost packet: 1 the die turns yellow, 2 it works itself loose, 3 it drops and tumbles, 4 the neighbours close in, 5 a solid die fills the hole, 6 a saw runs round it and sets it free.
// Steps of a ping (tap): 1 a ring leaves the finger, 2 it reaches the mouse side, 3 the mouse answers with light and a ring, 4 it comes back to the finger, 5 the time comes forward in the window, 6 the rate returns.
(() => {
  const W = WAFER, C = 23, R = 19, CW = W.W / C, CH = W.H / R, MEM = 32, MID = 9, cloth = W.drape(), SLOT = 43.5, MOUSE = { x: 502, y: 205 }, { clamp, smooth, mix } = W
  const at = (r, k) => r * MEM + ((k % MEM) + MEM) % MEM, ease = (dt, t) => 1 - Math.exp(-dt / t)
  // one die as a bent quad with round corners. Four bends instead of twelve, 360 of these are drawn in every frame
  const quad = (P, x, y, A, B, rot = 0, bend = cloth) => {
    const cs = Math.cos(rot), sn = Math.sin(rot), q = (a, b) => bend(x + a * cs - b * sn, y + a * sn + b * cs), p = [q(-A, -B), q(A, -B), q(A, B), q(-A, B)], k = Math.min(4, A, B), tx = k / 2 / A, ty = k / 2 / B
    for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4], t = i % 2 ? ty : tx, u = i % 2 ? tx : ty; if (!i) P.moveTo(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); P.lineTo(b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t); P.quadraticCurveTo(b[0], b[1], b[0] + (c[0] - b[0]) * u, b[1] + (c[1] - b[1]) * u) }
  }
  // the way of a click: in from the mouse, round the window (left button over the top, right button under it), out on the left. In cells
  const route = s => { const K = [[25, MID - s], [17.4, MID - s], [17.4, MID - s * 5.6], [4.6, MID - s * 5.6], [4.6, MID - s], [-3, MID - s]], out = []; let d = 0, last = null; const put = (x, y) => { if (last) d += Math.hypot(x - last[0], y - last[1]); out.push(last = [x, y, d]) }
    for (let i = 0; i < K.length; i++) { const p = K[i], a = K[i - 1], b = K[i + 1]; if (!a || !b) { put(...p); continue } const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = 1.9; for (let t = 0; t <= 1; t += .125) { const u = 1 - t, A = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], B = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r]; put(u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]) } } return out }
  const WAY = [route(1), route(-1)], along = (way, d) => { let i = 1; while (i < way.length - 1 && way[i][2] < d) i++; const a = way[i - 1], b = way[i], t = (d - a[2]) / (b[2] - a[2] || 1); return [mix(a[0], b[0], t), mix(a[1], b[1], t), Math.atan2((b[1] - a[1]) * CH, (b[0] - a[0]) * CW)] }

  const flood = (f, a, o) => { if (!W.reduced()) f.light.flood(a, o) } // no floods for people who asked for less motion
  W.face({
    id: 'link', name: 'Link', film: { cols: 0 },
    init(f) {
      f.pos = new Float64Array(R); f.vel = new Float64Array(R); f.lock = new Float64Array(R); f.held = new Uint8Array(R).fill(1); f.stiff = 260; f.row = new Float32Array(R); f.head = new Int32Array(R).fill(C + 1)
      f.fill = new Float32Array(R * MEM).fill(1); f.goal = new Uint8Array(R * MEM).fill(1); f.act = new Float32Array(C + 2); f.wy = new Float32Array(C + 2); f.speed = 0; f.wake = 99; f.calm = 1; f.still = 9; f.nudge = 0
      f.ox = f.field(C * R, 0, 'die'); f.oy = f.field(C * R, 0, 'die'); f.up = f.field(C * R, 0, 'die'); f.dirty = 0; f.ringed = new Float32Array(C * R) // the ring of a ping goes straight through, without springs, so that it stays sharp
      f.win = f.spring(1, 'sheet'); f.near = f.spring(1, 'sheet'); f.drum = [0, 1, 2, 3].map(() => f.spring(0, 'wheel')); f.show = f.field(4, 0, 'sheet'); f.show.jump(i => i ? 0 : 1); f.len = f.spring(1, 'sheet'); f.val = 0; f.beat = 0
      f.line = 'per second'; f.old = ''; f.word = f.spring(1, 'sheet'); f.lostAt = -9; f.lost = f.dev.link.lost
      f.pack = []; f.ping = null; f.ms = ''; f.swap = f.spring(0, 'sheet'); f.falls = []; f.slots = new Float32Array(100); f.slot = 0; f.seed = 1
    },
    enter(f, via, dir) {
      const seen = via === 'roll' && Math.abs(f.dongle.x.x) > 12; f.lost = f.dev.link.lost; f.pack.length = 0; [...f.falls].forEach(F => f.def.forget(f, F)); f.stop('ping'); f.ping = null; f.dirty = 1; f.swap.jump(0)
      if (seen || via === 'rise') { // it was already in view under the finger: only a wave runs through it from the side it came from
        f.run(function* () { for (let c = 0; c < C; c++) { const x = dir > 0 ? C - 1 - c : c; for (let r = 0; r < R; r++) f.up.kick(r * C + x, 5); if (c % 2) yield .016 } }, 'in'); return
      }
      // 1 unlit wafer, 2 light at the mouse side, 3 the belts bring the packets in, the middle ones first, 4 the window opens from its middle, 5 the number comes forward
      f.fill.fill(0); f.goal.fill(0); f.win.jump(0); f.near.jump(0); f.stiff = 74; for (let r = 0; r < R; r++) { f.held[r] = 1; f.vel[r] = 0; f.pos[r] = f.lock[r] = Math.round(f.lock[r]); f.head[r] = f.lock[r] + C + 1 }
      f.light.pour(490, 205, .8, { r: 50, vx: -500 }); flood(f, .45, { u: W.source.mouse.u })
      f.run(function* () {
        yield W.beat; for (let d = 0; d < 10; d++) { for (const r of d ? [MID - d, MID + d] : [MID]) f.lock[r] += C + 1; yield .024 } yield W.beat; f.win.to = 1; f.light.ripple(251, 205, 1.2, { r: 60, amount: .25 }); yield W.beat; f.near.to = 1; f.near.kick(3); yield W.beat * 4; f.stiff = 260
      }, 'in')
    },
    leave(f) { f.ping = null; f.swap.to = 0 },
    look(f) { f.nudge = 1 },
    click(f, right, down) { // one real click = one bright packet
      if (!down || f.playing('in')) return; if (f.pack.length > 7) f.pack.shift(); f.pack.push({ way: WAY[right ? 1 : 0], d: 0, v: 26 })
    },
    tap(f, x, y) {
      const D = Math.max(90, Math.hypot(MOUSE.x - x, MOUSE.y - y)); f.ping = { x, y, D, t: 0, asked: false, came: false }; f.swap.to = 0; f.light.ripple(x, y, 2, { r: 26, amount: .35 })
      f.run(function* () {
        yield D / W.speed; f.light.pour(492, 205, .6, { r: 40, vx: -600, bump: 1.4 }); f.light.run(.25, .17, .4, { amount: .4 }); f.light.run(.25, .33, .4, { amount: .4 }); W.sound.play('tick'); if (f.ping) f.ping.asked = true
        yield D / W.speed; f.light.ripple(x, y, 1.6, { r: 24, amount: .5 }); if (f.ping) f.ping.came = true
        f.ms = (.4 + D / 502 * .35).toFixed(1) + ' ms' // simulated: a browser cannot measure the radio link, a longer way on the glass only looks longer
        f.swap.to = 1; f.swap.kick(4); yield W.beat * 26; f.swap.to = 0; yield .4; f.ping = null
      }, 'ping')
    },
    forget(f, F) { f.stop(F.name); f.parts = f.parts.filter(p => p !== F.rot && p !== F.s); f.falls = f.falls.filter(p => p !== F) },
    lose(f) { // a packet is lost
      if (f.falls.length > 5) return
      const c = [3, 4, 5, 16, 17, 18, 19][W.hash(f.seed++) * 7 | 0], r = 2 + (W.hash(f.seed++) * 8 | 0), k = Math.round(f.pos[r]) + c, F = { r, k, stage: 0, rot: f.spring(0, 'key'), s: f.spring(1, 'die'), saw: -1, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, name: 'lose' + f.seed }, here = () => [(F.k - f.pos[F.r] + .5) * CW, (F.r + .5) * CH]
      f.falls.push(F); f.fill[at(r, k)] = 1; f.goal[at(r, k)] = 1; const b = cloth(...here()); f.light.pour(b[0], b[1], .5, { r: 34 }); W.sound.play('lost')
      const drop = () => f.def.forget(f, F)
      f.run(function* () {
        yield W.beat; F.stage = 1; F.s.kick(6); yield W.beat * 3; for (const v of [3, -5, 7, -9]) { F.rot.kick(v); yield W.beat }
        const h = here(); F.x = h[0]; F.y = h[1]; F.a = F.rot.x; F.stage = 2; F.vx = (h[0] < 251 ? 1 : -1) * 64; F.vy = -300; F.w = h[0] < 251 ? 5.2 : -5.2; f.dirty = 1
        yield () => F.y > 420; f.light.ripple(clamp(F.x, 60, 440), 398, 1.6, { r: 30, amount: .3 }); F.stage = 3; yield W.beat * 2
        if (F.k - f.pos[F.r] < 0) return drop(); F.stage = 4; F.s.jump(.05); F.s.to = 1.2; const q = cloth(...here()); f.light.pour(q[0], q[1], .5, { r: 30 }); yield W.beat * 4
        F.saw = 0; W.sound.play('cut'); while (F.saw < 1) { F.saw = Math.min(1, F.saw + .08); yield .016 } F.saw = -1; F.s.to = 1; F.s.kick(-3); F.stage = 5; const e = cloth(...here()); f.light.ripple(e[0], e[1], .7, { r: 20, amount: .15 }); yield W.beat * 5; drop()
      }, F.name)
    },
    tick(f, dt) {
      const d = f.dev, L = d.link, rate = L.rate || 0, busy = f.playing('in'); f.nudge *= Math.exp(-dt / .14); if (f.nudge < .25) f.nudge = 0
      const go = busy ? 0 : Math.max(rate > 0 ? clamp(rate / 1000) ** .4 : 0, f.nudge * .3), v = go ? 13 + 13 * go : 0; if (go && f.still) f.wake = 0; const w0 = f.wake, w1 = f.wake += 70 * dt; f.speed += (v - f.speed) * ease(dt, .15); f.still = go ? 0 : f.still + dt; f.calm += ((go ? 0 : 1) - f.calm) * ease(dt, go ? .12 : .7)
      // what the mouse did is carried to the left with the belts: how much came in, and how it moved up and down
      const sh = Math.min(1, f.speed * dt), H = C + 1; f.act[H] = go ? 1 : 0; f.wy[H] = clamp(d.mouse.vy / 700, -1, 1); for (let c = 0; c < H; c++) { f.act[c] += (f.act[c + 1] - f.act[c]) * sh; f.wy[c] += (f.wy[c + 1] - f.wy[c]) * sh } if (!go) { const a = Math.exp(-dt / .3), b = Math.exp(-dt / .22); for (let c = 0; c < H; c++) { f.act[c] *= a; f.wy[c] *= b } }
      for (let r = 0; r < R; r++) { // the belts. The middle ones start first, because the mouse sits there
        f.row[r] += ((go ? 1 : 0) - f.row[r]) * ease(dt, .04 + Math.abs(r - MID) * .02); if (go && f.row[r] > .3) f.held[r] = 0
        if (!f.held[r]) { f.vel[r] += (v * f.row[r] * (1 + .22 * Math.sin(r * .9 + f.t * .7)) - f.vel[r]) * ease(dt, .09); f.pos[r] += f.vel[r] * dt; if (!go && f.vel[r] < 5) { f.held[r] = 1; f.lock[r] = Math.ceil(f.pos[r] + .1) } }
        else { const c = 2 * .56 * Math.sqrt(f.stiff); for (let n = 4, h = dt / 4; n-- > 0;) { f.vel[r] += (f.stiff * (f.lock[r] - f.pos[r]) - c * f.vel[r]) * h; f.pos[r] += f.vel[r] * h } }
        const n = Math.floor(f.pos[r]) + C + 1, full = clamp(rate / (R * Math.max(v, 1))), wave = .5 + .5 * Math.sin(f.t * 9 - r * .6)
        const chance = k => full > .95 || W.hash(k * 7.3 + r * 31.7) < full * (.3 + 1.4 * wave)
        while (f.head[r] < n) { const k = ++f.head[r]; f.fill[at(r, k)] = f.goal[at(r, k)] = busy || !go || chance(k) ? 1 : 0 }
        for (let k = Math.floor(f.pos[r]); k <= n; k++) { const i = at(r, k), x = k - f.pos[r], far = C - x + Math.abs(r - MID) * .7; if (go && far >= w0 && far < w1) f.goal[i] = chance(k) ? 1 : 0; if (f.goal[i] && f.fill[i] > .999) continue; if (!go && !busy && !f.goal[i] && f.still * 30 > far + 2) f.goal[i] = 1; const was = f.fill[i]; f.fill[i] += (f.goal[i] - was) * ease(dt, .06); if (was < .5 && f.fill[i] >= .5) f.up.kick(clamp(Math.round(x), 0, C - 1) + r * C, 6) }
      }
      // everything that pushes dies out of their place
      const on = f.pack.length || f.falls.length || f.ping; if (on || f.dirty) { f.ox.to.fill(0); f.oy.to.fill(0); f.up.to.fill(0); f.dirty = on ? 1 : 0 }
      const shove = (x, y, w, out, lift) => { const n = Math.ceil(w * 2.2); for (let r = Math.max(0, Math.floor(y - n)); r <= Math.min(R - 1, y + n); r++) for (let c = Math.max(0, Math.floor(x - n)); c <= Math.min(C - 1, x + n); c++) { const a = c - x, b = r - y, q = Math.hypot(a, b), g = Math.exp(-q * q / w / w), i = r * C + c; if (q > .2) { f.ox.to[i] += a / q * g * out; f.oy.to[i] += b / q * g * out } f.up.to[i] += g * lift } }
      for (const p of f.pack) { p.v = Math.min(44, p.v + 160 * dt); p.d += p.v * dt; const [x, y, a] = along(p.way, p.d), b = cloth((x + .5) * CW, (y + .5) * CH); shove(x, y, 1.75, 12, .55); f.light.pour(b[0], b[1], .07, { r: 24, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, bump: .1 }) } f.pack = f.pack.filter(p => p.d < p.way[p.way.length - 1][2])
      for (const F of f.falls) { if (F.stage === 2) { F.vy += 2500 * dt; F.x += F.vx * dt; F.y += F.vy * dt; F.a += F.w * dt } if (F.stage > 1 && F.stage < 5) shove(F.k - f.pos[F.r], F.r, 1.5, F.stage === 4 ? 2.5 : -8, F.stage === 4 ? .05 : -.12) }
      if (f.ping) { const P = f.ping, G = f.ringed; G.fill(0); P.t += dt; const ring = (x, y, t, a) => { const q = t * W.speed; if (q < 0 || q > 620) return; const s = a * (1 - q / 620) ** .6; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const X = (c + .5) * CW - x, Y = (r + .5) * CH - y, l = Math.hypot(X, Y), z = (l - q) / 24; if (z > 2.2 || z < -4.6) continue; const g = Math.exp(-z * z) * s, b = Math.exp(-((z + 1.9) ** 2)) * s, i = r * C + c; G[i] += g * 1.1 - b * 2; f.ox.to[i] += X / (l + 1) * g * 14; f.oy.to[i] += Y / (l + 1) * g * 14 } }; ring(P.x, P.y, P.t, .8); ring(MOUSE.x, MOUSE.y, P.t - P.D / W.speed, 1) } else if (f.dirty === 0) f.ringed.fill(0)
      if (L.lost > f.lost) { for (let n = Math.min(3, L.lost - f.lost); n-- > 0;) f.def.lose(f); f.lostAt = f.t } f.lost = L.lost
      // the number: four small drums, five times a second at most
      f.beat += dt; if (f.beat > .25 && (!rate || !f.val || Math.abs(rate - f.val) > 1 + f.val * .03)) { f.beat = 0; f.val = rate; const s = String(Math.min(9999, Math.round(f.val))); f.len.to = s.length; for (let i = 0; i < 4; i++) { const n = i < s.length ? +s[s.length - 1 - i] : 0, D = f.drum[i]; D.to += Math.round(W.wrap(n - D.to, 10)); f.show.to[i] = i < s.length ? 1 : 0 } }
      const line = f.t - f.lostAt < 2.6 || !go && L.lost ? L.lost + ' lost' : 'per second'; if (line !== f.line) { f.old = f.line; f.line = line; f.word.jump(0); f.word.to = 1 }
      const q = Math.floor(f.t % 1 * 100); for (let i = f.slot; i !== q;) { i = (i + 1) % 100; f.slots[i] = go ? Math.max(.12, clamp(rate / 1000) ** .4) * (.75 + .25 * W.hash(i + f.t * 10 | 0)) : 0 } f.slot = q
    },
    draw(f, g) {
      const by = new Map(), path = (c, e) => { const q = c + Math.round(clamp(e) * 24); let b = by.get(q); if (!b) by.set(q, b = { p: new Path2D(), c, e: Math.round(clamp(e) * 24) / 24 }); return b.p }, hx = 5 * f.win.x - .5, hy = 4 * f.win.x - .5, A = (CW - 3) / 2, B = (CH - 3) / 2, S = f.t * .85
      for (let r = 0; r < R; r++) {
        const base = Math.floor(f.pos[r]), st = W.stretch(f.vel[r] * CW, 1.1)
        for (let k = base; k <= base + C; k++) {
          const x = k - f.pos[r]; if (x > C - .4) continue; let s = f.win.x < .02 ? 1 : smooth(-.5, .5, Math.max(Math.abs(x - 11) - hx, Math.abs(r - MID) - hy)); if (s < .03) continue
          let c = 'bone', gone = false; for (const F of f.falls) if (F.r === r && F.k === k) { if (F.stage > 1 || F.stage === 1) gone = true; else c = 'limit' } if (gone) continue
          const j = clamp(Math.floor(x), 0, C - 1), m = Math.min(C - 1, j + 1), t = clamp(x - j), i = r * C + j, o = r * C + m, up = mix(f.up.x[i], f.up.x[o], t) + mix(f.ringed[i], f.ringed[o], t), v = f.fill[at(r, k)], act = mix(f.act[j], f.act[m], t), lit = v > .5
          if (!lit) c = 'dim'; s *= lit ? .55 + .45 * (2 * v - 1) : mix(1, .62, act) * (.6 + .4 * (1 - 2 * v)); s *= 1 + up * .34 - f.calm * .085 * (.5 + .5 * Math.sin(S + x * .42 + Math.sin(r * .34 + S * .3) * .8)); s = clamp(s, .02, 1.6)
          const hot = lit ? act * (.08 + .5 * Math.exp((x - C) / 4.5)) + clamp(up) * .5 : clamp(up) * .3
          quad(path(c, hot), (x + .5) * CW + mix(f.ox.x[i], f.ox.x[o], t), (r + .5) * CH + mix(f.oy.x[i], f.oy.x[o], t) + mix(f.wy[j], f.wy[m], t) * 11, Math.min(CW / 2 - .35, A * s * st[0]), Math.min(CH / 2 - .35, B * s * st[1]))
        }
      }
      for (const b of by.values()) g.paint(b.p, b)
      for (const p of f.pack) for (let n = 3; n >= 0; n--) { const d = p.d - n * 1.15; if (d < 0) continue; const [x, y, a] = along(p.way, d), P = new Path2D(), s = [1.32, .8, .55, .34][n]; quad(P, (x + .5) * CW, (y + .5) * CH, A * s * (n ? 1.2 : 1.5), B * s * (n ? .9 : .86), a); g.paint(P, { c: 'bone', e: [1, .7, .5, .3][n], a: [1, .8, .55, .35][n] }) }
      for (const F of f.falls) {
        const x = (F.k - f.pos[F.r] + .5) * CW, y = (F.r + .5) * CH; if (F.stage === 1) { const P = new Path2D(), s = F.s.x * 1.12; quad(P, x, y, A * s, B * s, F.rot.x); g.paint(P, { c: 'limit' }) }
        if (F.stage === 2) { const z = 1.2 + clamp((F.y - y + 40) / 300) * .5, v = W.stretch(F.vy, .8); g.put({ x: F.x, y: F.y, sx: v[1], sy: v[0] }, () => g.die(F.x - A * z, F.y - B * z, 2 * A * z, 2 * B * z, { c: 'limit', r: 4, rot: F.a })) }
        if (F.stage > 3) { const P = new Path2D(), s = Math.max(.02, F.s.x); quad(P, x, y, A * s, B * s); g.paint(P, { c: 'bone', e: F.stage === 4 ? .25 : .1 }); if (F.saw >= 0) { const u = F.saw * 4, w = Math.floor(u) % 4, t = u - Math.floor(u), k = [[-1 + 2 * t, -1], [1, -1 + 2 * t], [1 - 2 * t, 1], [-1, 1 - 2 * t]][w]; g.dot(x + k[0] * (A + 2), y + k[1] * (B + 2), 4.5, { e: 1, bend: 'cloth' }) } }
      }
      if (f.near.x < .02) return; const n = f.near.x, z = f.swap.x, face = (q, from, fn) => { if (q < .03) return; g.put({ y: 208, sx: mix(from, 1, q), a: clamp(q) }, () => g.soft((1 - clamp(q)) * 7, fn)) }
      face(n * clamp(1 - z * 2.1), .72, () => { // the rate, one drum for each digit
        const L = f.len.x; for (let i = 0; i < 4; i++) { const a = clamp(f.show.x[i]); if (a < .03) continue; const D = f.drum[i], x = 251 + (L / 2 - i - .5) * SLOT, lo = Math.floor(D.x), t = D.x - lo; for (const [m, o] of [[lo, t], [lo + 1, t - 1]]) { const q = Math.cos(o * Math.PI / 2); if (q > .08) g.text(String(((m % 10) + 10) % 10), x, 212 + Math.sin(o * Math.PI / 2) * 30 - (1 - q) * 22, 68, { bold: true, a: a * q ** 3, sy: q }) } }
        const w = f.word.x, u = smooth(.35, .9, w); if (w < .4) g.text(f.old, 251, 257 + w * 26, 38, { c: 'ash', a: 1 - w / .4, w: 210, sy: 1 - w }); else g.text(f.line, 251, 257 - (1 - w) * 16, 38, { c: 'ash', a: u, w: 210, sy: .6 + .4 * w })
      })
      face(clamp(z * 2 - 1) * (z > 1 ? z : 1), 1.4, () => { g.text(f.ms, 251, 212, 64, { bold: true, e: .3 * clamp(1.2 - z) }); g.text('there and back', 251, 256, 32, { c: 'ash', w: 214 }) })
    },
    // one layer down: this very second as a bar round the rim, one hundred slots of ten milliseconds, and the radio
    below(f, g) {
      const k = f.depth, now = f.t % 1 * 100; g.bars(100, i => { const on = smooth(0, .35, k * 1.5 - Math.abs(W.wrap(i / 100 - .25)) * 1.6), age = ((now - i) % 100 + 100) % 100 / 100, v = f.slots[i]; return { len: (6 + 48 * v) * on, c: age < .34 ? 'bone' : age < .7 ? 'ash' : 'dim', e: Math.max(0, .7 - age * 9) } }, { gap: 3.4 })
      g.text('UWB', 251, 224, 92, { bold: true, sx: .9 + .1 * k }); g.text('Channel 9', 251, 276, 38, { c: 'ash' })
    },
  })
})()
