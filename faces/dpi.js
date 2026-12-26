// DPI. The rim is a ruler of 64 columns, 50 dpi each, once round is 3200. The orange column is where the wheel is.
// Sources: the wheel of the mouse turns the ruler, a finger sends the lit stage to another place, the mouse itself drives a light round the rim, as far as the dpi says.
(() => {
  const W = window.WAFER, { C0, clamp, mix, smooth } = W, B = W.beat, P = W.set.Row, COL = 64, STEP = 50, MIN = 100, MAX = 6400, SY = 264, SH = 92, SW = 91
  const X = i => C0 + i * 101, mid = i => X(i) + SW / 2, one = x => Math.abs(x - 1) < 8e-4 ? 1 : x, next = f => { const t = f.t; return () => f.t > t }, str = v => String(v).padStart(4, ' ')
  const uOf = v => (v / STEP - .5) / COL, wrap = i => ((i % COL) + COL) % COL
  // reduced motion: no floods, and every shock only a third as strong
  const quiet = W.reduced(), less = quiet ? .33 : 1, flood = (f, a, o) => { if (!quiet) f.light.flood(a, o) }, calmer = s => { if (quiet) { const { kick, poke } = s; s.kick = (i, v) => kick.call(s, i, v * less); if (poke) s.poke = (u, v, w) => poke.call(s, u, v * less, w) } return s }
  // ---------- the digits. A place that is not used is a die that is neither cut nor lit
  const show = (f, how) => { const s = str(f.dev.dpi); if (s === f.str) return; f.str = s; for (let i = 0; i < 4; i++) { const n = f.num[i]; f.lit[i].to = s[i] === ' ' ? 0 : 1; if (s[i] !== n.want) how === 'jump' ? n.jump(s[i]) : n.set(s[i], { fast: how === 'fast' }) } }
  const settle = f => { f.stop('jump'); f.lamp.on = false; f.at = f.dev.stages.indexOf(f.dev.dpi); f.fill.forEach((s, i) => s.to = i === f.at ? 1 : 0) } // the row as the data says, from wherever it is
  const knock = (f, i, dir, v) => { for (let k = 0; k < 4; k++) if (k !== i) { const s = Math.sign(k - i), d = Math.abs(k - i); f.run(function* () { yield (d - 1) * 101 / W.speed; f.side[k].kick(s * v * (s === dir ? 1.25 : .7) / d); f.sq[k].kick(-v / 120 / d) }) } } // a landing pushes the neighbours aside, the near ones first
  function* trail(f, u0, u1, dur, e = .9, kick = 170) { const t0 = f.t; let a = 0; for (; ;) { const q = Math.min(1, (f.t - t0) / dur), n = Math.abs(u1 - u0) * COL, s = Math.sign(u1 - u0); for (let k = Math.ceil(a); k < (1 - (1 - q) ** 2.2) * n; k++) { const i = wrap(Math.floor(u0 * COL + k * s)); f.glow[i] = Math.max(f.glow[i], e); f.bead.kick(i, kick) } a = Math.max(a, (1 - (1 - q) ** 2.2) * n); if (q >= 1) return; yield next(f) } }
  // ---------- the drop: a head that goes ahead, a tail that holds on, and a neck between them that gets thinner until it breaks
  const shape = m => {
    const cy = SY + SH / 2, gap = m.x.x - m.t.x, a = Math.abs(gap), e = clamp(a / 64), dir = Math.sign(gap) || 1; if (a < .4) return [[[m.x.x - SW / 2, SY, 14], [m.x.x + SW / 2, SY, 14], [m.x.x + SW / 2, SY + SH, 14], [m.x.x - SW / 2, SY + SH, 14]]]
    const fast = W.clamp(Math.abs(m.x.v) / 3400, 0, .3), hw = mix(SW, 64, e) * (1 + fast) / 2, hh = mix(SH, 66, e) / (1 + fast * .8) / 2, tw = mix(SW, m.broken ? 22 : 30, e) / 2, th = mix(SH, m.broken ? 24 : 46, e) / 2, r = mix(14, 24, e)
    const wall = o => { const over = Math.max(C0 - o.x0, o.x1 - 448, 0); o.x0 = Math.max(C0, o.x0); o.x1 = Math.min(448, o.x1); o.h = Math.min(SH / 2 + 4, o.h * (1 + over / 80)); return o }, H = wall({ x0: m.x.x - hw, x1: m.x.x + hw, h: hh }), T = wall({ x0: m.t.x - tw, x1: m.t.x + tw, h: th }), [l, q] = dir > 0 ? [T, H] : [H, T], free = q.x0 - l.x1
    if (free <= 0) { const c = (l.x1 + q.x0) / 2, o = clamp(Math.min(q.x1 - c, c - l.x0) * .8, 2, 30); return [[[l.x0, cy - l.h, r], [c - o, cy - l.h, 34], [c + o, cy - q.h, 34], [q.x1, cy - q.h, r], [q.x1, cy + q.h, r], [c + o, cy + q.h, 34], [c - o, cy + l.h, 34], [l.x0, cy + l.h, r]]] }
    if (!m.broken) { const nk = Math.max(2.5, Math.min(l.h, q.h) * (1 - clamp(free / m.limit)) ** 1.5), c0 = l.x1 + free * .42, c1 = l.x1 + free * .58; return [[[l.x0, cy - l.h, r], [l.x1, cy - l.h, 26], [c0, cy - nk, 40], [c1, cy - nk, 40], [q.x0, cy - q.h, 26], [q.x1, cy - q.h, r], [q.x1, cy + q.h, r], [q.x0, cy + q.h, 26], [c1, cy + nk, 40], [c0, cy + nk, 40], [l.x1, cy + l.h, 26], [l.x0, cy + l.h, r]]] }
    const tip = Math.max(0, m.tip.x) // broken: both ends snap back, each with a tip for a moment
    return [[[l.x0, cy - l.h, r], [l.x1, cy - l.h, r], [l.x1 + tip, cy, 5], [l.x1, cy + l.h, r], [l.x0, cy + l.h, r]], [[q.x0, cy - q.h, r], [q.x1, cy - q.h, r], [q.x1, cy + q.h, r], [q.x0, cy + q.h, r], [q.x0 - tip, cy, 5]]]
  }

  W.face({
    id: 'dpi', name: 'DPI', film: { cols: COL },
    init(f) {
      f.num = P.map(() => f.add(new W.Numeral(' '))); f.lit = P.map(() => f.spring(1, 'die')); f.dx = P.map(() => f.spring(0, { k: 800, z: .42 })); f.pos = f.spring(32, 'wheel'); f.back = f.spring(0, { k: 900, z: .4 }); f.mark = f.spring(0, 'die'); f.hot = f.add(new W.Glow(.03, .35)); f.stopper = f.add(new W.Glow(.03, .3)); f.stopAt = 0
      f.bead = calmer(f.field(COL, 0, 'bead', { link: 1500, ring: true })); f.open = f.field(COL, 1, 'die'); f.glow = new Float32Array(COL); f.fill = P.map(() => f.spring(0, { k: 520, z: .6 })); f.side = P.map(() => f.spring(0, 'die')); f.sq = P.map(() => f.spring(1, 'die')); f.beam = P.map(() => f.add(new W.Glow(.03, .4)))
      f.lamp = { on: false, x: f.spring(0, 'die'), t: f.spring(0, 'die'), tip: f.spring(0, 'key'), broken: false, limit: 80 }; f.at = -1; f.last = -9; f.turning = false; f.way = 1; f.ru = .3; f.seen = -9; f.str = ''; f.cutting = 0
      f.num.forEach((n, i) => n.onland = () => { if (!n.fast) f.light.ripple(mid(i), 154, .6, { r: 44, amount: .16 }) }); f.def.sync(f)
    },
    sync(f) { f.str = ''; show(f, 'jump'); f.lit.forEach(s => s.jump(s.to)); settle(f); f.fill.forEach(s => s.jump(s.to)); f.pos.tune('wheel').jump(f.dev.dpi / STEP); f.open.jump(1); f.bead.jump(0); f.back.jump(0) },
    // 1 light comes from the mouse, the orange column runs from there to its place and the ruler lights up behind it. 2 the dies are cut from the mouse side. 3 the lit stage fills from the rim
    enter(f, via, dir = 1) {
      const soft = f.dev.t - f.seen < .12;['jump', 'in', 'cutin'].forEach(n => f.stop(n)); f.turning = false; if (soft) { flood(f, .35, { u: .25 }); f.bead.poke(.25, 260, .06); f.back.kick(-22 * dir); f.dx.forEach(s => s.kick(-260 * dir)); return }
      f.def.sync(f); const to = f.pos.x, at = f.at; f.pos.tune({ k: 120, z: .68 }).jump(16); f.open.jump(.3); f.fill.forEach(s => s.jump(0))
      f.run(function* () { flood(f, .5, { u: .25 }); f.hot.hit(1); const t0 = f.t; let a = 0, went = false; for (; ;) { const q = Math.min(1, (f.t - t0) / .55), d = (1 - (1 - q) ** 2) * 32; for (let k = Math.ceil(a); k < d; k++) for (const i of [wrap(16 + k), wrap(15 - k)]) { f.open.to[i] = 1; f.bead.kick(i, 150); f.glow[i] = Math.max(f.glow[i], .35) } a = d; if (q > .2 && !went) { went = true; f.pos.to = to } if (q > .6 && at >= 0) f.fill[at].to = 1; if (q >= 1) break; yield next(f) } yield () => Math.abs(f.pos.x - to) < .4; f.pos.tune('wheel'); f.bead.poke((to - .5) / COL, 300, .02) }, 'in')
      f.num.forEach(n => n.cut.jump(0)); f.run(function* () { yield B; for (let i = 3; i >= 0; i--) { const n = f.num[i], c = n.ch; n.ch = n.want = ''; n.set(c); n.sx.kick(1.1); n.sy.kick(1.1); yield B * 1.3 } }, 'cutin')
    },
    leave(f) { f.stop('in'); if (f.playing('jump')) { settle(f); show(f, 'jump') } f.pos.tune('wheel').to = f.dev.dpi / STEP },

    tick(f, dt) {
      const d = f.dev, L = f.light, here = f.dongle.cur === f; if (!here && !f.dongle.tr) { if (d.t - f.seen > .12) f.def.sync(f); f.seen = d.t }
      for (let i = 0; i < COL; i++) f.glow[i] *= Math.exp(-dt / .4)
      if (f.depth < .02) f.t0 = f.t
      if (!f.playing('jump') && !f.playing('in')) { if (f.at !== d.stages.indexOf(d.dpi)) settle(f); f.pos.to = d.dpi / STEP; if (!f.playing('cutin')) show(f, 'fast') }
      // the wheel stops: the value lands
      if (f.turning && f.t - f.last > .2) { f.turning = false; const u = uOf(d.dpi), p = W.rim(u, 28); f.num.forEach((n, i) => { n.sy.kick(-2.6); n.sx.kick(1.7) }); f.mark.kick(340); f.hot.hit(.7); f.bead.poke(u, 260, .018); L.ripple(p[0], p[1], 1.2, { r: 26, amount: .3 }) }
      const m = f.lamp; if (m.on && !m.broken && Math.abs(m.x.x - m.t.x) > m.limit + 47) { m.broken = true; m.tip.jump(34); m.tip.to = 0; m.t.v += Math.sign(m.x.x - m.t.x) * 260; const x = (m.x.x + m.t.x) / 2; L.pour(x, 310, .3, { r: 26 }) }
      // the mouse drives a light round the rim: the same hand movement goes further with more dpi
      const v = d.mouse; if (here && v.speed > 30) { const s = Math.sign(Math.abs(v.vx) > Math.abs(v.vy) ? v.vx : v.vy) || 1, du = clamp(v.speed * dt * d.dpi / 2.4e6, 0, .12), u0 = f.ru; f.ru = (f.ru + s * du + 1) % 1; const n = Math.max(1, Math.ceil(du * COL * 1.5)); for (let k = 1; k <= n; k++) { const u = u0 + s * du * k / n, i = wrap(Math.floor(u * COL)); if (f.glow[i] < .6) f.bead.kick(i, 330); f.glow[i] = 1 } const p = W.rim(f.ru, 24), q = W.rim(f.ru - s * .01, 24); L.pour(p[0], p[1], .07 + du * 2.4, { r: 26, vx: (p[0] - q[0]) * 14, vy: (p[1] - q[1]) * 14 }) }
    },
    // one detent, 50 dpi: 1 the ruler is pulled back under the orange column, 2 the orange column snaps forward, 3 the digits run and lean into the turn, 4 a stage it passes lights up. When the wheel stops, the value lands
    wheel(f, steps) {
      const d = f.dev, L = f.light, old = d.dpi, to = clamp(Math.round(old / STEP) * STEP + steps * STEP, MIN, MAX), dir = Math.sign(steps); if (f.playing('jump')) { settle(f); f.pos.tune('wheel') } f.stop('in'); f.open.aim(1); f.pos.tune('wheel'); f.way = dir
      if (to === old) { f.stopAt = wrap(Math.round(to / STEP) - 1 + dir); f.stopper.hit(1); f.pos.kick(dir * 26); f.back.kick(dir * 14); f.bead.poke(uOf(to), 260, .02); f.num.forEach(n => n.sx.kick(-.6)); return }
      const quick = f.t - f.last < .12; f.last = f.t; f.turning = true; d.dpi = to; f.pos.to = to / STEP; f.back.kick(-dir * Math.min(3, Math.abs(steps)) * 24); f.bead.poke(uOf(to) + dir * .012, 150, .022); f.hot.hit(.5)
      const p = W.rim(uOf(to), 26); L.pour(p[0], p[1], quick ? .12 : .22, { r: 22 }); if (f.playing('cutin')) { f.stop('cutin'); f.num.forEach(n => { n.cut.jump(1); n.jump(n.want || n.ch) }); f.str = '' } show(f, quick ? 'jump' : 'fast')
      for (let i = 0; i < 4; i++) f.run(function* () { yield (3 - i) * .012; f.dx[i].kick(less * dir * (quick ? 330 : 430)) })
      const s = d.stages, was = f.at; f.at = s.indexOf(to); s.forEach((v, i) => { const passed = v !== to && (v - old) * (v - to) < 0, on = v === to; if (on || passed) { const q = W.rim(W.rimOf(mid(i), 409), 26); L.pour(q[0], q[1], .5, { r: 30, vy: -260 }); f.beam[i].hit(.45); f.fill[i].to = 1; if (on) f.sq[i].kick(1.6); else f.run(function* () { yield B * 2; if (f.at !== i) f.fill[i].to = 0 }) } else if (i === was || f.fill[i].to) f.fill[i].to = 0 })
    },
    // a stage: 1 it gives under the finger, 2 the lit die leans back, 3 it leaves as a drop, a neck forms and breaks, 4 it lands and pushes its neighbours aside, 5 light runs round the rim to the new place on the ruler, 6 the orange column springs there, 7 the digits are cut anew from left to right
    jump(f, i) {
      const d = f.dev, L = f.light, m = f.lamp, to = d.stages[i], s = mid(i); L.pour(s, 310, .22, { r: 34 }); f.sq[i].kick(-2.4)
      if (d.dpi === to) { f.beam[i].hit(.35); knock(f, i, 1, 110); f.hot.hit(.6); f.mark.kick(220); return }
      d.dpi = to; f.turning = false; f.stop('in'); f.open.aim(1); const had = m.on || f.at >= 0; if (!m.on && f.at >= 0) { m.on = true; m.broken = false; m.x.jump(mid(f.at)); m.t.jump(mid(f.at)); f.fill[f.at].jump(0) } f.at = -1; if (!had) f.fill.forEach(q => q.to = 0)
      f.run(function* () {
        if (had) {
          const dir = Math.sign(s - m.x.x) || 1, way = Math.abs(s - m.x.x); m.limit = Math.min(64, way * .3); m.x.tune('die'); m.t.tune('die'); m.x.kick(-dir * 190); m.t.kick(-dir * 190); yield B * 1.5
          m.x.tune({ k: 190, z: .6 }); m.x.to = s; m.x.kick(dir * 420); const t0 = f.t, x0 = m.x.x, hang = Math.min(way * .86, 150); yield () => (m.x.x - x0) * dir > hang || f.t - t0 > .2; m.t.tune({ k: 260, z: .8 }); m.t.to = s
          yield () => (s - m.x.x) * dir < 12
          L.ripple(s, 310, 1.5, { r: 34, amount: .4 }); knock(f, i, dir, 230); f.beam[i].hit(.4); yield () => Math.abs(m.t.x - s) < 14 && Math.abs(m.x.x - s) < 14
          f.fill[i].jump(1); m.on = false; m.broken = false; f.sq[i].kick(dir * (m.t.v > 0 ? 1.2 : -1.2)); f.sq[i].kick(1.4)
        } else { f.fill[i].to = 1; f.beam[i].hit(.4); yield B * 3; knock(f, i, 1, 130) }
        f.at = i; const u0 = W.rimOf(s, 409), u1 = uOf(to), way = W.wrap(u1 - u0), t = .07 + Math.abs(way) * .34; f.bead.poke(u0, 330, .02); L.pour(s, 372, .4, { r: 28, vy: 420 }); L.run(u0, u0 + way, t, { amount: .8, r: 28 }); yield* trail(f, u0, u0 + way, t)
        f.hot.hit(1); f.pos.tune({ k: 150, z: .62 }); f.pos.to = to / STEP; yield () => (f.pos.to - f.pos.x) * Math.sign(f.pos.v || 1) < .6 || Math.abs(f.pos.v) < .5; f.bead.poke(u1, 420, .02); f.mark.kick(260); const p = W.rim(u1, 28); L.ripple(p[0], p[1], 1.6, { r: 28, amount: .4 })
        const z = str(to); f.str = z; for (let k = 0; k < 4; k++) { f.lit[k].to = z[k] === ' ' ? 0 : 1; if (f.num[k].want !== z[k]) { L.pour(mid(k), 70, .2, { r: 40, vy: 200 }); f.num[k].set(z[k]); f.num[k].sx.kick(.6); yield B * 1.4 } } yield B * 4; f.pos.tune('wheel')
      }, 'jump')
    },
    tap(f, x, y) { if (y > 258) { f.def.jump(f, clamp(Math.floor((x - C0 + 5) / 101), 0, 3)); return } f.num.forEach((n, i) => { const e = Math.hypot(x - mid(i), y - 154), k = Math.exp(-e / 120) * 4; f.run(function* () { yield e / W.speed; n.sx.kick(k); n.sy.kick(-k) }) }); f.bead.poke(W.rimOf(x, y), 300, .05) },

    draw(f, g) {
      const pos = f.pos.x - 1, lap = pos >= COL - .5, p = lap ? pos - COL : pos, wide = 1 + Math.min(3.5, Math.max(0, Math.abs(f.pos.v) - 12) * .014), back = f.back.x
      g.ring(COL, i => { const d = i + back - p, w = (d % COL + COL * 1.5) % COL - COL / 2; if (Math.abs(w) < .5 * wide - .22) return null; const major = i % 8 === 7, on = lap || i < p, far = lap && i < p; return { c: f.stopper.x > .06 && i === f.stopAt ? 'limit' : on ? 'bone' : 'dim', rows: (major ? 5 : 4) * f.open.x[i], push: f.bead.x[i], grow: far ? 6 : 0, e: Math.max(f.glow[i], i === f.stopAt ? f.stopper.x * .8 : 0) } }, { shift: Math.abs(back) < 2e-3 ? 0 : back })
      const i0 = Math.floor(p + 1e-4), sh = p - i0, iw = wrap(i0); g.ring(COL, i => i === iw ? { c: 'melt', rows: 5, push: f.bead.x[iw] + f.mark.x, grow: Math.max(0, f.mark.x), wide, e: f.hot.x * .8 } : null, { shift: Math.abs(sh) < 2e-3 ? 0 : sh })
      f.num.forEach((n, i) => {
        const q = P[i], dx = 9 * Math.tanh(f.dx[i].x / 9), s = Math.min(.1, Math.abs(f.dx[i].v) / 3600), sx = one(n.sx.x * (1 + s)), sy = one(n.sy.x * (1 - s)), l = clamp(f.lit[i].x), o = { cut: n.cut.x }
        const paint = () => { if (l < 1) g.digit(n.ch, q, { ...o, c: 'dim' }); if (l > 0) g.digit(n.ch, q, { ...o, c: 'bone', a: l, e: n.glow.x, spark: n.state === 'saw' ? Math.sin(Math.PI * n.cut.t) ** .6 * (n.fast ? .5 : 1) : 0 }) }
        if (sx === 1 && sy === 1 && Math.abs(dx) < .03) paint(); else g.put({ x: q[0] + q[2] / 2, y: q[1] + q[3] / 2, dx, sx, sy }, paint)
      })
      const label = (i, c) => g.text(String(f.dev.stages[i]), mid(i) + (i === 0 ? 4 : i === 3 ? -1 : 0), 321, 31, { bold: true, c })
      for (let i = 0; i < 4; i++) {
        const sx = one(f.sq[i].x), dx = Math.abs(f.side[i].x) < .03 ? 0 : f.side[i].x, fl = f.fill[i].x, paint = () => {
          if (fl < .995) { g.die(X(i), SY, SW, SH, { c: 'dim', bend: 'core', r: 14, e: f.beam[i].x * .4 }); label(i, 'bone') } if (fl < .03) return
          const h = fl > .995 && fl < 1.004 ? SH : Math.min(SH * fl, SH + 5), y = SY + SH - h, r = Math.min(14, h / 2), q = new Path2D(), L = [[[X(i), y, r], [X(i) + SW, y, r], [X(i) + SW, SY + SH, 14], [X(i), SY + SH, 14]]]; g.trace(q, L, mid(i), y + h / 2, { bend: 'core' }); g.paint(q, { c: 'bone', e: f.beam[i].x }); g.clip(q, () => label(i, 'black'))
        }
        if (sx === 1 && !dx) paint(); else g.put({ x: mid(i), y: SY + SH / 2, dx, sx, sy: 1 / sx }, paint)
      }
      if (f.lamp.on) { const s = shape(f.lamp), q = new Path2D(); g.trace(q, s, 0, 0, { bend: 'core', step: 14 }); g.paint(q, { c: 'bone', e: .2 }); g.clip(q, () => { for (let i = 0; i < 4; i++) label(i, 'black') }) }
    },
    // one layer below: a centimetre in its real size, and how far the pointer goes for it. Hand and pointer move at the same time, the way is as long as on a screen with the same pixels
    below(f, g) {
      const k = f.depth, at = (a, b) => smooth(a, b, k), rise = q => (1 - q) * 26, cm = Math.hypot(W.W, W.H) / 1.96 / 2.54, px = Math.round(f.dev.dpi / 2.54), s = String(px), t = ((f.t - (f.t0 || 0)) % 3.4) / 3.4, go = smooth(.12, .5, t) * (1 - smooth(.82, .95, t)), a = at(.2, .6), b = at(.3, .75), c = at(.5, 1), x0 = 251 - cm / 2
      g.text('1 cm on the pad', 251, 104 + rise(a), 38, { a, c: 'ash' }); g.die(x0 - 10, 130 + rise(a), cm + 20, 26, { c: 'dim', r: 13, a }); g.die(x0 - 10, 130 + rise(a), 20 + cm * go, 26, { r: 13, a, e: .1 })
      const w = s.length > 3 ? 70 : 78, n = s.length * (w + 7) + 62, l = 251 - n / 2; for (let i = 0; i < s.length; i++) g.digit(s[i], [l + i * (w + 7), 176 + rise(b), w, 100, 8, 13, null], { cut: smooth(.4 + i * .08, .94 + i * .02, k), a: b }); g.text('px', l + n, 276 + rise(b), 44, { align: 'right', bold: true, a: b }); g.text('on the screen', 251, 332 + rise(c), 38, { c: 'ash', a: c })
      const len = px / W.LEN * COL, head = len * go; g.ring(COL, i => { const j = wrap(i - 16), on = head > j ? Math.min(1, head - j) : 0, two = head - COL > j, open = smooth(0, .3, k * 1.6 - j / COL), tip = Math.abs(head - j - .5) < 1.5 && go > .01 && go < .995; return { c: on > .5 ? 'bone' : 'dim', rows: 3 + (on > .5 ? 2 : 0), push: (1 - open) * -26 + (tip ? 5 : 0), grow: two ? 7 : 0, a: open, e: tip ? .8 : 0 } })
    },
  })
})()
