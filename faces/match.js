// Match. Health is the number and its level, 30 rounds are the rim. Only counters: dies and numbers.
// The first round always stands at the top middle, that is the place it leaves from: away from you, over the front edge.
// Steps of a click: 1 light runs from the mouse side to the top, 2 the first round heals to one solid die and draws back, 3 it shoots out over the edge, stretched, 4 light spreads from that place, the ring and the number recoil, 5 the ring turns on by one step.
// Steps of a reload: 1 light at the mouse side, 2 rounds come in there and run along the rim one behind the other, 3 each one lands with a rattle, 4 the ring turns back half a step and locks, the shock runs through everything.
// Steps of a hit (tap): 1 the glass dents under the finger, a ripple runs out, 2 the digits are pushed away and split along their streets, 3 the level drops and sloshes, 4 the streets close, 5 the digits that changed are cut.
// Steps of the end: 1 the number heals to solid dies, 2 it is cut into 240 small ones, 3 they fall, the nearest first, and bounce off the rim, 4 the ring goes dark, 5 power comes through the cable, the dies fly back up, 6 they heal, 100 is cut, 7 the level rises, the ring fills from the cable, everything locks.
(() => {
  const W = WAFER, { clamp, smooth, mix } = W, core = W.bend(W.C0), TOP = 54, HIGH = 238, M = 30, SEA = 27, GAPS = 5 / W.LEN / 2, MUZZLE = .5 / M, BC = 20, BR = 12
  const outline = (g, n, place, o, dots) => { let p = null; const pen = { trace: g.trace, paint(q) { p = q }, dot(...a) { dots.push(a) } }; n.draw({ digit(ch, pl, q) { W.Pen.prototype.digit.call(pen, ch, pl, q) } }, place, o); return p }
  const place = (z, d) => { const A = d ? W.set.Pair[d - 1] : [W.C0, W.C0, 0, HIGH, 11, 2], B = W.set.Triple[d]; return [0, 1, 2, 3, 4, 5].map(k => mix(A[k], B[k], k === 2 ? Math.max(0, z) : z)).concat('core') }
  const union = (g, p, c, e, a = 1) => { for (const x of g.both) { x.globalAlpha = g.alpha * a; x.fillStyle = x === g.c ? W.color[c] : `rgb(${clamp(e) * 255 | 0} ${c === 'limit' ? 255 : 0} 0)`; x.fill(p) } }

  const flood = (f, a, o) => { if (!W.reduced()) f.light.flood(a, o) } // no floods for people who asked for less motion
  W.face({
    id: 'match', name: 'Match', film: { cols: M },
    init(f) {
      const m = f.dev.match; f.num = [0, 1, 2].map(() => f.add(new W.Numeral('0'))); f.three = f.spring(m.health > 99 ? 1 : 0, { k: 200, z: .66 }); f.level = f.spring(m.health / 100, { k: 46, z: .62 }); f.sea = f.field(SEA, 0, { k: 34, z: .16 }, { link: 620 }); f.split = f.spring(0, { k: 330, z: .42 }); f.ox = f.spring(0, 'die'); f.oy = f.spring(0, 'die'); f.heart = f.spring(0, 'die'); f.squeeze = f.spring(0, 'key'); f.px = 251; f.py = 173; f.hits = []
      f.turn = f.spring(0, 'wheel'); f.push = f.field(M, 0, 'bead', { link: 900, ring: true }); f.grow = f.field(M, 1, { k: 500, z: .62 }); f.glow = new Float32Array(M); f.power = new Float32Array(M).fill(1); f.shots = []; f.train = []; f.wait = 0; f.dry = f.add(new W.Glow(.03, .3)); f.hand = null
      f.bits = null; f.dead = f.weak = false; f.pulse = 0; f.lub = 0; f.score = f.spring(1, 'die'); f.word = f.spring(1, 'sheet'); f.count = { fired: 0, hit: 0, dead: 0 }; f.seed = 3; f.def.write(f, m.health, true)
    },
    write(f, v, jump) { f.told = v; const z = v > 99 ? 1 : 0, s = String(v).padStart(3, '0'); f.three.to = z; if (jump) f.three.jump(z); f.num.forEach((n, i) => { if (!i && !z) return; jump ? n.jump(s[i]) : n.set(s[i], { delay: (2 - i) * W.beat * 1.4 }) }) },
    rest(f) {
      const m = f.dev.match; for (const n of ['reload', 'end', 'cut', 'rim', 'hit', 'dry']) f.stop(n); f.bits = null; f.dead = f.weak = false; f.shots.length = f.train.length = f.hits.length = 0; f.hand = null; f.power.fill(1); f.grow.jump(1); f.turn.jump(0); f.split.jump(0); f.word.jump(1); if (m.health < 1) { m.health = 100; m.ammo = M } f.def.write(f, m.health, true); f.level.jump(m.health / 100)
    },
    enter(f, via) {
      const m = f.dev.match, seen = via === 'roll' && Math.abs(f.dongle.x.x) > 12 || via === 'rise'; f.away = false; f.def.rest(f)
      if (seen) { for (let i = 0; i < M; i++) f.push.kick(i, 160); f.sea.poke(.1, 160, .2); return }
      // 1 light at the mouse side, 2 the rounds are pushed in from there both ways, 3 four beats later the level rises in the dark dies and sloshes, 4 the number is cut
      const s = String(m.health).padStart(3, '0'); f.power.fill(0); f.level.jump(-.05); f.num.forEach(n => { n.jump(''); n.cut.jump(0) }); f.light.pour(488, 205, .6, { r: 40, vx: -500 }); flood(f, .5, { u: W.source.mouse.u })
      f.run(function* () { for (let k = 0; k <= 15; k++) { for (const i of [7 + k, 7 - k]) { const j = (i + M) % M; f.power[j] = 1; f.push.kick(j, 330); if (j < m.ammo) f.glow[j] = .7 } yield .024 } }, 'rim')
      f.run(function* () { yield W.beat * 2; f.light.pour(251, 330, .45, { r: 80, vy: -700 }); f.level.to = m.health / 100; f.level.kick(3.4); f.sea.poke(.9, -300, .25); yield W.beat * 4; for (let i = 0; i < 3; i++) { f.num[i].set(s[i]); f.num[i].sx.kick(1); f.num[i].sy.kick(1); yield W.beat * 1.4 } }, 'cut')
    },
    leave(f) { f.hand = null; f.away = true },
    // ---------- the magazine
    click(f, right, down) { if (!down || f.dead) return; if (right) return f.def.reload(f); f.def.fire(f) },
    fire(f) {
      const m = f.dev.match; f.stop('reload'); f.train.forEach(t => t.n--); f.light.run(.25, .02, .1, { amount: .5, r: 20 })
      if (m.ammo < 1) { // nothing left: the ring tries to turn, cannot, and the empty place blinks
        f.train.forEach(t => t.n++); f.dry.hit(1); f.turn.kick(17); f.run(function* () { yield W.beat * .6; f.turn.kick(-25); f.push.kick(0, 260); f.push.kick(1, -120); f.push.kick(29, -120); f.ox.kick(110) }, 'dry'); W.sound.play('error'); return
      }
      m.ammo--; f.count.fired++; f.shots.push({ t: 0, v: 0, s: 0, lit: m.ammo ? 'bone' : 'limit' }); if (f.shots.length > 8) f.shots.shift()
      const shift = a => { const z = a[0]; for (let i = 0; i < M - 1; i++) a[i] = a[i + 1]; a[M - 1] = z }; for (const a of [f.push.x, f.push.v, f.grow.x, f.grow.v, f.glow]) shift(a); f.grow.x[M - 1] = 0; f.grow.v[M - 1] = 0; f.glow[M - 1] = 0; f.turn.x += 1; f.wait = .05
    },
    left(f) { // the moment a round goes over the edge
      f.light.pour(259, 8, 1.1, { r: 42, vy: -700, bump: 1.8 }); for (const [i, e] of [[0, 1], [M - 1, .9], [1, .6], [M - 2, .5], [2, .3], [M - 3, .25]]) f.glow[i] = Math.max(f.glow[i], e); f.light.run(MUZZLE, MUZZLE + .13, .3, { amount: .5, r: 22 }); f.light.run(MUZZLE, MUZZLE - .13, .3, { amount: .5, r: 22 }); f.push.poke(MUZZLE, W.reduced() ? 60 : 520, .06); f.oy.kick(W.reduced() ? 0 : 360); f.sea.poke(.5, 120, .3); f.num.forEach((n, i) => { n.sy.kick(-.7); n.sx.kick(.4) })
    },
    load(f, u) { const n = f.dev.match.ammo + f.train.length; if (n >= M) return false; const to = (n + .5) / M, d = to - u; f.train.push({ n, u0: u, d: u > .24 && u < .26 ? d : W.wrap(d), t: 0, len: .1 + Math.abs(d) * .34 }); return true },
    reload(f) {
      if (f.playing('reload') || f.dev.match.ammo + f.train.length >= M) { if (!f.playing('reload')) { f.turn.kick(7); f.push.poke(.25, 160, .05) } return } const n = M - f.dev.match.ammo, gap = clamp(.72 / n, .024, .06); f.light.pour(490, 205, .7, { r: 40, vx: -600, bump: 1 })
      f.run(function* () { yield W.beat; while (f.def.load(f, .25)) yield gap; yield () => !f.train.length; yield W.beat; f.turn.kick(-34); f.light.run(.25, .75, .4, { amount: .45, r: 26 }); f.light.run(.25, -.25, .4, { amount: .45, r: 26 }); yield W.beat * 1.6; f.def.lock(f) }, 'reload')
    },
    lock(f) { f.turn.kick(32); for (let i = 0; i < M; i++) { f.push.kick(i, W.reduced() ? 60 : 280); f.glow[i] = Math.max(f.glow[i], .5) } f.light.ripple(480, 205, 2, { r: 34, amount: .3 }); f.num.forEach(n => { n.sx.kick(-1.4); n.sy.kick(1.6) }); f.sea.poke(1, 260, .3); W.sound.play('close') },
    // a finger along the rim pushes rounds in by hand
    grab(f, x, y, dx, dy) { if (f.dead || W.edge(x, y) > 62 || !W.along(x, y, dx, dy)) return false; f.stop('reload'); f.hand = { u: W.rimOf(x, y), sum: 0, n: 0 }; return true },
    drag(f, x, y) { const H = f.hand; if (!H) return; const u = W.rimOf(x, y); H.sum += Math.abs(W.wrap(u - H.u)) * M * 1.5; H.u = u; f.push.poke(u, 120, .03); while (H.sum > 1) { H.sum--; if (f.def.load(f, u)) H.n++ } },
    dragEnd(f) { const H = f.hand; f.hand = null; if (H && H.n) f.def.reload(f) || f.dev.match.ammo + f.train.length >= M && f.run(function* () { yield () => !f.train.length; f.def.lock(f) }, 'reload') },
    // ---------- health
    press(f, x, y) { f.px = x; f.py = y; f.squeeze.to = 1 }, // the glass gives a little as soon as the finger is there
    tap(f, x, y) {
      const m = f.dev.match; if (f.dead) return false; if (W.edge(x, y) < 50) { f.push.poke(W.rimOf(x, y), 420, .05); return }
      const hurt = 8 + Math.floor(Math.random() * 13), far = Math.hypot(251 - x, 173 - y) + 40, soft = W.reduced() ? .3 : 1; m.health = Math.max(0, m.health - hurt); f.count.hit++; f.hits.push({ x, y, t: 0, a: soft }); if (f.hits.length > 4) f.hits.shift(); f.light.ripple(x, y, 3, { r: 34, amount: .55 }); f.push.poke(W.rimOf(x, y), 460 * soft, .08); W.sound.play('land')
      f.run(function* () { yield W.beat * .7; f.split.kick(460 * soft); f.ox.kick((251 - x) / far * 420 * soft); f.oy.kick((173 - y) / far * 420 * soft) })
      if (m.health < 1) return f.def.end(f, x, y)
      f.run(function* () { yield W.beat * 1.6; f.level.to = m.health / 100; f.level.kick(-.7); f.sea.poke(x / W.W, 640, .12); f.sea.poke(clamp(1 - x / W.W, .1, .9), -260, .2); yield W.beat * 3.4; f.def.write(f, m.health) }, 'hit')
    },
    end(f, x, y) {
      const m = f.dev.match; f.dead = f.weak = true; f.count.dead++; f.stop('hit'); f.stop('reload'); f.stop('cut'); f.hand = null; W.sound.play('lost')
      f.run(function* () {
        f.num.forEach(n => n.set('', { fast: true })); f.level.to = -.02; yield W.beat * 2.6; f.light.pour(x, y, .6, { r: 50 }); f.def.dice(f, x, y); const u = W.rimOf(x, y); f.train.length = 0
        for (let k = 0; k <= 15; k++) { for (const d of [k, -k]) { const i = ((Math.floor(u * M) + d) % M + M) % M; f.power[i] = 0; f.push.kick(i, -160) } yield .03 }
        yield W.beat * 3; m.them++; f.score.kick(9); m.ammo = 0; yield W.beat * 15
        flood(f, .8, { u: W.source.cable.u }); f.light.pour(251, 396, 1, { r: 60, vy: -1000, bump: 2 }); W.sound.play('charge'); f.weak = false; for (const b of f.bits) { b.mode = 2; b.x = 251 + (b.hx - 251) * .7; b.y = 424 + b.r * 30; b.vx = b.vy = 0; b.w = 0; b.a = (b.r - .5) * 3; b.wait = (1 - (b.hy - TOP) / HIGH) * .34 + Math.abs(b.hx - 251) / 251 * .1; b.lit = 1 } yield W.beat * 2
        f.run(function* () { for (let k = 0; k <= 15; k++) { for (const i of [15 + k, 14 - k]) if (i >= 0 && i < M) { f.power[i] = 1; f.glow[i] = .8; f.push.kick(i, 320) } m.ammo = Math.min(M, k * 2); yield .034 } m.ammo = M }, 'rim')
        yield W.beat * 11; m.health = 100; f.bits = null; f.three.jump(1); f.num.forEach((n, i) => { n.jump(''); n.cut.jump(0); n.sx.kick(2.4); n.sy.kick(2.4) }); f.level.jump(1); f.light.ripple(251, 173, 2.2, { r: 70, amount: .5 }); W.sound.play('cut'); f.num.forEach((n, i) => n.set('100'[i], { delay: W.beat * (1 + i * 1.4) })); yield W.beat * 4; f.level.kick(-1.6); f.sea.poke(.2, 420, .2); f.def.lock(f); f.dead = false
      }, 'end')
    },
    dice(f, x, y) { // the block of digits as small dies
      const Y = TOP + HIGH * (1 - clamp(f.last)); f.bits = []; for (let r = 0; r < BR; r++) for (let c = 0; c < BC; c++) { const hx0 = 54 + (c + .5) / BC * 394, hy0 = TOP + (r + .5) / BR * HIGH, [hx, hy] = core(hx0, hy0), i = r * BC + c, q = W.hash(i + f.seed), d = Math.hypot(hx - x, hy - y) + 20; f.bits.push({ hx, hy, x: hx, y: hy, r: q, a: 0, w: (W.hash(i * 3 + 1) - .5) * 14, vx: (hx - x) / d * 210 * Math.exp(-d / 190) + (q - .5) * 60, vy: -Math.exp(-d / 120) * 260 - q * 40, wait: d / W.speed * 1.1 + q * .05, mode: 1, hop: 0, lit: hy > Y ? 1 : 0 }) } f.seed++
    },
    tick(f, dt) {
      if (f.away && f.dongle.cur !== f && !f.dongle.tr) { f.away = false; f.def.rest(f) } // pulled in by a finger: it has to look calm before it is entered
      const m = f.dev.match, fade = Math.exp(-dt / .32); for (let i = 0; i < M; i++) f.glow[i] *= fade; if (!f.dongle.g) f.squeeze.to = 0; if (!f.dead) f.last = f.level.x
      f.wait -= dt; f.turn.to = f.wait > 0 ? Math.max(0, Math.round(f.turn.x)) : 0; for (const h of f.hits) h.t += dt; f.hits = f.hits.filter(h => h.t < 1.2)
      for (const s of f.shots) { const was = s.t; s.t += dt; if (s.t < .05) s.v = 13 * Math.sin(s.t / .05 * Math.PI / 2); else { if (was < .05) f.def.left(f); s.s = Math.min(1700, s.s + 14000 * dt + 200); s.v -= s.s * dt } } f.shots = f.shots.filter(s => s.v > -110)
      for (const t of f.train) { t.t += dt; if (t.t >= t.len && t === f.train[0] && !f.dead) { const i = m.ammo; m.ammo = Math.min(M, m.ammo + 1); f.glow[i] = 1; f.grow.x[i] = .7; f.push.kick(i, 420); f.turn.kick(i % 2 ? 2.6 : -2.6); f.ox.kick(i % 2 ? 26 : -26); t.done = true; if (i % 3 === 0) { const p = W.rim((i + .5) / M, 24); f.light.pour(p[0], p[1], .22, { r: 22 }); W.sound.play('tick') } } } f.train = f.train.filter(t => !t.done)
      if (f.bits) for (const b of f.bits) { b.wait -= dt; if (b.wait > 0) continue; if (b.mode === 1) { b.vy += 2100 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; if (!b.hop && b.y > 346 && b.vy > 0) { b.hop = 1; b.vy *= -.28 - b.r * .14; b.vx += (b.r - .5) * 220; b.w *= -1.4; if (b.r > .6) f.push.kick(Math.floor(W.rimOf(b.x, 405) * M), 90) } } else { const k = 150, c = 2 * .72 * Math.sqrt(k); for (let n = 4, h = dt / 4; n-- > 0;) { b.vx += (k * (b.hx - b.x) - c * b.vx) * h; b.vy += (k * (b.hy - b.y) - c * b.vy) * h; b.w += (-k * b.a - c * b.w) * h; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h } } }
      if (m.health > 0 && m.health < 25 && !f.dead) { f.pulse += dt / mix(.86, 1.25, m.health / 25); if (f.pulse > 1) { f.pulse -= 1; f.lub = 1; f.heart.kick(W.reduced() ? 6 : 23); f.light.pour(251, 300, .15, { r: 90, bump: .5 }); f.sea.poke(.5, 90, .3) } else if (f.lub && f.pulse > .17) { f.lub = 0; f.heart.kick(W.reduced() ? 4 : 15); f.push.poke(.5, 110, .2) } } else f.pulse = .7
      if (!f.dead && !f.playing('hit') && !f.playing('cut')) { f.level.to = m.health / 100; if (m.health !== f.told) f.def.write(f, m.health) } // health set from outside
      if (!f.dead) { m.clock -= dt; if (m.clock <= 0) { m.clock = 100; m.us++; f.score.kick(9); f.light.run(.5, .72, .4, { amount: .5 }) } }
    },
    draw(f, g) {
      const m = f.dev.match, low = f.dead ? f.weak : m.health < 25, T = f.turn.x
      g.ring(M, i => { const on = i < m.ammo && f.power[i] > .5, last = !f.dead && (m.ammo === 1 && i === 0); return { c: last ? 'limit' : on ? 'bone' : 'dim', e: f.glow[i], push: f.push.x[i], rows: 5 * clamp(f.grow.x[i]), a: f.dead && f.power[i] < .5 ? .45 : 1 } }, { gap: 5, shift: T })
      if (m.ammo === 0 && !f.dead) g.ring(M, i => i ? null : { c: 'limit', rows: 1, push: f.push.x[0] }, { gap: 5, shift: T }); if (f.dry.x > .02) g.ring(M, i => i ? null : { c: 'limit', rows: 5, a: f.dry.x, push: f.push.x[0] }, { gap: 5, shift: T })
      const hw = .5 / M - GAPS
      for (const t of f.train) { const q = clamp(t.t / t.len), E = 1 - (1 - q) ** 1.7, come = clamp(q * 3.2), u = t.u0 + t.d * E, st = 1 + .9 * Math.sin(Math.PI * q) * clamp(Math.abs(t.d) * 5), P = new Path2D(), v = (1 - come) * -50; W.cell(P, u - hw * st, u + hw * st, Math.max(.6, v + 1.5), Math.max(1, v + 46 / st ** .4), 4); g.paint(P, { c: 'bone', e: .75 }) }
      for (const s of f.shots) { const [l, w] = W.stretch(s.s * 1.5, 1), P = new Path2D(), a = Math.max(.6, s.v + 1.5), b = s.v + 46 * (s.t < .05 ? 1 - s.v / 60 : l); if (b < 1.5) continue; W.cell(P, MUZZLE - hw * w * (s.t < .05 ? 1 + s.v / 90 : 1), MUZZLE + hw * w * (s.t < .05 ? 1 + s.v / 90 : 1), a, b, 5); g.paint(P, { c: s.lit, e: s.t < .05 ? .4 : 1 }) }
      // the number
      if (f.bits) { const p = [new Path2D(), new Path2D()], A = 394 / BC / 2 - .8, B = HIGH / BR / 2 - .8; for (const b of f.bits) { if (b.y > 440 || b.mode === 2 && b.wait > 0) continue; const c = Math.cos(b.a), s = Math.sin(b.a), v = W.stretch(b.vy, .7), sx = A * v[1], sy = B * v[0], P = p[b.lit], V = (x, y) => [b.x + x * c - y * s, b.y + x * s + y * c], k = 3; P.moveTo(...V(-sx + k, -sy)); P.lineTo(...V(sx - k, -sy)); P.quadraticCurveTo(...V(sx, -sy), ...V(sx, -sy + k)); P.lineTo(...V(sx, sy - k)); P.quadraticCurveTo(...V(sx, sy), ...V(sx - k, sy)); P.lineTo(...V(-sx + k, sy)); P.quadraticCurveTo(...V(-sx, sy), ...V(-sx, sy - k)); P.lineTo(...V(-sx, -sy + k)); P.quadraticCurveTo(...V(-sx, -sy), ...V(-sx + k, -sy)) } union(g, p[0], 'dim', 0); union(g, p[1], low ? 'limit' : 'bone', f.bits[0].mode === 2 ? .25 : 0) }
      else {
        const S = clamp(f.split.x, -14, 28), P = Math.max(0, f.squeeze.x), hits = f.hits, z = f.three.x, moved = Math.abs(S) > .15 || P > .01 || hits.length || Math.abs(f.ox.x) + Math.abs(f.oy.x) > .1
        const bend = moved ? (x, y) => { // the glass gives: away from the finger, and apart along the streets
          const v = (y - TOP) / HIGH, a = smooth(.3, .37, v), b = smooth(.63, .7, v); let [X, Y] = core(x, y); X += f.ox.x + S * .34 * (a - b) * (x > 251 ? 1 : -1); Y += f.oy.x + S * .5 * (a + b - 1)
          if (P > .01) { const dx = X - f.px, dy = Y - f.py, d = Math.hypot(dx, dy) + .1, k = -8 * P * Math.exp(-d * d / 3600) * Math.min(1, d / 14); X += dx / d * k; Y += dy / d * k }
          for (const h of hits) { const dx = X - h.x, dy = Y - h.y, d = Math.hypot(dx, dy) + .1, r = (d - h.t * W.speed * .8) / 48, k = h.a * (17 * Math.exp(-r * r - h.t * 3.4) - 20 * Math.exp(-d * d / 4200 - h.t * 9)) * Math.min(1, d / 16); X += dx / d * k; Y += dy / d * k } return [X, Y] } : 'core'; if (moved) bend.corner = core.corner
        const all = new Path2D(), dots = [], beat = f.heart.x * .05; for (let d = 0; d < 3; d++) { const p = place(z, d); if (p[2] < 14) continue; const side = z > .5 ? d - 1 : d === 2 ? .5 : -.5, q = outline(g, f.num[d], p, { bend, street: p[4] + Math.max(-4, S), step: moved ? 13 : 26, x: side * S * .7, sx: 1 + beat, sy: 1 + beat }, dots); if (q) all.addPath(q) }
        g.paint(all, { c: 'dim' }); const y0 = TOP + HIGH * (1 - f.level.x) + f.oy.x, sea = f.sea.x, wave = x => { const u = clamp(x / W.W) * (SEA - 1), i = Math.min(SEA - 2, Math.floor(u)); return y0 + mix(sea[i], sea[i + 1], u - i) }
        const e = Math.max(...f.num.map(n => n.glow.x)) * .6; if (f.level.x > .001) g.pour(wave, () => g.paint(all, { c: low ? 'limit' : 'bone', e: low ? f.heart.x * .7 : e })); for (const [x, y, r, o] of dots) g.dot(x, y, r, o)
      }
      const c = Math.max(0, Math.ceil(m.clock)), s = f.score.x; g.text(m.us + ' : ' + m.them, 78, 346, 38, { align: 'left', bold: true, sy: s, sx: 2 - s }); g.text(Math.floor(c / 60) + ':' + String(c % 60).padStart(2, '0'), 424, 346, 38, { align: 'right', c: c <= 10 ? 'limit' : 'ash' })
    },
    // one layer down: what was counted since you plugged in
    below(f, g) {
      const k = f.depth, C = f.count; g.ring(M, i => { const on = smooth(0, .3, k * 1.5 - Math.abs(W.wrap((i + .5) / M - .25)) * 2); return { c: C.fired && i <= (C.fired - 1) % M ? 'bone' : 'dim', push: (1 - on) * -20, a: on } }, { gap: 5 })
      for (const [x, v, s] of [[152, C.fired, 'fired'], [350, C.hit, 'hits taken']]) { g.text(String(v), x, 222, 96, { bold: true, w: 180 }); g.text(s, x, 270, 34, { c: 'ash' }) }
    },
  })
})()
