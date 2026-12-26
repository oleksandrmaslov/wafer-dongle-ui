// Edit. The same board, every die loose. The one in the hand floats above the others and shines on them, they roll over the edge to make room.
(() => {
  const W = window.WAFER, { clamp, mix } = W, IDLE = 2.5, TILT = -.105
  W.face({
    id: 'edit', name: 'Edit', film: { cols: 0, seed: 53 },
    init(f) { f.b = W.board(f.dongle); f.quiet = 0; f.lastDie = null },
    // ---------- coming in: 1 a wave runs out from the finger, 2 every street gets wider, 3 the dies begin to breathe, 4 the held one is already in the hand
    enter(f) {
      const b = f.b, l = b.lifted; b.lifted = null; f.quiet = 0; f.locking = false; f.lastDie = l?.id || b.sel; f.stop('lock'); if (!l) { b.wet = b.dropping = false; b.sync(); b.each(o => o.ink.to = o.id === b.sel ? 1 : 0) } const m = l ? [l.x, l.y] : b.mid(b.at(b.sel))
      if (l) f.def.pick(f, l.id, l.x, l.y); b.each((o, i) => { const c = b.mid(i), d = Math.hypot(c[0] - m[0], c[1] - m[1]); b.sc.run(function* () { yield d / W.speed; if (f.locking) return; o.pad.to = W.board.LOOSE; o.pad.kick(50); o.loose.to = 1; o.glow.hit(.2) }) })
    },
    leave(f) { f.light.calm = 1; const b = f.b; if (b.hand) { b.hand.o.k.jump(1); b.hand.o.L.jump(b.at(b.hand.o.id)); b.hand = null } b.each(o => { o.pad.to = W.board.PAD; o.loose.to = 0; o.rot.to = 0 }); f.stop('lock') },
    // ---------- pick up: 1 the orange wells up under the finger, 2 the die comes off the sheet and turns, 3 the others feel it
    pick(f, id, x, y) {
      const b = f.b, i = b.at(id); if (i < 0) return; const o = b.die(id), m = b.mid(i); if (b.hand) f.def.settle(f); f.stop('lock'); f.locking = false; const S = (x, t) => new W.Spring(x, t); f.gx = (m[0] - x) * .4; f.gy = (m[1] - y) * .4 - 8
      b.hand = { o, x: S(m[0], { k: 430, z: .72 }), y: S(m[1], { k: 430, z: .72 }), s: S(.94, { k: 420, z: .5 }), at: i }; b.hand.s.to = 1; b.pour(id, x, y); o.k.to = 0; o.k.tune({ k: 420, z: .8 }); o.rot.to = TILT; o.s.jump(1); o.lit.to = 0; f.def.aim(f, x, y); f.light.ripple(m[0], m[1], 1.8, { r: 36, amount: .4 }); b.shock(m[0], m[1], .7, id); W.sound.play('lift'); f.lastDie = id
    },
    aim(f, x, y) { const h = f.b.hand; if (!h) return; h.x.to = x + f.gx; h.y.to = y + f.gy },
    // the place under the hand has changed: the others close the gap and open a new one, one after the other
    place(f, to, id) {
      const b = f.b, a = b.order, i = b.at(id); if (i < 0 || to === i || to < 0 || to >= b.n) return; a.splice(i, 1); a.splice(to, 0, id); let k = 0; const up = to > i
      for (let j = up ? i : i - 1; up ? j < to : j >= to; up ? j++ : j--) { const o = b.die(a[up ? j : j + 1]), at = up ? j : j + 1; b.sc.run(function* () { yield k * .035; o.L.to = b.at(o.id); o.glow.hit(.3); const p = b.mid(at); f.light.push(p[0], p[1], (up ? -1 : 1) * 500, 0, { r: 60, amount: .08 }) }.bind(null), 'go' + o.id); k++ }
      W.sound.play('tick', { gain: .8, pitch: 1 + to * .03 }); f.dongle.emit('order', a)
    },
    // ---------- let go: 1 it falls to the nearest place, 2 it lands flat and gives, 3 a ripple runs out, 4 the shock goes through the neighbours
    drop(f) {
      const b = f.b, h = b.hand; f.quiet = 0; if (!h || h.free) return; h.free = true; const o = h.o, i = b.at(o.id), m = b.mid(i); o.L.jump(i); h.x.to = m[0]; h.y.to = m[1]; o.k.tune({ k: 300, z: .7 }); o.k.to = 1; o.rot.to = 0; f.light.pour(m[0], m[1], .3, { r: 70 })
      f.run(function* () { yield () => o.k.x > .9 || b.hand !== h; if (b.hand !== h) return; o.sq.kick(2.7); o.s.kick(-1.6); o.glow.hit(.5); f.light.ripple(m[0], m[1], 2.6, { r: 40, amount: .4 }); b.shock(m[0], m[1], 1.15, o.id); b.ring(m[0], m[1], .26); W.sound.play('land'); yield () => o.k.rest || b.hand !== h; if (b.hand === h) { o.k.jump(1); b.hand = null } }, 'drop')
    },
    settle(f) { const h = f.b.hand; if (!h) return; f.stop('drop'); h.o.k.jump(1); h.o.L.jump(f.b.at(h.o.id)); h.o.rot.to = 0; f.b.hand = null },
    // ---------- lock: 1 light spreads from the last die, 2 street by street closes, 3 everything lies still, 4 the board is back
    lock(f, x, y) {
      if (f.locking || f.b.hand && !f.b.hand.free) return; f.locking = true; const b = f.b, m = x === undefined ? b.mid(b.at(f.lastDie)) : [x, y]; f.light.ripple(m[0], m[1], 2, { r: 40, amount: .35 }); W.sound.play('close')
      f.run(function* () { b.each((o, i) => { const c = b.mid(i), d = Math.hypot(c[0] - m[0], c[1] - m[1]); b.sc.run(function* () { yield d / W.speed * 1.3; if (!f.locking) return; o.loose.to = 0; o.pad.to = W.board.PAD; o.pad.kick(-90); o.s.kick(1.4); o.glow.hit(.4) }) }); yield W.beat * 5; if (!W.reduced()) f.light.flood(.16, { u: W.rimOf(m[0], m[1]) }); yield W.beat * 4; f.def.settle(f); f.locking = false; if (f.dongle.cur === f) { const F = f.dongle.get('faces'); F.fromEdit = true; f.dongle.go('faces', { via: 'none' }) } }, 'lock')
    },
    // ---------- every frame
    tick(f, dt) {
      const b = f.b, h = b.hand; b.step(dt); f.light.calm = 1.5; if ((f.quiet += dt) > IDLE && !f.dongle.g && !f.locking) f.def.lock(f)
      if (!h || h.free) return; f.quiet = 0; const v = h.x.v, x = h.x.x, y = h.y.x, o = h.o; o.ox = x - f.gx; o.oy = y - f.gy; o.rot.to = TILT + clamp(v / 3200, -.34, .34); let best = 0, bd = 1e9; for (let i = 0; i < b.n; i++) { const m = b.mid(i), d = Math.hypot(m[0] - x, m[1] - y) - (i === b.at(o.id) ? 16 : 0); if (d < bd) { bd = d; best = i } } f.def.place(f, best, o.id)
      const sp = Math.min(1, Math.hypot(v, h.y.v) / 1200); f.light.pour(x, y, (.018 + .05 * sp), { r: 104, vx: v * .3, vy: h.y.v * .3 }) // it shines on what lies under it
      b.each(q => { if (q === o) return; const m = b.mid(q.L.to), d = Math.hypot(m[0] - x, m[1] - y); q.glow.to = .3 * Math.exp(-(d * d) / 26000) })
    },
    // ---------- input
    press(f, x, y) { f.quiet = 0; const id = f.b.idAt(x, y); if (!f.b.hand && id) { const o = f.b.die(id); o.s.to = .96; f.pressed = o } }, let(f) { if (f.pressed) f.pressed.s.to = 1; f.pressed = null },
    grab(f, x, y, dx, dy) { f.def.let(f); f.def.pick(f, f.b.idAt(x, y), x, y); f.def.aim(f, x + dx, y + dy); return true }, drag(f, x, y) { f.def.aim(f, x, y) }, dragEnd(f) { f.def.dark(f); f.def.drop(f) },
    hold(f, x, y) { f.def.let(f); f.def.pick(f, f.b.idAt(x, y), x, y); return !!f.b.hand }, holdMove(f, x, y) { f.def.aim(f, x, y) }, lift(f) { f.def.dark(f); f.def.drop(f) },
    dark(f) { f.b.each(o => { o.glow.to = 0 }) },
    tap(f, x, y) { f.def.let(f); const b = f.b, id = b.idAt(x, y); if (!id || b.onStreet(x, y) || id === b.sel) return f.def.lock(f, x, y); b.pour(id, x, y); f.lastDie = id; const o = b.die(id); o.s.kick(-3); f.light.pour(x, y, .3, { r: 50 }) }, // a street or the orange die: done. Another die: the orange goes there
    wheel(f, steps) { const b = f.b; f.quiet = 0; if (b.hand && !b.hand.free) { b.hand.o.rot.kick(-steps * 3); return } f.stop('lock'); if (f.locking) { f.locking = false; b.each(o => { o.loose.to = 1; o.pad.to = W.board.LOOSE }) } f.def.settle(f); const i = b.at(b.sel), to = clamp(i - steps, 0, b.n - 1), o = b.die(b.sel); if (to === i) { o.dx.kick(steps * -260); return } f.def.place(f, to, b.sel); o.L.to = to; o.sq.kick(1); f.lastDie = b.sel },
    draw(f, g) { f.b.draw(g) },
  })
})()
