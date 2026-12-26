// Start. The glass is a wafer that wakes up, about three seconds:
// 1 one die at the cable gets warm, 2 power runs up through the dies as a shock, 3 the radio at the top calls for the mouse in rings,
// 4 the mouse answers from the right, 5 where both waves have met two slits stay lit, 6 they pull all light into themselves, 7 open, blink, look at the mouse, 8 dive into the clock.
// Everything runs on its own clock (f.show). A touch, a click or the wheel makes this clock faster, so it is hurried and never cut.
(() => {
  const W = WAFER, GW = W.W, GH = W.H, CX = GW / 2, CY = GH / 2, COLS = 23, ROWS = 19, N = COLS * ROWS, HALF = 61, BEAT = W.beat
  const { clamp, mix, smooth, hash, wrap } = W, S = W.source, T = { warm: .06, power: .3, radio: 1.08, answer: 1.42, pull: 2.02, open: 2.3, blink: 2.66, look: 2.84, go: 3.3 }
  const POWER = 700, CALL = 640, ANSWER = 820, POP = { k: 520, z: .36 }, SHUT = { k: 2600, z: .74 }, EYE = [48, 150], LINE = [74, 11]
  const eyeX = s => CX + s * HALF

  // ---------- the wafer: every die is laid out once, bent over the glass, and later only moved, sized and stretched on the screen
  let DIES = null
  const lay = () => {
    const bend = W.drape(1.32), w = GW / COLS, h = GH / ROWS, a = (w - 3) / 2, b = (h - 3) / 2, r = 4, P = [[-a, -b + r], [-a, -b], [-a + r, -b], [a - r, -b], [a, -b], [a, -b + r], [a, b - r], [a, b], [a - r, b], [-a + r, b], [-a, b], [-a, b - r]]
    return DIES = Array.from({ length: N }, (_, i) => {
      const c = i % COLS, q = (i / COLS) | 0, mx = (c + .5) * w, my = (q + .5) * h, [x, y] = bend(mx, my), p = new Float32Array(24); P.forEach((v, j) => { const s = bend(mx + v[0], my + v[1]); p[j * 2] = s[0] - x; p[j * 2 + 1] = s[1] - y })
      const s = x < CX ? -1 : 1, ex = eyeX(s), away = Math.hypot(x - ex, y - CY), home = Math.hypot(x - S.cable.x, y - S.cable.y), top = Math.hypot(x - S.radio.x, y - S.radio.y), right = Math.hypot(x - S.mouse.x, y - S.mouse.y)
      return { x, y, p, s, away, home, top, right, eye: Math.abs(x - ex) < 28 && Math.abs(y - CY) < 80, h1: hash(i), h2: hash(i + 500), h3: hash(i + 900) }
    })
  }
  // the dies as springs: lift (towards you), slip (px along the way of the shock), size
  class Sheet {
    constructor() { this.lift = new Float32Array(N); this.lv = new Float32Array(N); this.slip = new Float32Array(N); this.sv = new Float32Array(N); this.size = new Float32Array(N); this.zv = new Float32Array(N); this.to = new Float32Array(N); this.dx = new Float32Array(N); this.dy = new Float32Array(N).fill(-1); this.waves = [] }
    clear() { for (const a of [this.lift, this.lv, this.slip, this.sv, this.size, this.zv, this.to]) a.fill(0); this.waves.length = 0 }
    // a shock runs out from x, y. push in px per second, fade = px until it has lost most of its force
    shock(x, y, speed, push, fade = 400) { if (!W.reduced()) this.waves.push({ x, y, speed, push, fade, r: 0 }) }
    step(dt) {
      for (const w of this.waves) { const r0 = w.r; w.r += w.speed * dt; for (let i = 0; i < N; i++) { const d = DIES[i], X = d.x - w.x, Y = d.y - w.y, r = Math.hypot(X, Y); if (r < r0 || r >= w.r) continue; const p = w.push * Math.exp(-r / w.fade), l = r || 1; this.dx[i] = X / l; this.dy[i] = Y / l; this.slip[i] = 0; this.sv[i] = p; this.lv[i] += p * .032 } } this.waves = this.waves.filter(w => w.r < 640)
      for (let m = Math.ceil(dt * 240), h = dt / m; m-- > 0;) for (let i = 0; i < N; i++) {
        this.lv[i] += (-420 * this.lift[i] - 18 * this.lv[i]) * h; this.lift[i] += this.lv[i] * h; this.sv[i] += (-420 * this.slip[i] - 20 * this.sv[i]) * h; this.slip[i] += this.sv[i] * h; this.zv[i] += (420 * (this.to[i] - this.size[i]) - 23 * this.zv[i]) * h; this.size[i] += this.zv[i] * h
      }
    }
  }
  const layer = (g, path, c, e, a) => { const k = g.alpha * a; g.c.globalAlpha = k; g.c.fillStyle = W.color[c]; g.c.fill(path); g.a.globalAlpha = k; g.a.fillStyle = `rgb(${e * 255 | 0} 0 0)`; g.a.fill(path) } // like g.paint, but dies that touch become one instead of a hole

  W.face({
    id: 'start', name: 'Start', film: { cols: 0 },
    init(f) {
      DIES || lay(); const q = f.show = new W.Score(); f.sheet = q.add(new Sheet()); f.rate = f.spring(1, 'sheet'); f.c = new Uint8Array(N); f.e = new Float32Array(N); f.was = new Uint8Array(N)
      f.eyes = [-1, 1].map(s => { const e = { s, x: q.spring(eyeX(s), 'die'), y: q.spring(CY, 'die'), w: q.spring(0, 'die'), h: q.spring(0, 'die'), st: q.spring(0, { k: 900, z: .32 }), W: 0, k: 1 }; e.warp = (x, y) => [e.x.x + x * e.k, e.y.x + y / e.k]; return e })
      f.rim = q.field(60, 0, 'die', { link: 260, ring: true }); f.heat = new Float32Array(60); f.T = 0
    },
    enter(f) {
      f.stay = !!f.stay; f.T = 0; f.done = false; f.leaving = false; f.rate.jump(W.reduced() ? 1.7 : 1); f.sheet.clear(); f.c.fill(0); f.e.fill(0); f.was.fill(0); f.rim.jump(0); f.heat.fill(0); f.show.list.length = 0
      for (const e of f.eyes) { e.x.jump(eyeX(e.s)); e.y.jump(CY); e.w.tune('die').jump(0); e.h.tune('die').jump(0); e.st.jump(0) } const F = f.light.film; F.ribbons = .1; F.reach = 12
      const L = f.light, [left, right] = f.eyes, till = t => () => f.T >= t
      f.show.run(function* () {
        yield till(T.warm); L.pour(251, 404, .5, { r: 26, hue: .04 }); f.sheet.to[N - 12] = 1; f.sheet.to[N - 12 - COLS] = .8; yield BEAT * 2; L.pour(251, 396, .5, { r: 30 }) // 1 warm
        yield till(T.power); L.ripple(251, 402, 1.8, { r: 34, amount: .8 }); f.sheet.shock(251, 410, POWER, 330, 520) // 2 power
        yield till(T.radio); L.pour(251, 6, .8, { r: 40, vy: 500 }); L.run(0, .11, .34, { amount: .5 }); L.run(0, -.11, .34, { amount: .5 }) // 3 the radio calls, three times
        for (let i = 0; i < 3; i++) { f.sheet.shock(251, -6, CALL, 150 - i * 40, 260); L.ripple(251, 14, .8 - i * .2, { r: 30, amount: .2 }); yield till(T.radio + (i + 1) * .15) }
        yield till(T.answer); L.pour(498, 205, 1, { r: 46, vx: -1100, bump: 1.6 }); L.run(.25, .12, .32, { amount: .6 }); L.run(.25, .38, .32, { amount: .6 }); f.sheet.shock(508, 205, ANSWER, 380, 420) // 4 the mouse answers
        yield till(T.pull); for (const e of [right, left]) { e.w.to = 34; e.h.to = 34; L.pour(e.x.x, CY, .5, { r: 60 }); yield BEAT * .7 } // 6 pull
        yield till(T.open - .1); for (const e of f.eyes) { e.w.to = LINE[0]; e.h.to = LINE[1]; e.h.tune('key'); e.w.tune('key') }
        for (const e of [right, left]) { yield till(T.open + (e.s < 0 ? .07 : 0)); e.w.tune(POP).to = EYE[0]; e.h.tune(POP).to = EYE[1]; L.ripple(e.x.x, CY, .9, { r: 40, amount: .3 }) } // 7 open
        yield till(T.blink); for (const e of f.eyes) { e.w.tune(SHUT).to = 62; e.h.tune(SHUT).to = 13 } yield .085; for (const e of f.eyes) { e.w.tune('die').to = EYE[0]; e.h.tune('die').to = EYE[1] }
        yield till(T.look); for (const e of [right, left]) { e.x.tune(e.s > 0 ? { k: 980, z: .6 } : { k: 520, z: .62 }).to = eyeX(e.s) + 48 } L.run(.25, .15, .3, { amount: .35, r: 22 }); L.run(.25, .35, .3, { amount: .35, r: 22 })
        yield till(T.look + .3); if (f.stay) { f.done = true; return } L.run(.25, .5, .26, { amount: .7, r: 30, ease: 'even' }); yield BEAT; for (const e of f.eyes) { e.x.tune('die').to = eyeX(e.s) + 14; e.y.tune('die').to = CY + 30; e.h.tune('die').to = 132; e.w.tune('die').to = 52 } // 8 light runs down to the cable, the eyes follow it, and the clock comes up from there
        yield till(T.go); f.done = true; if (f.dongle.cur === f) f.dongle.go('time', { via: 'rise' })
      }, 'show')
    },
    leave(f) { f.leaving = true; const g = f.dongle.g; if (g?.mode === 'drag') g.mode = 'held'; /* a finger that still drags here must not drag in the next face */ for (const e of f.eyes) { e.w.tune('die').to = 84; e.h.tune('die').to = 6 } },
    hurry(f) { if (!f.done) f.rate.to = 3.4 },
    // a finger, a click or the wheel hurry it up. The finger also hits the wafer where it lands
    press(f, x, y) { f.def.hurry(f); f.sheet.shock(x, y, 800, 240, 150) },
    tap(f) { if (f.done && f.stay) f.show.run(function* () { for (const e of f.eyes) { e.w.tune(SHUT).to = 62; e.h.tune(SHUT).to = 13 } yield .09; for (const e of f.eyes) { e.w.tune('die').to = EYE[0]; e.h.tune('die').to = EYE[1] } }, 'blink') },
    grab() { return true }, drag(f, x, y, dx, dy) { if (Math.hypot(dx, dy) > 9) f.sheet.shock(x, y, 800, 70, 60) }, dragEnd() { },
    click(f, right, down) { if (down) f.def.hurry(f) }, wheel(f) { f.def.hurry(f) },

    tick(f, dt) {
      const go = dt * f.rate.x, t0 = f.T, t = f.T += go, Q = f.sheet, L = f.light, calm = W.reduced(); f.show.step(go)
      // the film grows with the power: thin and grey first, then through all its colours
      if (L.goal && f.dongle.cur === f) { const p = smooth(T.power, T.power + 1, t); L.goal.ribbons = mix(.1, 1.7, p); L.goal.reach = mix(12, 70, p); L.goal.swirl = mix(4, 20, p) }
      // light rides on the front of the shock. A second line behind it takes the light away again, so the film runs through its colours in one band and leaves the dies clean
      const band = (x, y, r, way, half, n, amount, hue, v) => { for (let k = 0; k < 2; k++) { const R = k ? r - 105 : r + 12, m = k ? n - 2 : n, wide = Math.asin(Math.min(.99, half / R)), rad = Math.max(k ? 48 : 36, wide * 2 * R / m * .78), u = (k ? -.62 : 1) * go * 60 * (k ? 48 : 36) / rad; if (R > 0) for (let i = 0; i < m; i++) { const a = way + (((i + .5) / m) * 2 - 1) * wide, c = Math.cos(a), s = Math.sin(a), X = x + c * R, Y = y + s * R; if (W.edge(X, Y) > -6) L.pour(X, Y, amount * u * calmer, { r: rad, vx: k ? 0 : c * v, vy: k ? 0 : s * v, hue: hue * u }) } } }, PI = Math.PI
      const calmer = (calm ? .35 : 1) / Math.sqrt(Math.max(1, f.rate.x)); let r = (t - T.power) * POWER; if (r > 0 && r < 620) band(251, 410, r, -PI / 2, 262, 9, .05, .045, 120); r = (t - T.answer) * ANSWER; if (r > 0 && r < 560) band(508, 205, r, PI, 214, 8, .055, .05, 140)
      // what each die is told: 0 dark, 1 unlit, 2 ash, 3 lit
      for (let i = 0; i < N; i++) {
        const d = DIES[i]; let c = 0, e = 0; const a = t - T.power - d.home / POWER - d.h1 * .05
        if (a > 0) {
          c = 1; if (calm) c = a > .15 && a < .7 ? 2 : 1; else { const s1 = .05 + .1 * d.h2, s3 = .19 + .2 * d.h3; if (a > s1) c = a < s1 + .05 || d.h1 > .45 || a > s1 + .1 ? 2 : 1; if (a > s3) { c = 3; e = .4 * Math.exp(-(a - s3) / .09) } const out = .44 + .12 * d.h1; if (a > out) c = a > out + .05 + .08 * d.h2 ? 1 : 2 }
          for (let k = 0; k < 3; k++) { const q = (t - T.radio - k * .15) * CALL - d.top; if (q > 0 && q < 46 && d.top < 440 - k * 80) { const v = q < 29 ? 3 - (k > 1 || d.top > 280 - k * 60 + d.h1 * 60) : q < 40 ? 2 : 1; if (v > c) c = v; if (v === 3) e = Math.max(e, .2) } } // rings that look for the mouse
          const b = (t - T.answer) * ANSWER - d.right; if (b > 0) { if (b < 62) { const v = b < 30 ? 3 : b < 46 || d.h1 > .5 ? 2 : 1; if (v > c) c = v; if (v === 3) e = Math.max(e, .45 * (1 - b / 62)) } if (d.eye) { c = 3; e = Math.max(e, .3 * Math.exp(-b / 160)) } else if (b > 30 && d.away < 96 && d.h3 > .62) c = Math.max(c, 2) } // the answer. Both waves have been here: two slits stay lit
        } else if (i === N - 12 || i === N - 12 - COLS) { const w = smooth(T.warm, T.power, t); c = w > .75 ? 3 : w > .3 ? 2 : w > .02 ? 1 : 0; e = w * .7 }
        if (c && !f.was[i]) { f.was[i] = 1; Q.to[i] = 1; if (a > 0) Q.zv[i] += 6 } f.c[i] = c; f.e[i] = Math.max(e, clamp(Q.lift[i] * .5, 0, .35) * (c > 1))
      }
      // the eyes: stretch along their way, and take in every die that arrives
      for (const e of f.eyes) { e.st.to = clamp(Math.abs(e.x.v) / 2600 * .8, 0, .36); e.k = clamp(1 + e.st.x, .78, 1.5) }
      if (t0 < T.pull + .3 && t > T.pull) for (const e of f.eyes) { e.w.kick(60 * go * 60 * .4); e.h.kick(-40 * go * 60 * .4) }
      const see = t > T.look && !f.leaving ? 1 : 0, u = f.stay ? S.mouse.u : mix(S.mouse.u, S.cable.u, smooth(T.look + .26, T.go, t)); for (let i = 0; i < 60; i++) { const v = see ? clamp(Math.round(7 - Math.max(0, Math.abs(wrap((i + .5) / 60 - u)) * 60 - 1.5) * .86), 0, 5) : 0; if (v > f.rim.to[i]) f.heat[i] = .3; f.rim.to[i] = v; f.heat[i] *= Math.exp(-dt / .38) }
    },

    draw(f, g) {
      const t = f.T, Q = f.sheet, by = new Map(), pull = t - T.pull
      if (pull < .6) for (let i = 0; i < N; i++) {
        const c = f.c[i]; if (!c) continue; const d = DIES[i]; let s = Q.size[i] * (1 + Q.lift[i] * .3), x = d.x, y = d.y, k = 1, l = 1, ux = Q.dx[i], uy = Q.dy[i], al = 1
        if (pull > 0) { // surface tension: near dies go first, all stretch towards their eye and are gone when they reach it
          const q = clamp((pull - (d.s < 0 ? .04 : 0) - d.away / 1500) / (.2 + .08 * d.h1)); if (q >= 1) continue; const go = q * q * (c > 1 ? 1 : .45), l0 = d.away || 1; ux = (eyeX(d.s) - d.x) / l0; uy = (CY - d.y) / l0; x += ux * d.away * go; y += uy * d.away * go; k = 1 + 1.5 * q * (1 - q) * Math.min(1, d.away / 60); s *= 1 - q ** (c > 1 ? 3 : 1.2); l = 1 / Math.sqrt(k)
        } else { const v = Q.sv[i]; x += ux * Q.slip[i]; y += uy * Q.slip[i]; k = clamp(1 - v / POWER, .5, 1.5); l = Math.min(1.06, 1 / Math.sqrt(k)) } // squeezed in front of the shock, stretched behind it
        if (s < .04) continue; const name = c === 3 ? 'bone' : c === 2 ? 'ash' : 'dim', e = Math.round(clamp(f.e[i]) * 12) / 12, key = name + e; let b = by.get(key); if (!b) by.set(key, b = { P: new Path2D(), name, e })
        const p = d.p, A = s * (k * ux * ux + l * uy * uy), B = s * (k - l) * ux * uy, D = s * (k * uy * uy + l * ux * ux), X = j => x + p[j * 2] * A + p[j * 2 + 1] * B, Y = j => y + p[j * 2] * B + p[j * 2 + 1] * D, P = b.P
        P.moveTo(X(0), Y(0)); P.quadraticCurveTo(X(1), Y(1), X(2), Y(2)); P.lineTo(X(3), Y(3)); P.quadraticCurveTo(X(4), Y(4), X(5), Y(5)); P.lineTo(X(6), Y(6)); P.quadraticCurveTo(X(7), Y(7), X(8), Y(8)); P.lineTo(X(9), Y(9)); P.quadraticCurveTo(X(10), Y(10), X(11), Y(11))
      }
      for (const b of by.values()) layer(g, b.P, b.name, b.e, 1)
      if (pull > 0) for (const e of f.eyes) { const w = Math.max(0, e.w.x), h = Math.max(0, e.h.x); if (w < 1 || h < 1) continue; const r = Math.min(w, h) / 2; g.poly([[[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]]], { bend: e.warp, step: 20, e: .3 * (1 - smooth(.1, .5, pull)) }) }
      if (t > T.look) g.ring(60, i => { const v = f.rim.x[i]; return v < .12 ? null : { rows: Math.min(5, v), e: f.heat[i] } })
    },
  })
})()
