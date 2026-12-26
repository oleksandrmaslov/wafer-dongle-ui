// Strike. The mouse itself: its battery is a liquid inside its own number, the rim is the last minute of the radio link.
// Sources: the mouse (right) makes the liquid slosh and sends drops, the cable (bottom) brings the charge, a finger lifts or lowers the level.
(() => {
  const W = window.WAFER, { C0, clamp, mix, smooth, hash } = W, B = W.beat, N = 64, P = W.set, TAU = Math.PI * 2
  const noise = i => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s) } // the same pattern as in the approved still
  const one = x => Math.abs(x - 1) < 8e-4 ? 1 : x, next = f => { const t = f.t; return () => f.t > t }
  // reduced motion: no floods, and every shock only a third as strong
  const quiet = W.reduced(), less = quiet ? .33 : 1, flood = (f, a, o) => { if (!quiet) f.light.flood(a, o) }, calmer = s => { if (quiet) { const { kick, poke } = s; s.kick = (i, v) => kick.call(s, i, v * less); if (poke) s.poke = (u, v, w) => poke.call(s, u, v * less, w) } return s }
  const lay = (a, b, t) => a.map((v, i) => typeof v === 'number' ? v + (b[i] - v) * t : v)
  const text = b => b >= 99.5 ? '100' : ' ' + String(Math.max(1, Math.round(b))).padStart(2, '0') // hundred, ten, one
  // ---------- where the digits are: a pair, as big as the glass (big), or three of them (three)
  const place = (f, i) => {
    const t = f.three.x; if (!i) return lay([C0, C0, 0, 238, 10, 18, 'core'], P.Triple[0], t)
    const q = f.big[i - 1].x, p = Math.abs(q) < 5e-4 ? P.Pair[i - 1] : lay(P.Pair[i - 1], P.Full[i - 1], q); return Math.abs(t) < 5e-4 ? p : lay(p, P.Triple[i], t)
  }
  const bendOf = (f, i) => { const q = i ? f.big[i - 1].x : 0; return Math.abs(q) < 5e-4 ? 'core' : Math.abs(q - 1) < 5e-4 ? 'glass' : W.bend(C0 * (1 - q)) }
  // ---------- the liquid
  const grown = f => (f.big[0].x + f.big[1].x) / 2
  const floor = f => mix(C0 + 238, W.H, grown(f))
  const calmY = f => { const l = f.level.x; return floor(f) - mix(238 * l + 16 * smooth(.985, 1, l), 34 + 28 * clamp(l / .15), clamp(grown(f))) - f.lift.x * 9 * smooth(1, .97, l) }
  const wave = (f, x) => { const q = clamp(x / W.W, 0, .9999) * (N - 1), i = Math.floor(q), h = f.surf.x[i] + (f.surf.x[i + 1] - f.surf.x[i]) * (q - i); return 34 * Math.tanh(h / 34) }
  const topY = (f, x) => Math.min(calmY(f) - wave(f, x), floor(f) - 2)
  const splash = (f, x, a, w = 26) => { for (let i = 0; i < N; i++) { const d = (i / (N - 1) * W.W - x) / w; if (Math.abs(d) < 4) f.surf.v[i] -= a * less * (1 - d * d) * Math.exp(-d * d / 2) } }
  const tilt = (f, a) => { for (let i = 0; i < N; i++) f.surf.v[i] += a * less * (i / (N - 1) * 2 - 1) } // + lifts the right side
  const drop = (f, x, { y, v = 0, vx = 0, r = 10, born = .07, heavy = 1 } = {}) => { if (f.drops.length < 18) f.drops.push({ x, y: y ?? (grown(f) > .5 ? -12 : 40), y0: y ?? (grown(f) > .5 ? -12 : 40), v, vx, r, t: 0, born, heavy }) }
  // ---------- light that climbs the rim from the cable to the top (or falls back): every column it passes glows and gives
  function* climb(f, dur, { e = .9, kick = 200, up = true, out = true, off = -1 } = {}) {
    const t0 = f.t; let a = 0
    for (; ;) { const q = Math.min(1, (f.t - t0) / dur), d = (out ? 1 - (1 - q) ** 2.2 : q) * 30; for (let k = Math.ceil(a); k < d; k++) for (const i of up ? [29 - k, 30 + k] : [k, 59 - k]) { f.glow[i] = Math.max(f.glow[i], e); f.bead.kick(i, kick); if (off >= 0) f.off[i] = off } a = d; if (q >= 1) return; yield next(f) }
  }
  function* trail(f, u0, u1, dur, e = .8, kick = 120) { const t0 = f.t; let a = 0; for (; ;) { const q = Math.min(1, (f.t - t0) / dur), n = Math.abs(u1 - u0) * 60, s = Math.sign(u1 - u0); for (let k = Math.ceil(a); k < q * n; k++) { const i = ((Math.floor(u0 * 60 + k * s) % 60) + 60) % 60; f.glow[i] = Math.max(f.glow[i], e); f.bead.kick(i, kick) } a = q * n; if (q >= 1) return; yield next(f) } } // light along a piece of the rim
  const say = (f, w, s) => { if (w.want === s) return; w.want = s; f.run(function* () { w.y.to = 46; yield B * 2; w.s = w.want; w.y.jump(46); w.y.to = 0 }, w.name) } // words sink to the cable, new ones come up from it
  const words = f => { const d = f.dev; if (!f.power) return [d.dpi + ' dpi', '8000 Hz']; return f.b >= 99.5 ? ['Full', '8000 Hz'] : ['Charging', Math.max(1, Math.ceil((100 - f.b) * .7)) + ' min'] }
  const isLow = (f, was) => !f.dev.plugged && Math.round(f.dev.battery) < (was ? 16 : 15)
  const digits = (f, s, how) => { if (s === f.str) return; f.str = s; for (let i = 0; i < 3; i++) { const n = f.num[i]; if (s[i] === n.want) continue; how === 'jump' ? n.jump(s[i]) : n.set(s[i], { fast: how === 'fast' }) } }
  const sync = f => { // everything at rest, as the data is
    const d = f.dev; f.b = d.battery; f.low = isLow(f, false); f.power = d.plugged; f.charging = d.plugged; f.hold = false; f.tone.jump(f.low ? 1 : 0); f.big.forEach(s => s.jump(f.low ? 1 : 0)); f.three.jump(f.b >= 99.5 ? 1 : 0); f.level.jump(f.b / 100); f.lift.jump(f.charging ? 1 : 0); f.surf.jump(0); f.str = ''; digits(f, text(f.b), 'jump'); f.rows.jump(i => f.rate[i]); f.open.jump(1); f.bead.jump(0); f.drops.length = 0; f.tug.jump(0); f.off.fill(f.low ? 1 : 0); f.full = f.b >= 99.5
    const w = words(f); f.say.forEach((o, i) => { f.stop(o.name); o.s = o.want = w[i]; o.y.jump(0) })
  }

  W.face({
    id: 'strike', name: 'Strike', film: { cols: 60 },
    init(f) {
      f.num = [0, 1, 2].map(() => f.add(new W.Numeral('8'))); f.big = [0, 1].map(() => f.spring(0, { k: 150, z: .58 })); f.three = f.spring(0, 'sheet'); f.level = f.spring(0, { k: 46, z: .62 }); f.lift = f.spring(0, { k: 150, z: .3 }); f.tug = f.spring(0, 'die'); f.tone = f.add(new W.Ramp(0)); f.heat = f.add(new W.Glow(.05, .5))
      f.surf = f.field(N, 0, { k: 14, z: .2 }, { link: 9000 }); f.bead = calmer(f.field(60, 0, 'bead', { link: 1500, ring: true })); f.rows = f.field(60, 0, 'die'); f.open = f.field(60, 1, 'die'); f.glow = new Float32Array(60); f.off = new Uint8Array(60); f.rate = Float32Array.from({ length: 60 }, (_, i) => 2 + Math.floor(noise(i + 4) * 3.9)); f.lost = new Uint8Array(60); f.lost[17] = 1; f.rate[17] = 5
      f.say = ['a', 'b'].map(name => ({ name, s: '', want: '', y: f.spring(0, 'die') })); f.drops = []; f.pvx = f.pvy = 0; f.sec = -1; f.beatT = 0; f.pulse = 0; f.cool = 0; f.seen = -9; f.lastCut = -9; f.linkLost = f.dev.link.lost; f.pull = null
      f.num.forEach((n, i) => n.onland = () => { const p = place(f, i); if (n.fast) return; f.light.ripple(p[0] + p[2] / 2, p[1] + p[3] * .4, .6, { r: 50, amount: .15 }) })
      sync(f)
    },
    // 1 light comes from the mouse and runs both ways round, the columns open behind it. 2 the dies are cut, the one next to the mouse first. 3 the liquid flows in from the right and sloshes
    enter(f, via, dir = 1) {
      const soft = f.dev.t - f.seen < .12;['in', 'mode', 'cable', 'beat', 'pulse'].forEach(n => f.stop(n)); f.worn = null; f.pull = null; f.beatT = 1.4; f.pulse = 0; f.pvx = f.dev.mouse.vx; f.pvy = f.dev.mouse.vy
      if (soft) { flood(f, .4, { u: .25 }); tilt(f, -170 * dir); f.bead.poke(.25, 260, .06); return } // it was already in sight while the finger pulled it in
      sync(f); const low = f.low, l = f.level.x; f.level.jump(low ? l : 0); f.open.jump(.25)
      f.run(function* () { flood(f, low ? .25 : .5, { u: W.source.mouse.u }); const t0 = f.t; let a = 0; for (; ;) { const q = Math.min(1, (f.t - t0) / .6), d = (1 - (1 - q) ** 2) * 30; for (let k = Math.ceil(a); k < d; k++) for (const i of [15 + k, (74 - k) % 60]) { f.open.to[i % 60] = 1; f.bead.kick(i % 60, 150); f.glow[i % 60] = .4 } a = d; if (q >= 1) return; yield next(f) } }, 'in')
      f.num.forEach(n => n.cut.jump(0)); f.run(function* () { yield B; for (const i of [2, 1, 0]) { const n = f.num[i], c = n.ch; if (c === ' ') continue; n.ch = n.want = ''; n.set(c); n.sx.kick(1.1); n.sy.kick(1.1); yield B * 1.5 } }, 'cutin')
      f.run(function* () { yield B * 3; f.level.to = l; tilt(f, low ? 150 : 230); f.light.pour(430, 200, .6, { r: 60, vx: -700 }); yield B * 3; tilt(f, -90) }, 'flow')
    },
    leave(f) { f.light.calm = 1;['mode', 'cable', 'beat', 'pulse'].forEach(n => f.stop(n)); f.pull = null },

    tick(f, dt) {
      const d = f.dev, here = f.dongle.cur === f, L = f.light; if (!here && !f.dongle.tr) { if (d.t - f.seen > .12) sync(f); f.seen = d.t } // a finger pulls it into sight
      // what is shown follows what is true. While the charge is still on its way up the rim, the number waits for it
      const busy = f.playing('flow') || f.pull; if (!f.hold) f.b = Math.abs(d.battery - f.b) < .05 || f.pull || !d.plugged ? d.battery : f.b + clamp(d.battery - f.b, -dt * 7, dt * 7)
      if (!busy) f.level.to = f.b / 100
      const s = text(f.b); if (s !== f.str && !f.playing('cutin')) { const quick = f.t - f.lastCut < .13; f.lastCut = f.t; const old = f.str; digits(f, s, quick ? 'jump' : f.charging || f.pull ? 'fast' : 'cut'); if (f.charging && !quick) f.def.percent(f, old) }
      f.three.to = f.b >= 99.5 ? 1 : 0
      if (here) { const low = isLow(f, f.low); if (low !== f.low && !f.playing('cutin')) { f.low = low; f.def.turn(f, low) } const w = f.low ? 0 : 60; if (f.worn !== w) { f.worn = w; L.wear({ cols: w, seed: L.goal?.seed ?? L.film.seed, ...(f.low ? { ribbons: 1.25, reach: 58 } : {}) }) } L.calm = f.low ? .4 : f.charging && !f.full ? 1.5 : 1 }
      const w = words(f); if (!f.playing('cutin')) f.say.forEach((o, i) => { if (i && /min/.test(w[1]) && /min/.test(o.want) && o.want === o.s) { o.s = o.want = w[1] } else say(f, o, w[i]) })
      // the liquid: the mouse accelerates, the liquid stays behind. Fast wrinkles die first, the volume stays the same
      const S = f.surf, m = d.mouse, ax = clamp(m.vx - f.pvx, -1600, 1600), ay = clamp(m.vy - f.pvy, -1600, 1600), g = f.low ? .07 : .15; f.pvx = m.vx; f.pvy = m.vy
      if (here && ax * ax + ay * ay > 9) { tilt(f, -ax * g); for (let i = 0; i < N; i++) S.v[i] += ay * g * .5 * Math.cos(i / (N - 1) * TAU) }
      const lean = clamp(m.vx * -.007, -12, 12); let mx = 0, mv = 0, hot = 0, at = 0; for (let i = 0; i < N; i++) { S.to[i] = lean * (i / (N - 1) * 2 - 1); mx += S.x[i]; mv += S.v[i] } mx /= N; mv /= N
      let prev = S.v[0]; for (let i = 0; i < N; i++) { const c = S.v[i], nx = i < N - 1 ? S.v[i + 1] : c; S.v[i] += (prev + nx - 2 * c) * .16 - mv; prev = c; S.x[i] -= mx * .5; if (Math.abs(S.v[i]) > hot) { hot = Math.abs(S.v[i]); at = i } }
      if (f.pull) { const p = f.pull, y = calmY(f), h = clamp(y - p.y, -46, 46); for (let i = 0; i < N; i++) { const q = (i / (N - 1) * W.W - p.x) / 44; if (Math.abs(q) < 3) S.v[i] += (h * Math.exp(-q * q) - S.x[i]) * Math.exp(-q * q) * dt * 420 } } // the skin of the liquid sticks to the finger
      if (here && hot > 50) { const x = at / (N - 1) * W.W, y = topY(f, x); L.pour(x, y + 10, Math.min(.016, hot * 5e-5), { r: 40, vy: -S.v[at] * .12, vx: m.vx * .02, hue: .012 }) } // moving liquid carries light
      f.cool -= dt; if (here && f.cool < 0) for (const i of [2, N - 3]) if (S.v[i] > 210 && S.x[i] > 7) { const r = i > 9; f.cool = .5; drop(f, r ? 420 : 82, { y: topY(f, r ? 420 : 82), v: -260 - S.v[i] * .5, vx: r ? -90 - hash(f.t) * 60 : 90 + hash(f.t) * 60, r: 6.5, born: 0 }) } // too much, and a drop is thrown off
      for (const o of f.drops) { o.t += dt; if (o.t < o.born) { o.y = o.y0 + smooth(0, 1, o.t / o.born) * o.r * 1.1; continue } o.v += 3400 * dt; o.y += o.v * dt; o.x = clamp(o.x + o.vx * dt, 66, 436); const y = topY(f, o.x); if (o.v > 0 && o.y > y - o.r * .4) { o.dead = true; const k = o.r / 10 * o.heavy; splash(f, o.x, 470 * k, 18 + o.r); L.ripple(o.x, y, .9 * k, { r: 30, amount: .3 * k }); L.pour(o.x, y + 20, .32 * k, { r: 46, vy: 300 }); const n = f.num[o.x > 251 ? 2 : 1]; n.sy.kick(-.9 * k); n.sx.kick(.6 * k); if (o.r > 8) drop(f, o.x, { y: y - 3, v: -330 * o.heavy, vx: (hash(f.t + o.x) - .5) * 120, r: 5.5, born: 0 }); if (o.land) o.land() } }
      if (f.drops.some(o => o.dead)) f.drops = f.drops.filter(o => !o.dead)
      // the rim: this second is written over the one a minute ago
      for (let i = 0; i < 60; i++) f.glow[i] *= Math.exp(-dt / .42)
      const sec = d.now.getSeconds(); if (sec !== f.sec) { const first = f.sec < 0; f.sec = sec; if (!first) f.def.second(f, sec, here) }
      if (f.charging && !f.full && here) { // light keeps coming up from the cable, slowly, and the small dies in the liquid shine
        f.pulse += dt; if (f.pulse > 2.6) { f.pulse = 0; f.run(function* () { L.run(.5, 0, 1.7, { amount: .5, r: 30, ease: null }); L.run(.5, 1, 1.7, { amount: .5, r: 30, ease: null }); f.bead.poke(.5, 150, .05); yield* climb(f, 1.7, { e: .4, kick: 60, out: false }); f.bead.poke(0, 120, .06) }, 'pulse') }
        for (const b of f.def.bubbles(f)) if (b.main) L.pour(b.x, b.y, .06, { r: 18, vy: -120, hue: .055 * Math.sin(b.x) }); if (f.b >= 99.5) f.def.brim(f)
      }
      if (f.full && f.b < 99) f.full = false
      if (f.low && here && !f.playing('mode')) { f.beatT += dt; if (f.beatT >= 3) { f.beatT = 0; f.def.heart(f) } }
    },
    // one second of the link: the column of a minute ago draws back, and is built again from the inside out
    second(f, sec, here) {
      const i = sec % 60, d = f.dev.link, lost = d.lost !== f.linkLost || (!d.count && hash(sec + Math.floor(f.t) * .37) > .982); f.linkLost = d.lost
      f.run(function* () { f.rows.to[i] = .6; yield B * 2; f.lost[i] = lost ? 1 : 0; f.rate[i] = lost ? 5 : 2 + Math.floor(hash(f.t + i) * 3.9); f.rows.to[i] = f.rate[i]; f.bead.kick(i, lost ? 420 : 90); if (lost) f.glow[i] = 1; if (here && grown(f) < .3) { const p = W.rim((i + .5) / 60, 30); f.light.pour(p[0], p[1], lost ? .5 : .16, { r: 22 }) } })
    },
    // low: 1 the light runs down both sides and out at the cable, 2 the digits hold their breath, 3 they grow out to the edge and push the rim off the glass, 4 the rest of the liquid turns yellow from the mouse side, 5 it wobbles in the wide glass, then only the heart beats
    // back: 1 light rises from the bottom, 2 the yellow is washed out from the middle, 3 the digits pull in and the rim opens again
    turn(f, low) {
      const L = f.light
      f.run(function* () {
        if (low) {
          L.run(0, .5, .5, { amount: .45 }); L.run(1, .5, .5, { amount: .45 }); f.run(() => climb(f, .46, { up: false, e: .8, kick: -150, off: 1 }), 'drain'); yield B * 6; L.pour(251, 396, .5, { r: 34, vy: 420 }); f.bead.poke(.5, -420, .05)
          f.big.forEach(s => { s.to = -.07 }); f.num.forEach(n => { n.sx.kick(-.7); n.sy.kick(-.7) }); yield B * 2
          f.big[1].to = 1; f.big[1].kick(3.4); f.tone.go(1, .42); L.pour(470, 350, .35, { r: 50, vx: -260 }); yield B; f.big[0].to = 1; f.big[0].kick(3.4); tilt(f, 170); yield B * 3
          L.ripple(251, 396, 2, { r: 60, amount: .2 }); splash(f, 251, 260, 60); yield B * 5; tilt(f, -110); f.beatT = 1.6
        } else {
          L.pour(251, 396, .6, { r: 60, vy: -360 }); splash(f, 251, -240, 60); f.tone.go(0, .3); yield B * 2; f.big[0].to = f.big[1].to = 1.05; yield B; f.big[1].to = 0; f.big[1].kick(-2.4); yield B * .7; f.big[0].to = 0; f.big[0].kick(-2.4); yield B * 1.5; f.bead.poke(.5, 260, .1); tilt(f, 120); if (!f.playing('cable')) { flood(f, .5, { u: .5 }); yield* climb(f, .7, { e: .7, kick: 170, off: 0 }) }
        }
      }, 'mode')
    },
    heart(f) { // one heavy beat every three seconds: it draws together, pushes, and a small second push follows
      const push = k => { splash(f, 251, -250 * k, 74); f.heat.hit(.5 * k); f.num.forEach((n, i) => { if (i) { n.sy.kick(.42 * k); n.sx.kick(-.3 * k) } }); f.light.pour(251, 404, .22 * k, { r: 90, vy: -500 * k }); f.light.ripple(251, 392, .8 * k, { r: 50, amount: 0 }) }
      f.run(function* () { splash(f, 251, 90, 74); f.num.forEach((n, i) => { if (i) n.sy.kick(-.22) }); yield B * 2; push(1); yield B * 4.5; push(.55) }, 'beat')
    },
    percent(f) { const y = calmY(f), x = f.def.bubbleX(Math.round(f.b)); splash(f, x, -110, 24); f.light.ripple(x, y, .5, { r: 26, amount: .3 }); f.light.pour(352, 180, .16, { r: 70, vy: -200 }) }, // a small die arrives at the surface and becomes part of the light, then the last digit is cut anew
    bubbleX(p) { const r = hash(p * 3.1), left = p % 2; return left ? 88 + r * 120 : 292 + r * 112 },
    bubbles(f) { // small unlit dies on their way up. Each of them is one percent, and it arrives exactly when the number changes
      const out = []; if (!f.charging || f.b >= 99.5) return out; const bottom = floor(f) + 8
      for (let p = Math.ceil(f.b + .5); p - .5 - f.b < 2 && p <= 100; p++) for (const [lag, s, dx] of [[0, 32, 0], [.15, 17, 26], [.27, 11, -19]]) {
        const q = 1 - (p - .5 - f.b) / 2 - lag; if (q <= .01) continue; const e = q * q * .45 + q * .55, X = f.def.bubbleX(p) + dx + Math.sin(q * 9 + p) * 6, y1 = topY(f, X), y = mix(bottom, y1, e), k = smooth(0, .25, q) * (1 - smooth(.9, 1, q) * .35), sy = 1 + .28 * smooth(.1, .5, q) * (1 - smooth(.75, 1, q)); out.push({ x: X, y, w: s * k / sy, h: s * k * sy, main: !lag })
      }
      return out
    },
    brim(f) { // full: the last wave closes the glass, one calm swell goes all the way round, then everything rests
      f.full = true; f.stop('pulse'); f.run(function* () { f.light.pour(251, 70, .6, { r: 90 }); yield B * 5; f.light.run(.5, 0, 1.15, { amount: .7, r: 40, ease: null }); f.light.run(.5, 1, 1.15, { amount: .7, r: 40, ease: null }); f.bead.poke(.5, 380, .08); yield* climb(f, 1.15, { e: .7, kick: 170, out: false }); f.bead.poke(0, 420, .1); f.light.ripple(251, 24, 1.6, { r: 40, amount: .4 }); f.num.forEach((n, i) => { n.sy.kick(.8); n.sx.kick(.8) }); splash(f, 251, -60, 80) }, 'cable')
    },
    // charge: 1 contact, the rim is knocked at the cable. 2 light climbs both sides. 3 it meets at the top and gathers. 4 two heavy drops fall into the digits. 5 the liquid is under pressure, small dies rise, every percent cuts the last digit
    // off: 1 the cable pulls at everything. 2 the surface falls and sloshes. 3 the light runs back down and leaves through the cable
    plug(f, on) {
      const L = f.light; f.stop('pulse'); f.pulse = 0
      if (on) f.run(function* () {
        f.hold = true; f.charging = false; f.full = false; f.b = Math.min(f.b, f.dev.battery); f.bead.poke(.5, 620, .035); f.glow[29] = f.glow[30] = 1; L.pour(251, 398, .55, { r: 38, vy: -380 }); f.tug.kick(-190); splash(f, 251, -150, 40); f.power = true
        yield* climb(f, .7, { e: 1, kick: 230, off: 0 })
        f.bead.poke(0, 760, .06); L.pour(251, 30, .6, { r: 54, vy: 420 }); L.ripple(251, 26, 1.6, { r: 36, amount: .3 }); yield B
        if (f.dev.battery < 99.5) { drop(f, 150, { r: 14, born: B * 2, heavy: 1.15 }); L.pour(150, 50, .3, { r: 26, vy: 420 }); yield B * 1.5; drop(f, 352, { r: 14, born: B * 2, heavy: 1.15 }); L.pour(352, 50, .3, { r: 26, vy: 420 }); const t = f.t; yield () => f.t - t > .1 && (!f.drops.some(o => o.r > 12) || f.t - t > .8) }
        f.hold = false; f.lift.to = 1; f.charging = true; f.pulse = 1.2; splash(f, 251, -90, 60)
      }, 'cable')
      else f.run(function* () {
        f.hold = false; f.charging = false; f.lift.to = 0; f.lift.kick(-70); f.tug.kick(230); f.bead.poke(.5, -520, .05); splash(f, 251, 300, 50); yield B * 2; tilt(f, 140); L.run(0, .5, .6, { amount: .7, r: 32 }); L.run(1, .5, .6, { amount: .7, r: 32 }); yield* climb(f, .55, { up: false, e: .8, kick: -120 })
        L.pour(251, 392, .8, { r: 40, vy: 1100 }); f.bead.poke(.5, -420, .04); f.tug.kick(70); f.power = false; yield B * 2; tilt(f, -60)
      }, 'cable')
    },
    // a real click: 1 light runs from the mouse along the rim to the place above the liquid, 2 the rim gives there, 3 a drop lets go and falls, 4 it lands, waves run out, a small one jumps back up
    click(f, right, down) {
      if (!down) { splash(f, right ? 352 : 150, -40, 34); return } const x = (right ? 352 : 150) + (hash(f.t) - .5) * 70, u = W.rimOf(x, 6), u1 = u > .5 ? u - 1 : u, u0 = W.source.mouse.u + (right ? .035 : -.035), t = right ? .08 : .11
      f.light.run(u0, u1, t, { amount: .55, r: 24 }); f.run(function* () { yield* trail(f, u0, u1, t); f.bead.poke(u, 420, .025); drop(f, x, { r: 12.5 }) })
    },
    tap(f, x, y) { const i = x > 251 ? 2 : 1, n = f.num[i]; n.sx.kick(2); n.sy.kick(-2.4); splash(f, x, 240, 40); f.bead.poke(W.rimOf(x, y), 300, .05) },
    // a finger takes the liquid by its skin and lifts or lowers it
    grab(f, x, y, dx, dy) { if (Math.abs(dy) <= Math.abs(dx) || (!f.low && (y > 300 || W.edge(x, y) < 44)) || f.playing('cable')) return false; f.pull = { x, y, y0: y, b: f.dev.battery }; f.level.tune({ k: 420, z: .75 }); f.stop('flow'); return true },
    drag(f, x, y, dx, dy) { const p = f.pull; if (!p) return; const h = f.low ? 230 : 238; p.x = x; p.y = y; f.dev.battery = clamp(f.dev.battery - dy / h * 100, 1, 100); f.level.to = f.dev.battery / 100; tilt(f, dx * .8); f.light.pour(x, calmY(f), .03, { r: 34, vy: dy * 20 }) },
    dragEnd(f, vx, vy) { const p = f.pull; if (!p) return; f.pull = null; f.level.tune({ k: 46, z: .62 }); splash(f, p.x, clamp(vy * .25, -260, 260), 50); f.light.ripple(p.x, calmY(f), 1.2, { r: 34, amount: .3 }) },

    draw(f, g) {
      const q = clamp(grown(f)), near = 1 - smooth(.3, .85, q), c = f.tone.x
      if (near > 0) g.ring(60, i => ({ c: f.off[i] ? 'dim' : f.lost[i] ? 'limit' : 'bone', rows: Math.max(.2, f.rows.x[i] * f.open.x[i]), push: f.bead.x[i] - 52 * q, e: f.glow[i], a: near }))
      const wa = 1 - smooth(0, .25, q); f.say.forEach((o, i) => g.text(o.s, i ? 424 : 78, 347 + o.y.x, 38, { align: i ? 'right' : 'left', bold: !i, c: i ? 'ash' : 'bone', a: wa * clamp(1 - Math.abs(o.y.x) / 36) }))
      const each = (col, lit, e = 0) => { for (let i = f.three.x > .02 ? 0 : 1; i < 3; i++) { const n = f.num[i], p = place(f, i); if (p[2] < 9) continue; const o = { cut: n.cut.x, c: col, bend: bendOf(f, i), e: lit ? Math.max(n.glow.x, f.heat.x) : e, spark: lit ? n.state === 'saw' ? Math.sin(Math.PI * n.cut.t) ** .6 * .9 : 0 : 0 }, sx = one(n.sx.x), sy = one(n.sy.x), dy = Math.abs(f.tug.x) < .05 ? 0 : f.tug.x; if (sx === 1 && sy === 1 && !dy) g.digit(n.ch, p, o); else g.put({ x: p[0] + p[2] / 2, y: p[1] + p[3] / 2, dy, sx, sy }, () => g.digit(n.ch, p, o)) } }
      each('dim', false)
      // the liquid is a window on the lit digits; bubbles are holes in it
      const s = new Path2D(); s.moveTo(-60, W.H + 60); for (let x = -60; x <= W.W + 60; x += 8) s.lineTo(x, topY(f, x)); s.lineTo(W.W + 60, W.H + 60); s.closePath()
      const bub = f.def.bubbles(f), hole = bub.length ? new Path2D() : null; for (const b of bub) { const x = b.x - b.w / 2, y = b.y - b.h / 2, r = Math.min(b.w, b.h) * .36; hole.moveTo(x + r, y); hole.arcTo(x + b.w, y, x + b.w, y + b.h, r); hole.arcTo(x + b.w, y + b.h, x, y + b.h, r); hole.arcTo(x, y + b.h, x, y, r); hole.arcTo(x, y, x + b.w, y, r); hole.closePath() }
      g.clip(s, () => { if (c < 1) each('bone', true); if (c > 0) { if (c >= 1) each('limit', true); else { const e = new Path2D(), x0 = mix(530, -40, c); e.moveTo(560, -20); e.lineTo(560, 430); for (let y = 430; y >= -20; y -= 10) e.lineTo(x0 + Math.sin(y * .06 + f.t * 14) * 9, y); e.closePath(); g.clip(e, () => each('limit', true)) } } })
      if (hole) g.clip(hole, () => each('dim', false, .9)) // the film shines in them
      for (const o of f.drops) { const k = o.t < o.born ? smooth(0, 1, o.t / o.born) : 1, [a, b] = W.stretch(o.v, 1.5), sy = o.t < o.born ? 1 + .5 * Math.sin(Math.PI * k) : a, r = o.r * k; g.die(o.x - r * b, o.y - r * sy, 2 * r * b, 2 * r * sy, { r: r * .8, c: c > .5 ? 'limit' : 'bone', e: .55 }) }
    },
    // one layer below: the name, how long it lasts, what it weighs. The rim holds 37 dies, one for each gram, and they gather at the bottom
    below(f, g) {
      const k = f.depth, at = (a, b) => smooth(a, b, k), h = String(Math.max(1, Math.round(f.b * .9))), w = 92, x0 = 251 - (h.length * (w + 8) - 8) / 2, rise = q => (1 - q) * 26
      const a = at(.2, .6), b = at(.3, .75), c = at(.45, .9), e = at(.55, 1); g.text('Strike v31', 251, 104 + rise(a), 42, { bold: true, a })
      for (let i = 0; i < h.length; i++) g.digit(h[i], [x0 + i * (w + 8), 128 + rise(b), w, 108, 8, 14, null], { cut: smooth(.4 + i * .1, .95 + i * .05, k), a: b }); g.text('hours left', 251, 276 + rise(c), 38, { c: 'ash', a: c }); g.text('37 g', 251, 334 + rise(e), 38, { bold: true, a: e })
      g.ring(60, i => { const d = Math.abs(i - 30); if (d > 18) return null; const on = smooth(0, .35, k * 1.5 - d / 18 * .6 - .2); return on > .02 ? { c: 'bone', rows: 5 * on, push: (1 - on) * -30, e: (1 - on) * .5 * on } : null })
    },
  })
})()
