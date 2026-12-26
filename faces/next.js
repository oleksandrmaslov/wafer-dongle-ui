// Next. The number is the minutes until the next thing in the calendar, the rim is the hour ahead and starts with now at the top.
// Five rows of lit dies are the time you still have, two rows are the event itself, one row is what comes after it.
// Sources: the calendar comes from the computer through the cable, every minute is taken off the rim at the top and falls into the number.
(() => {
  const W = WAFER, B = W.beat, SET = W.set.Pair, core = W.bend(W.C0)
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


  const mid = i => [SET[i][0] + SET[i][2] / 2, SET[i][1] + SET[i][3] / 2], two = n => String(W.clamp(n, 0, 99)).padStart(2, '0'), hm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), ASH = .43, MIN = 60000
  // a line of words as single letters, so that it can follow the bend. Each part is [text, bold, colour, x, align]
  const pen = document.createElement('canvas').getContext('2d')
  const letters = (parts, size) => parts.flatMap(([s, bold, c, x, align]) => { pen.font = `${bold ? 600 : 500} ${size}px Geist, Inter, system-ui, sans-serif`; pen.letterSpacing = -.025 * size + 'px'; const w = t => pen.measureText(t).width, x0 = align === 'right' ? x - w(s) : x; return [...s].map((ch, i) => ({ ch, bold, c, x: x0 + w(s.slice(0, i + 1)) - w(ch), w: w(ch) })).filter(l => l.ch !== ' ') })
  // where a letter is when its place in the line is x: straight in the middle, beyond 82 and 422 it goes round the corner and up the side
  const lane = x => { const r = 44, L = 82, R = 422, q = x < L ? (x - L) / r : x > R ? (x - R) / r : 0; return q ? { x: (q < 0 ? L : R) + r * Math.sin(W.clamp(q, -1.5, 1.5)), y: 347 - r + r * Math.cos(W.clamp(q, -1.5, 1.5)), rot: -q, out: Math.abs(q) } : { x, y: 347, rot: 0, out: 0 } }

  W.face({
    id: 'next', name: 'Next', film: { cols: 60 },
    init(f) {
      f.num = [0, 1].map(() => f.add(new W.Numeral('0'))); f.sparks = f.add(new W.Sparks())
      f.ring = f.field(60, 0, 'bead', { link: 1500, ring: true }); f.pop = f.field(60, 0, 'key'); f.rows = f.field(60, 1, 'die'); f.tone = f.field(60, 0, 'key'); f.glow = new Float32Array(60)
      f.flow = f.spring(0, { k: 150, z: .5 }) // the rim moves up by one column when a minute is gone
      f.lean = f.field(6, 0, 'die'); f.sink = f.field(2, 0, 'key'); f.room = f.spring(0, 'die') // digits: pushed (x, y, turn), pressed, making room for a falling column
      f.plate = f.spring(1, 'die'); f.street = f.add(new W.Ramp(1)); f.open = true; f.far = f.field(28, 0, { k: 150, z: .78 }) // how far each letter of the title is along its lane
      f.note = f.spring(0, 'sheet'); f.card = f.field(3, 0, 'die'); f.order = [0, 1, 2]; f.drop = { on: false }; f.ack = false; f.min = -1; f.at = [251, 205]; f.long = 30
    },
    // what is in the calendar. The device only knows the next thing, the two after it are made up from there
    load(f) {
      const N = f.dev.next, now = f.dev.now.getTime(); if (!N.at) N.at = new Date(Math.ceil((now / MIN + 8) / 15) * 15 * MIN) /* the next quarter of an hour that is at least 8 minutes away */; if (f.first === +N.at) return; f.first = +N.at; const q = (m, step = 15) => new Date(Math.ceil((+N.at + m * MIN) / (step * MIN)) * step * MIN)
      f.cal = [{ title: N.title, at: new Date(+N.at), long: 30, place: N.place || 'Room 2', bring: N.note || 'bring boards' }, { title: 'Supplier call', at: q(45), long: 30, place: 'Online', bring: 'ask for samples' }, { title: 'Game night', at: q(100), long: 60, place: 'At home', bring: 'charge mouse' }]
    },
    left(f) { return W.clamp(Math.ceil((f.cal[0].at - f.dev.now.getTime()) / MIN - 1e-4), 0, 99) },
    line(f) { const e = f.cal[0], s = f.min === 0 ? 'now' : hm(e.at); f.said = s; f.title = letters([[e.title, true, 'bone', 79, 'left'], [s, false, 'ash', 425, 'right']], 38) },
    // the rim for m minutes to go: rows and tone of column i
    aim(f, i, m = f.min) { const e = i >= m && i < m + f.cal[0].long; f.rows.to[i] = i < m ? 5 : e ? (m === 0 ? 5 : f.ack ? 3 : 2) : 1; f.tone.to[i] = i < m || e && m === 0 ? 1 : e ? ASH : 0 },
    settle(f) { for (const n of ['rim', 'cut', 'bite', 'swap', 'cut0', 'cut1']) f.stop(n); f.ring.aim(0); f.pop.aim(0); f.room.to = 0; f.drop.on = false; f.open = true; f.street.jump(1); f.plate.to = 1; f.flow.to = 0; for (const n of f.num) { n.glow.to = 0; if (n.state === 'held') { n.ch = n.want; n.state = 'saw'; n.cut.go(1, .2) } } },

    // 1 the news comes up from the cable and lands at the top, where now is, 2 one die is sawn in two from there, 3 the hour unrolls clockwise, 4 the digits are cut, 5 the title comes round the corner
    enter(f, via) {
      const seen = via === 'roll' && Math.abs(f.dongle.x.x) > 12; f.def.settle(f); f.def.load(f); const m = f.min = f.def.left(f), t = two(m); f.ack = false; f.def.line(f); f.note.jump(0); f.card.jump(0); f.glow.fill(0); f.ring.jump(0); f.pop.jump(0); f.lean.jump(0); f.sink.jump(0); f.flow.jump(0)
      if (seen || W.reduced()) { for (let i = 0; i < 60; i++) f.def.aim(f, i); f.rows.x.set(f.rows.to); f.tone.x.set(f.tone.to); f.far.jump(0); f.num.forEach((n, i) => { n.jump(t[i]); if (seen) { n.sx.kick(1.4); n.sy.kick(-1.4) } }); return }
      f.rows.jump(1); f.tone.jump(0); f.far.jump(430); f.open = false; f.street.jump(0); f.plate.jump(.88); f.plate.to = 1; f.num.forEach((n, i) => { n.jump(t[i]); n.state = 'held'; n.cut.jump(0); n.sx.jump(1); n.sy.jump(1) })
      f.light.run(.5, 1, .26, { amount: .7, r: 34, hue: 2 }); f.light.run(.5, 0, .26, { amount: .7, r: 34, hue: 2 }); f.light.pour(251, 268, .8, { r: 100, vy: -620, hue: 1.1 }); f.light.pour(330, 250, .5, { r: 70, vy: -300, vx: 260, hue: .5 })
      f.run(function* () {
        yield B * 1.5; f.street.go(1, .15); W.sound.play('cut'); yield .15; f.open = true; f.lean.kick(0, -260); f.lean.kick(3, 260)
        ;[1, 0].forEach((i, k) => f.run(function* () { yield k * B * 1.2; const n = f.num[i], [x, y] = mid(i); n.sx.kick(1.2); n.sy.kick(-2); yield B * .7; n.state = 'saw'; n.cut.go(1, .32); f.light.pour(x, y - 30, .4, { r: 70, hue: .6, vy: 200 }) }, 'cut' + i))
      }, 'cut')
      f.run(function* () { yield B * 3; f.light.run(0, (m + f.cal[0].long) / 60, .5, { amount: .6, r: 32, hue: 3 }); for (let k = 0, s = 0; k < 60; s += .016) { for (const e = 60 * (1 - Math.max(0, 1 - s / .5) ** 2.2); k < e; k++) { f.def.aim(f, k); f.pop.kick(k, k < m ? 420 : 200); f.glow[k] = k < m ? .7 : .25 } yield .016 } f.def.arrive(f, 1) }, 'rim')
      f.run(function* () { yield B * 5; f.title.forEach((l, i) => { f.far.to[i] = 430 }); for (let i = 0; i < f.title.length; i++) { f.far.to[i] = 0; yield .012 } }, 'swap')
    },
    arrive(f) { const p = W.rim((f.min + .3) / 60, 28); f.light.ripple(p[0], p[1], .9, { amount: .35 }); f.ring.poke((f.min + .5) / 60, -520, .04) }, // the light has found the event
    leave(f) { const u = (f.min + .5) / 60; f.light.run(u, .5, .35, { amount: .3 }) },

    tick(f, dt) {
      const k = Math.exp(-dt / .42); for (let i = 0; i < 60; i++) f.glow[i] *= k; if (!f.dongle.g) f.sink.aim(0); f.num.forEach((n, i) => f.sparks.saw(n, SET[i], dt)); f.def.load(f)
      if (f.street.x > .02 && f.street.x < 1) { const y = 54 + 238 * f.street.x; f.sparks.spit(...core(251, y), 1, { wide: .8, v: 560 }); f.light.pour(251, y, .28, { r: 30, vy: 220, hue: .2 }) }
      const h = f.drop; if (h.on) { h.t = Math.min(1, h.t + dt / h.d); const q = h.t ** 2, x = W.mix(h.from[0], h.to[0], h.t ** 1.4), y = W.mix(h.from[1], h.to[1], q); h.vx = (x - h.x) / dt; h.vy = (y - h.y) / dt; h.x = x; h.y = y; f.light.pour(x, y, .5, { r: 28, vx: h.vx * .4, vy: h.vy * .4, hue: .25 }) }
      if (f.playing('rim') || f.playing('bite')) return
      const m = f.def.left(f); if (m !== f.min) { if (m === f.min - 1 && !W.reduced()) return f.def.bite(f, m); f.min = m; const t = two(m); f.num.forEach((n, i) => n.set(t[i], { delay: (1 - i) * B * 1.5 })); for (let i = 0; i < 60; i++) f.def.aim(f, i); f.def.line(f) }
      if (f.min === 0 && f.dev.now - f.cal[0].at > MIN) f.def.after(f)
    },

    // a minute is gone. 1 light runs from the event back to now, the number ducks to make room, 2 the first column draws back, is pulled long and comes off the rim, 3 it falls into the number,
    // 4 the number takes it in, lit from inside, and is cut anew, 5 the rim closes the gap: the event has come one column nearer
    bite(f, m) {
      const t = two(m), ten = t[0] !== f.num[0].want; f.min = m
      f.run(function* () {
        const [x, y] = mid(1); f.light.run((m + 1.5) / 60, 0, .3, { amount: .6, r: 28, hue: 2 }); for (let i = m; i > 0; i--) { f.pop.kick(i, 260); f.glow[i] = Math.max(f.glow[i], .5); if (i % 3 === 0) yield .016 }
        f.room.to = 1; f.pop.to[0] = -16; f.glow[0] = 1; yield B * 2.5
        f.pop.to[0] = 0; f.stretch = f.stretch || f.spring(0, 'key'); f.stretch.jump(0); f.stretch.to = 26; const p = W.rim(.5 / 60, 30); f.light.pour(p[0], p[1], .8, { r: 30, vy: 300, hue: .5 }); yield B * 1.6
        f.rows.x[0] = f.rows.to[0] = 0; f.stretch.jump(0); f.ring.poke(.01, -800, .04); f.drop = { on: true, t: 0, d: .2, from: [p[0], 44], to: [x, y - 10], x: p[0], y: 44, vx: 0, vy: 0 }; yield () => f.drop.t >= 1
        f.drop.on = false; f.room.to = 0; f.room.kick(-7); f.light.ripple(x, y, 2.2, { r: 40, amount: .6 }); f.sparks.spit(x, y - 20, 12, { wide: 2, v: 520 }); f.lean.kick(0, -260); f.lean.kick(4, 260); W.sound.play('land')
        f.run(function* () { yield* W.recut(f, f.num[1], SET[1], t[1], { hold: 2.5, saw: .4 }); yield 120 / W.speed; f.ring.poke(.25, -600, .1) }, 'cut1'); if (ten) f.run(function* () { yield B * 3; f.light.pour(236, 150, .7, { r: 50, vx: -700, hue: .5 }); yield B; yield* W.recut(f, f.num[0], SET[0], t[0], { hold: 2, saw: .36 }) }, 'cut0')
        yield B * 2; for (let i = 0; i < 60; i++) { f.def.aim(f, i); f.rows.x[i] = f.rows.x[i + 1] ?? 1; f.tone.x[i] = f.tone.x[i + 1] ?? 0 } f.flow.jump(1); f.flow.to = 0; f.light.run((m + 1) / 60, m / 60 - .1, .4, { amount: .4, hue: 1 }); yield B * 4
        f.def.arrive(f); if (m === 0) f.def.begin(f); yield B * 4
      }, 'bite')
    },
    begin(f) { f.def.line(f); f.light.flood(.7, { u: 0 }); f.run(function* () { for (let i = 0; i < f.cal[0].long; i++) { f.pop.kick(i, 420); f.glow[i] = 1; f.def.aim(f, i); if (i % 2) yield .016 } }, 'begin'); W.sound.play('done') }, // it begins: the event itself lights up from now on
    after(f) { const n = f.cal[1]; f.dev.next.title = n.title; f.dev.next.at = n.at; f.dev.next.place = n.place; f.dev.next.note = n.bring; f.def.enter(f) }, // it has begun a minute ago, the one after it is next

    // ---------- touch
    press(f, x, y) { f.at = [x, y]; if (y < 300) f.sink.to[x > 251 ? 1 : 0] = 1 },
    // 1 the push goes out from the finger and the digits lean away from it, 2 it sweeps the title off, letter after letter, round the corner, 3 light runs to the event on the rim and its dies stand up, 4 the second line comes down from in front of the glass
    tap(f, x, y) {
      const e = f.cal[0], s = x > 251 ? -1 : 1, u = W.rimOf(x, y); f.num.forEach((n, i) => { const [a, b] = mid(i), d = Math.hypot(a - x, b - y) || 1, k = Math.exp(-d / 320); f.run(function* () { yield d / W.speed; f.lean.kick(i * 3, s * 620 * k); f.lean.kick(i * 3 + 1, (b - y) / d * 260 * k); f.lean.kick(i * 3 + 2, s * 3.4 * k); n.sy.kick(-3 * k); n.sx.kick(1.4 * k) }) })
      f.ack = !f.ack; if (f.ack) f.side = s; const to = f.ack ? f.side * 430 : 0, n = f.title.length; if (f.ack) f.second = [[e.place, true, 'bone', 79, 'left'], [e.bring, false, 'ash', 425, 'right']]
      f.run(function* () {
        yield Math.max(0, 347 - y) / W.speed; if (!f.ack) f.note.to = 0; const go = to || -f.side, list = f.title.map((_, i) => i); if (go > 0) list.reverse(); for (const i of list) { f.far.to[i] = to; yield .012 } // the letter in front goes first
        const a = (f.min + .5) / 60; f.light.run(u, u + W.wrap(a - u), .3, { amount: .5, hue: 1 }); yield f.ack ? B * 1.5 : B; if (f.ack) { f.note.to = 1; f.light.pour(251, 338, .35, { r: 90, hue: .5 }) } W.sound.play(f.ack ? 'open' : 'close'); yield B * 2
        const L = f.cal[0].long; for (let i = f.min; i < Math.min(60, f.min + L); i++) { f.def.aim(f, i); f.pop.kick(i, f.ack ? 420 : -260); f.glow[i] = .6; if (i % 3 === 0) yield .016 }
      }, 'swap')
    },
    hold(f, x, y) { f.at = [x, y]; f.light.wear({ cols: 24 }); f.order = [0, 1, 2].sort((a, b) => Math.abs(101 + a * 104 - y) - Math.abs(101 + b * 104 - y)); f.card.jump(0); f.run(function* () { yield B; for (const i of f.order) { f.card.to[i] = 1; f.light.pour(251, 101 + i * 104, .4, { r: 110, hue: .8 - i * .3, vx: 240 }); W.sound.play('tick'); yield B * 1.6 } }, 'cards') },
    lift(f) { f.light.wear({ cols: 60 }); f.stop('cards'); f.card.aim(0) },

    draw(f, g) {
      const st = f.stretch ? f.stretch.x : 0
      g.ring(60, i => { const r = f.rows.x[i], t = f.tone.x[i]; return r < .05 ? null : { c: Math.abs(t - ASH) < .03 ? 'ash' : W.shade(t), rows: Math.min(5, r), e: f.glow[i], push: W.soften(f.ring.x[i] + f.pop.x[i], 7), grow: i ? 0 : st } }, { shift: f.flow.x })
      if (!f.open) g.put({ y: 173, sx: f.plate.x }, () => { const y = 54 + 238 * f.street.x; g.poly([f.street.x < .02 ? [[54, 54, 22], [448, 54, 22], [448, 292, 22], [54, 292, 22]] : [[54, 54, 22], [246, 54, 14], [246, y, 5], [256, y, 5], [256, 54, 14], [448, 54, 22], [448, 292, 22], [54, 292, 22]]], { bend: 'core', e: .12 }) })
      else f.num.forEach((n, i) => { const k = 1 - .05 * f.sink.x[i], r = i * f.room.x; n.draw(g, SET[i], { dx: f.lean.x[i * 3], dy: f.lean.x[i * 3 + 1] + 22 * r, rot: f.lean.x[i * 3 + 2], sx: k * (1 + .02 * r) * W.snug(n), sy: k * (1 - .17 * r) }) })
      if (f.drop.on) { const h = f.drop, [a, b] = W.stretch(Math.hypot(h.vx, h.vy), 1.3); g.die(h.x - 11, h.y - 24, 22, 48, { r: 5, e: 1, sx: b, sy: a, rot: -Math.atan2(h.vx, Math.max(200, h.vy)) }) }
      f.title.forEach((l, i) => { const d = f.far.x[i], p = lane(l.x + l.w / 2 + d), a = 1 - W.smooth(.05, 1.15, p.out); if (a < .02) return; const [s, t] = W.stretch(f.far.v[i], .28); g.put({ x: 0, y: 0, dx: p.x, dy: p.y, rot: p.rot, a }, () => g.text(l.ch, 0, 0, 38, { bold: l.bold, c: l.c, sx: s * (1 - .25 * W.clamp(p.out)), sy: t * (1 - .25 * W.clamp(p.out)) })) })
      if (f.second && f.note.x > .02) f.second.forEach(([s, bold, c, x, align], j) => { const q = W.clamp(f.note.x * 1.25 - j * .25, 0, 1.2), z = 1 + (1 - q) * .55; g.soft((1 - W.clamp(q)) * W.blur.layer, () => g.put({ x, y: 336, dy: (1 - q) * 14, sx: z, a: W.smooth(0, .75, q) }, () => g.text(s, x, 347, 36, { bold, c, align }))) })
      f.sparks.draw(g)
    },

    // the day: three dies, built up from the finger. The first one is lit, it is the one the number counts for
    below(f, g) {
      const k = f.depth, d = f.dev.now, h = d.getHours(), u = W.rimOf(...f.at), hours = f.cal.map(e => e.at.getHours())
      for (let i = 0; i < 3; i++) { const q = f.card.x[i]; if (q < .02) continue; const e = f.cal[i], y = 54 + i * 104, s = .55 + .45 * q, dy = (1 - q) * W.clamp(f.at[1] - y - 47, -90, 90), on = i === 0; g.die(54, y, 394, 94, { c: on ? 'bone' : 'dim', r: 20, bend: 'core', sx: s, sy: s * (2 - q) ** .4, dy, a: W.clamp(q * 1.6), e: W.clamp(1 - q) * .4 }); const a = W.smooth(.6, 1, q); if (a > .02) g.put({ y: y + 47, dy: dy + (1 - a) * 12, a }, () => { g.text(hm(e.at), 82, y + 60, 36, { align: 'left', bold: true, c: on ? 'black' : 'bone' }); g.text(e.title, 420, y + 60, 36, { align: 'right', c: on ? 'black' : 'bone' }) }) }
      const at = i => W.smooth(0, .35, k * 1.35 - Math.abs(W.wrap((i + .5) / 24 - u)) * 1.9); g.ring(24, i => { const q = at(i); if (q < .01) return null; const n = hours.indexOf(i); return { c: n === 0 ? 'bone' : n > 0 ? 'ash' : 'dim', rows: n >= 0 ? 5 : i < h ? 1 : 2, push: (1 - q) * -22, a: q, e: n >= 0 ? (1 - q) * .8 : 0 } }, { gap: 5 })
    },
  })
})()
