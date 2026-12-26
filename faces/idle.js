// Idle. Two slits and a strip of light on the rim: the character of the device. It looks where the mouse is.
// How it is built: scripts and inputs only set a few plain wishes (lid, wink, blink, joy, gaze). Once per frame they are laid over each other
// into one pose per eye, and springs chase that pose. So any input may arrive in the middle of anything and nothing ever breaks.
(() => {
  const W = WAFER, CX = W.W / 2, CY = W.H / 2, HALF = 61, TAU = Math.PI * 2, BEAT = W.beat, N = 60
  const OPEN = [48, 150], LINE = [74, 9], WINK = [80, 18], BLINK = [62, 13], JOY = [88, 27] // width, height
  const SHUT = { k: 2600, z: .74 }, POP = { k: 520, z: .36 }, LEAD = { k: 980, z: .6 }, TRAIL = { k: 520, z: .62 }
  const DRUM = 168, PITCH = 2.5 // the wheel: radius of the drum in px, and the angle from one eye to the next one on it
  const COLS = 15, ROWS = 9 // the retina in the layer below
  const { clamp, mix, smooth, wrap } = W, box = (w, h, r) => [[[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]]]
  const BUSY = ['enter', 'sleep', 'wake', 'dizzy', 'plug'], chance = () => Math.random(), side = i => i ? W.source.mouse.u : W.source.mouse.u + .5

  // one point of an eye, from its own middle to its place on the glass
  const warp = (f, e, x, y) => {
    if (e.fi > .01) { const R = e.W / e.fi, q = x / R, r = R - y; x = r * Math.sin(q); y = R - r * Math.cos(q) - R * (1 - Math.cos(e.fi / 2)) * .55 } // 1 bends into an arch
    const a = (x * e.dx + y * e.dy) * e.k, b = (y * e.dx - x * e.dy) / e.k; x = e.px + a * e.dx - b * e.dy; y = e.py + a * e.dy + b * e.dx // 2 stretches along its way, thinner across
    if (f.sn) { const X = x - CX, Y = y - CY; x = CX + X * f.cs - Y * f.sn; y = CY + X * f.sn + Y * f.cs } // 3 the head tilts
    if (e.th) { const a = clamp(Math.asin(clamp((y - CY) / DRUM, -.985, .985)) + e.th, -Math.PI / 2, Math.PI / 2), c = 1 - Math.cos(a); y = CY + DRUM * Math.sin(a); x = e.px + (x - e.px) * (1 - .62 * c * c * c) } // 4 lies on the drum, narrower where it turns away
    if (Math.abs(f.dent.x) > .01) { const X = x - f.fx, Y = y - f.fy, d = Math.hypot(X, Y) || 1; if (d < 84) { const m = 1 - d / 84, p = f.dent.x * 46 * m * m * (e.near || 0); x += X / d * p; y += Y / d * p } } // 5 gives way to a finger
    return [x, y]
  }

  W.face({
    id: 'idle', name: 'Idle', film: { cols: N },
    init(f) {
      f.eyes = [-1, 1].map((s, i) => {
        const e = { i, s, x: f.spring(CX + s * HALF, LEAD), y: f.spring(CY, LEAD), w: f.spring(OPEN[0]), h: f.spring(OPEN[1]), arc: f.spring(0), ax: f.spring(0), ay: f.spring(0), ox: f.spring(0), oy: f.spring(0), st: f.spring(0, { k: 900, z: .32 }), roll: f.spring(0, i ? { k: 560, z: .7 } : { k: 380, z: .66 }), spark: f.add(new W.Glow(.03, .4)), lid: 1, how: 'die', blink: false, wink: 0, held: false, hit: -9, flash: -9, pop: -9, big: 0, near: 0, dx: 1, dy: 0, k: 1, px: CX + s * HALF, py: CY, W: 48, H: 150, fi: 0, th: 0 }
        e.warp = (x, y) => warp(f, e, x, y); return e
      })
      f.rx = f.spring(.4, 'sheet'); f.ry = f.spring(0, 'sheet'); f.nod = f.spring(0, 'float'); f.hop = f.spring(0, 'die'); f.tilt = f.spring(0, 'die'); f.dent = f.spring(0, 'die'); f.swing = f.spring(0, 'bead'); f.heavy = f.spring(0, 'sheet')
      f.rim = f.field(N, 0, 'die', { link: 260, ring: true }); f.push = f.field(N, 0, 'bead', { link: 1500, ring: true }); f.heat = new Float32Array(N); f.lit = new Float32Array(N)
      f.seen = f.field(N, 0, 'die', { link: 120 }); f.past = new Float32Array(N); f.map = new Float32Array(COLS * ROWS); f.speed = 0; f.peak = 0; f.clock = 0; f.words = 'Still'; f.sawx = .4; f.sawy = 0
      f.fx = 0; f.fy = 0; f.cs = 1; f.sn = 0; f.aimx = 0; f.aimy = 0; f.fix = 0; f.force = null; f.offx = 0; f.offy = 0; f.def.fresh(f)
    },
    fresh(f) { for (const n of ['enter', 'sleep', 'wake', 'dizzy', 'plug', 'blink', 'glance', 'wink0', 'wink1', 'boop']) f.stop(n); f.doze = 0; f.dizzy = 0; f.shake = 0; f.turned = -9; f.sgn = 0; f.joy = -9; f.pet = 0; f.born = 0; f.spin = 0; f.breath = 0; f.next = 2.4; f.force = null; f.offx = f.offy = 0; f.purr = 0; f.quiet = 0; f.wide = 0; for (const e of f.eyes) { e.blink = false; e.wink = 0; e.held = false; e.big = 0; e.how = 'die'; e.lid = 1; e.near = 0; e.ox.jump(0); e.oy.jump(0); e.ax.jump(0); e.ay.jump(0); e.roll.jump(0); e.arc.jump(0) } f.nod.jump(0); f.tilt.jump(0); f.hop.jump(0); f.dent.jump(0); f.swing.jump(0); f.heavy.jump(0); f.phase = 0 },

    // 1 light runs in from the mouse, 2 the eye next to the mouse opens, 3 the other one follows, 4 they find the mouse, 5 a blink
    enter(f, via) {
      const seen = via === 'roll' && Math.abs(f.dongle.x.x) > 12; f.def.fresh(f); if (seen) { f.run(function* () { yield BEAT * 4; f.def.blink(f) }, 'enter'); return } // its eyes were open while the finger pulled it in
       f.rim.jump(0); f.push.jump(0); f.heat.fill(0); f.force = { x: 0, y: 0 }; f.aimx = f.aimy = 0; f.rx.jump(0); f.ry.jump(0)
      for (const e of f.eyes) { e.lid = 0; e.w.jump(LINE[0]); e.h.jump(LINE[1]); e.x.jump(CX + e.s * HALF); e.y.jump(CY) }
      f.run(function* () {
        const u = W.source.mouse.u; f.light.run(u, u - .22, .42, { amount: .4, ease: 'even', r: 22 }); f.light.run(u, u + .22, .42, { amount: .4, ease: 'even', r: 22 }); yield BEAT * 3
        for (const e of [f.eyes[1], f.eyes[0]]) { e.lid = 1; e.pop = f.t; f.light.pour(e.px, e.py, .3, { r: 40, vy: -160, hue: -.12 }); yield BEAT * 1.5 }
        yield BEAT * 3; f.force = null; yield BEAT * 9; f.def.blink(f)
      }, 'enter')
    },
    leave(f, via) { const g = f.dongle.g; if (g?.mode === 'drag') g.mode = 'held'; f.light.calm = 1; f.stop('sleep'); if (f.dev.plugged && !f.knew && via === 'sink') f.def.gasp(f) }, // the cable went in and the next layer comes up: it is still seen being surprised

    // ---------- small things it can do
    blink(f, twice = chance() < .18) { f.run(function* () { for (let n = twice ? 2 : 1; n-- > 0;) { for (const e of f.eyes) e.blink = true; yield .085; for (const e of f.eyes) e.blink = false; yield n ? .15 : .2 } }, 'blink') },
    // a jump of the eyes: the one in front goes first, both stretch along the way
    jump(f, x, y) {
      const e0 = f.eyes[0], X = f.def.px(x), Y = f.def.py(y), dx = X - f.def.px(f.aimx), dy = Y - f.def.py(f.aimy), d = Math.hypot(dx, dy); f.aimx = x; f.aimy = y; f.fix = 0; if (d < .5) return
      for (const e of f.eyes) { const first = dx * e.s >= 0; e.x.tune(first ? LEAD : TRAIL); e.y.tune(first ? LEAD : TRAIL); if (d > 5) { e.dx = dx / d; e.dy = dy / d } }
      if (d > 62 && !f.doze && !f.dizzy && !f.playing('blink') && chance() < .45) f.def.blink(f, false) // big jumps like to hide behind a blink
      if (d > 26 && e0) f.push.poke(W.rimOf(CX + x * 900, CY + y * 900), Math.min(260, d * 3), .06)
    },
    px: x => 60 * Math.sin(clamp(x, -1, 1) * Math.PI / 2), py: y => 40 * Math.sin(clamp(y, -1, 1) * Math.PI / 2),
    // a spark leaves the squeezed eye and lights the rim on its side
    spark(f, e, amount = 1) { const u = side(e.i), p = W.rim(u, 24), soft = f.t - e.flash < .34 ? .35 : 1; e.flash = f.t; for (let i = 0; i < 4; i++) f.light.pour(mix(e.px + e.s * 34, p[0], i / 4), e.py, (.5 - i * .1) * amount * soft, { r: 34 - i * 4, vx: e.s * 1300, hue: .12 + i * .16 })
      f.run(function* () { yield BEAT * 1.2; e.spark.hit(amount); f.push.poke(u, 520 * amount * soft, .05); for (let i = 0; i < N; i++) f.heat[i] = Math.max(f.heat[i], (amount * soft) * .5 * Math.exp(-((wrap((i + .5) / N - u) * N / 4.5) ** 2))); f.light.run(u, u - .13, .34, { amount: .55 * amount * soft, r: 24 }); f.light.run(u, u + .13, .34, { amount: .55 * amount * soft, r: 24 }) }) },

    // ---------- the mouse
    look(f, x, y, vx, vy) {
      f.def.stir(f, x < -.15 ? 0 : 1); const v = Math.abs(vx) > Math.abs(vy) ? vx : vy, s = Math.sign(v), fast = Math.hypot(vx, vy)
      if (fast > 700 && s !== f.sgn) { if (f.t - f.turned < .24) f.shake += .3 * Math.min(1.4, fast / 1600); f.turned = f.t; f.sgn = s } // it counts how often the way turns round
      if (f.shake > 1.05) f.def.reel(f)
      const n = Math.max(1, Math.ceil(Math.hypot((x - f.sawx) * COLS, (y - f.sawy) * ROWS) / 1.2)); for (let i = 1; i <= n && n < 60; i++) f.def.see(f, mix(f.sawx, x, i / n), mix(f.sawy, y, i / n), .55); f.sawx = x; f.sawy = y; f.peak = Math.max(f.peak, fast)
    },
    see(f, x, y, a) { const c = (clamp(x, -1, 1) * .46 + .5) * COLS - .5, r = (clamp(y, -1, 1) * .46 + .5) * ROWS - .5; for (let j = Math.max(0, Math.floor(r)); j <= Math.min(ROWS - 1, Math.floor(r) + 1); j++) for (let i = Math.max(0, Math.floor(c)); i <= Math.min(COLS - 1, Math.floor(c) + 1); i++) { const k = j * COLS + i; f.map[k] = Math.min(1, f.map[k] + a * (1 - Math.abs(i - c)) * (1 - Math.abs(j - r))) } },
    // left and right button: 1 gathers, 2 squashes into a line, 3 a spark flies to that side of the rim, 4 stays shut while the button is down, 5 springs open
    click(f, right, down) {
      const e = f.eyes[right ? 1 : 0], name = 'wink' + e.i; e.held = down; if (down && f.def.stir(f, e.i)) return; if (!down) return
      const again = f.playing(name); e.hit = f.t; f.map.forEach((v, i) => { if (v > .3) f.map[i] = 1 })
      if (again && e.wink === 1) { e.w.kick(620); e.h.kick(-120); f.def.spark(f, e, .6); return }
      f.run(function* () {
        if (!again) { e.wink = -1; yield BEAT } e.wink = 1; e.w.kick(520); yield BEAT * .6; f.def.spark(f, e); yield BEAT * 1.4
        yield () => !e.held && f.t - e.hit > .15
        e.wink = 0; e.pop = f.t; f.hop.kick(-90); f.tilt.kick(e.s * -1.1); f.light.pour(e.px, e.py + 40, .22, { r: 36, vy: -420, hue: -.1 }); yield .4
      }, name)
    },
    // the wheel: both eyes sit on drums. The one next to the mouse turns first
    wheel(f, n) { if (f.def.stir(f, 1)) return; const a = f.eyes[1], b = f.eyes[0]; f.next = Math.max(f.next, 1.2); a.roll.to += n; f.run(function* () { yield .035; b.roll.to += n }); f.push.poke(W.source.mouse.u, 240, .04); f.light.push(a.px, CY, 0, -n * 520, { r: 60, amount: .1 }); f.light.push(b.px, CY, 0, -n * 420, { r: 60, amount: .08 }) },
    // shaken: 1 the eyes come loose and swing against each other while the light runs round, 2 the swing is caught, 3 they come back crooked, 4 a double blink, 5 straight again
    reel(f) {
      f.reeled = f.t; if (f.dizzy === 1) return; if (!f.dizzy) f.phase = 0; f.dizzy = 1; f.stop('blink'); f.swing.to = W.reduced() ? .3 : 1; f.swing.kick(W.reduced() ? 0 : 5)
      f.run(function* () {
        const all = (lid, x, y) => { for (const e of f.eyes) { e.lid = lid; e.ox.to = e.s * x; e.oy.to = e.s * y } }
        f.light.calm = 3; yield () => f.t - f.reeled > 1 && f.shake < .6
        f.dizzy = 2; f.swing.to = .3; all(.6, -6, 12); f.tilt.to = .07; yield .8
        f.def.blink(f, false); yield .16; f.swing.to = 0; all(.8, 0, -8); f.tilt.to = -.045; yield .42
        f.dizzy = 3; f.def.blink(f, true); yield .1; all(1, 0, 0); f.tilt.to = 0; f.light.calm = 1; yield .1; f.tilt.kick(1.6); yield .5; f.dizzy = 0
      }, 'dizzy')
    },

    // ---------- asleep and awake
    // 1 the lids sink, 2 the head nods, 3 it catches itself, 4 sinks for good, 5 two thin lines and a light that breathes along the bottom
    sleep(f) {
      const lids = (v, how) => { for (const e of f.eyes) { e.lid = v; e.how = how } }
      f.doze = 1; f.run(function* () {
        f.force = { x: 0, y: .3 }; lids(.66, 'float'); yield 1.5; lids(.3, 'float'); f.nod.to = 14; yield 1.35
        lids(.78, 'die'); f.nod.tune('die'); f.nod.to = -4; yield .55; f.nod.tune('float'); f.nod.to = 4; lids(.5, 'float'); yield 1.1
        f.nod.to = 16; lids(.2, 'float'); yield 1.1; lids(0, 'float'); f.force = { x: 0, y: .1 }; yield .5; f.doze = 2; f.breath = 0; f.light.calm = .5
      }, 'sleep')
    },
    // any input. Returns true if it was asleep: then this input only wakes it
    stir(f, i = 1) {
      f.born = Math.min(f.born, 11); if (f.doze !== 1 && f.doze !== 2) return false
      const deep = f.doze === 2 || f.eyes[0].lid < .4, a = f.eyes[i], b = f.eyes[1 - i]; f.stop('sleep'); f.nod.tune('die'); f.nod.to = 0; f.force = null; f.light.calm = 1; f.born = 0; f.next = 3
      for (const e of f.eyes) e.how = 'die'; if (!deep) { a.lid = b.lid = 1; f.doze = 0; f.hop.kick(-160); f.run(function* () { yield .3; f.def.blink(f, false) }); return true }
      f.doze = 3; f.run(function* () { // 1 light at that side, 2 one eye is wide awake, 3 the other tries, 4 falls shut, 5 opens too, 6 both blink
        const u = side(i); f.light.run(u - .1, u + .1, .22, { amount: .6 }); f.push.poke(u, 380, .06); a.lid = 1; a.big = .13; a.pop = f.t; f.hop.kick(-420); f.tilt.kick(a.s * -1.6); f.light.ripple(a.px, a.py, 1.1, { r: 44, amount: .3 }); yield BEAT * 5
        b.lid = .42; yield BEAT * 4; b.lid = .02; b.how = 'float'; yield BEAT * 4.5; b.how = 'die'; b.lid = 1; b.pop = f.t; f.tilt.kick(b.s * -1); yield BEAT * 5; a.big = 0; f.def.blink(f, true); yield .4; f.doze = 0
      }, 'wake'); return true
    },

    // ---------- the cable
    // 1 it looks down to the cable and gets wide, 2 a small jump, 3 light rises into the eyes, 4 content, 5 a blink
    gasp(f) { f.force = { x: 0, y: 1 }; f.def.jump(f, 0, 1); for (const e of f.eyes) { e.big = .16; e.pop = f.t; e.lid = 1; e.how = 'die' } f.hop.kick(-380) },
    plug(f, on) {
      f.def.stir(f); if (on) f.def.gasp(f)
      f.run(function* () {
        if (on) { yield BEAT * 4; for (const e of f.eyes) f.light.pour(e.px, 350, .5, { r: 34, vy: -1100, hue: -.14 }); yield BEAT * 5; f.force = { x: 0, y: 0 }; for (const e of f.eyes) e.big = 0; f.joy = f.t + 1.15; f.hop.kick(-150); yield .55; f.def.wave(f); yield .7; f.force = null; yield .25; f.def.blink(f, true) }
        else { f.force = { x: 0, y: 1 }; yield BEAT * 3; for (const e of f.eyes) { e.lid = .6; e.how = 'float' } f.nod.to = 10; yield .85; f.force = null; f.nod.to = 0; for (const e of f.eyes) { e.lid = 1; e.how = 'die' } f.def.blink(f, false) }
      }, 'plug')
    },

    // ---------- the finger
    zone(f, x, y) { return Math.abs(y - (f.eyes[0].py + f.eyes[1].py) / 2) < 104 && x > f.eyes[0].px - 66 && x < f.eyes[1].px + 66 },
    press(f, x, y) { f.def.stir(f, x < CX ? 0 : 1); f.pet = 0; f.way = 0; f.turns = 0; f.fix = 9 },
    tap(f, x, y) { const e = f.eyes[Math.abs(x - f.eyes[0].px) < Math.abs(x - f.eyes[1].px) ? 0 : 1], on = Math.hypot(x - e.px, Math.max(0, Math.abs(y - e.py) - 50)) < 52; if (f.doze) return; f.run(function* () { if (on) { e.wink = 1; f.hop.kick(-120); yield .16; e.wink = 0; e.pop = f.t; yield .3; f.def.blink(f, false) } else { yield .22; f.def.blink(f, false) } }, 'boop') }, // a tap on an eye makes it flinch
    // stroke it: 1 it leans into the finger, 2 the slits squash and bend into two arcs, 3 slow waves run through the film, 4 afterwards it stays happy for a moment
    grab(f, x, y, dx, dy) { return Math.abs(dx) > Math.abs(dy) * .8 && f.def.zone(f, x, y) },
    drag(f, x, y, dx, dy, vx) { f.pet += Math.abs(dx); const s = Math.sign(dx); if (Math.abs(dx) > .6 && s !== f.way) { if (f.way) { f.turns++; f.hop.kick(110); for (const e of f.eyes) e.w.kick(160) } f.way = s } if (f.pet > 34) f.joy = f.t + 1; f.light.pour(x, y, 0, { r: 58, hue: .035 }); f.tilt.to = clamp((x - CX) / 1500 + vx / 9000, -.13, .13) },
    dragEnd(f, vx) { f.tilt.to = 0; if (!f.turns && Math.abs(vx) > 900) { f.joy = -9; f.dongle.next(vx < 0 ? 1 : -1); return } f.joy = f.t + 1.1; f.run(function* () { yield () => f.t > f.joy; yield .14; f.def.blink(f, true) }) }, // one quick flick is still a swipe
    wave(f) { f.light.ripple(CX, CY + 30, 1.1, { r: 74, amount: .05 }) },

    // ---------- once per frame: wishes to pose
    tick(f, dt) {
      f.knew = f.dev.plugged
      const m = f.dev.mouse, g = f.dongle.cur === f ? f.dongle.g : null, touch = g && g.mode !== 'swipe' && g.mode !== 'pull', E = f.eyes, joy = f.t < f.joy, asleep = f.doze === 1 || f.doze === 2; f.born += dt; f.fix += dt; f.shake *= Math.exp(-dt / .65); f.quiet = Math.min(f.dongle.idle, m.still, f.born)
      if (!f.doze && !f.dizzy && f.dongle.cur === f && !BUSY.some(n => f.playing(n))) { f.force = null; for (const e of E) { e.lid = 1; e.big = 0; e.how = 'die'; e.ox.to = e.oy.to = 0 } } // whatever was cut short, it always comes back to itself
      // where it wants to look
      let wx = m.x + f.offx, wy = m.y + f.offy; if (g) { wx = (g.x - CX) / 190; wy = (g.y - CY) / 150; f.fx = g.x; f.fy = g.y } if (joy) { wx = clamp(wx, -.45, .45); wy = -.12 } if (f.dizzy) wx = wy = 0; if (f.force) { wx = f.force.x; wy = f.force.y } wx = clamp(wx, -1, 1); wy = clamp(wy, -1, 1)
      const off = Math.hypot(wx - f.aimx, wy - f.aimy); if (asleep) { f.aimx += (wx - f.aimx) * (1 - Math.exp(-dt / .5)); f.aimy += (wy - f.aimy) * (1 - Math.exp(-dt / .5)) } else if (off > .5 && f.fix > .085 || off > .07 && f.fix > .16) f.def.jump(f, wx, wy)
      f.rx.to = f.aimx; f.ry.to = f.aimy // the light on the rim follows on a softer spring
      // life at rest: blinks, small glances, sleep
      if (!asleep && !f.doze && !f.dizzy && !joy && !touch && !f.playing('enter')) { if ((f.next -= dt) < 0) { f.next = 1.7 + chance() * 4.2; f.def.blink(f) } if (f.quiet > 2.8 && !f.playing('glance') && chance() < dt * .3) f.run(function* () { f.offx = (chance() - .5) * .9; f.offy = (chance() - .6) * .7; yield .5 + chance() * .9; f.offx = f.offy = 0; yield 1 }, 'glance') }
      if (f.quiet < .1 && (f.offx || f.offy)) { f.stop('glance'); f.offx = f.offy = 0 } if (f.quiet > 12 && !f.doze && !f.dizzy && !touch) f.def.sleep(f)
      if (f.doze === 2) f.breath += dt; const br = f.doze === 2 ? .5 - .5 * Math.cos(f.breath * TAU / 4.6) : 0
      if (joy) { f.purr -= dt; if (f.purr < 0) { f.purr = .62; f.def.wave(f) } } else f.purr = 0
      f.phase += dt * (f.dizzy === 1 ? 8.4 : 5); if (f.dizzy === 1) for (let i = 0; i < 3; i++) { const a = f.t * 9 + i * TAU / 3, r = 1 + .25 * Math.sin(f.t * 2.3 + i * 2); f.light.pour(CX + Math.cos(a) * 128 * r, CY + Math.sin(a) * 104 * r, .06, { r: 26, vx: -Math.sin(a) * 620, vy: Math.cos(a) * 540, hue: .05 * (i - 1) }) }
      // the two eyes
      const gx = f.def.px(f.aimx), gy = f.def.py(f.aimy), meet = (1 - smooth(0, .4, Math.hypot(f.aimx, f.aimy))) * 5 * (f.doze ? 0 : 1), rush = f.doze ? 0 : smooth(1800, 5200, m.speed) * .08; let dent = 0; const tilt = f.tilt.x; f.cs = Math.cos(tilt); f.sn = Math.sin(tilt)
      for (const e of E) {
        e.x.to = CX + e.s * (HALF - meet - Math.abs(gx) * .06) + gx; e.y.to = CY + gy
        let near = 0, away = 0, vx = 0, vy = 0; if (touch && !joy && !asleep) { const x = e.x.x, y = e.y.x, ny = clamp(g.y, y - 51, y + 51); vx = x - g.x; vy = ny - g.y; const d = Math.hypot(vx, vy); near = 1 - smooth(50, 170, d); away = Math.max(0, 66 - d); if (d < 12) { vx = e.s; vy = 0 } else { vx /= d; vy /= d } if (near > .02) dent = 1; e.near = near * smooth(16, 40, d) }
        e.ax.to = vx * away * .8; e.ay.to = vy * away * .8
        let lid = e.lid, w = mix(LINE[0], OPEN[0], Math.sqrt(lid)), h = mix(LINE[1], OPEN[1], lid), arc = 0, how = f.t - e.pop < .5 ? POP : e.how; const big = e.big + near * .13 + rush, q = away / 66
        if (lid > .5) { h *= 1 + big; w *= 1 + big * .45 } w *= 1 - q * .3; h *= 1 + q * .12; if (f.dizzy === 1) { h *= e.i ? 1.06 : .82; w *= e.i ? .96 : 1.12 } w += br * 8
        if (joy) { [w, h] = JOY; arc = 1; how = 'die' } if (e.wink < 0) { h *= 1.09; w *= .9; how = 'key' } if (e.wink > 0) { [w, h] = WINK; arc *= .3; how = 'key' } else if (e.blink && h > 40) { [w, h] = BLINK; how = SHUT }
        e.w.tune(how).to = w; e.h.tune(how).to = h; e.arc.to = arc
        const v = Math.hypot(e.x.v, e.y.v); e.st.to = clamp(v / 2600 * .8, 0, .36)
        e.px = e.x.x + e.ax.x + e.ox.x + e.s * 21 * f.swing.x * Math.sin(f.phase); e.py = e.y.x + e.ay.x + e.oy.x + e.s * 40 * f.swing.x * Math.cos(f.phase * 1.03 - 1.2) + f.nod.x + f.hop.x - br * 4 + f.heavy.x * Math.max(0, OPEN[1] - e.h.x) * .22; const over = clamp(Math.abs(e.px - CX) / 200, 0, 1); e.k = clamp(1 + e.st.x, .78, 1.5); e.W = Math.max(8, e.w.x * (1 - over * over * .22)); e.H = Math.max(6, e.h.x); e.fi = clamp(e.arc.x, 0, 1.3) * Math.min(1.75, e.W / e.H * 1.4)
      }
      const need = (E[0].W * Math.max(1, E[0].k * Math.abs(E[0].dx)) + E[1].W * Math.max(1, E[1].k * Math.abs(E[1].dx))) / 2 + 12, room = (need - E[1].px + E[0].px) / 2; if (room > 0) { E[0].px -= room; E[1].px += room } // they bump into each other, never through each other
      f.dent.to = dent; f.heavy.to = asleep ? 1 : 0
      // the light on the rim: from the inner row outwards, further out and later the further away
      const rx = f.rx.x, ry = f.ry.x, r = Math.hypot(rx, ry), amt = asleep || f.doze === 3 && f.eyes[0].lid < .5 && 0 || f.dizzy === 1 ? 0 : smooth(.1, .5, r) * (1 - .92 * Math.max(E[0].spark.x, E[1].spark.x)), u = W.rimOf(CX + rx * 900, CY + ry * 900); f.spin += dt * (f.dizzy === 1 ? 1.15 : 0)
      for (let i = 0; i < N; i++) {
        const p = (i + .5) / N; let v = amt * 7.4 - Math.max(0, Math.abs(wrap(p - u)) * N - 1.5) * .86
        for (const e of E) if (e.spark.x > .02) v = Math.max(v, Math.min(1, e.spark.x * 1.6) * 7 - Math.max(0, Math.abs(wrap(p - side(e.i))) * N - 3.4) * 1.7)
        if (f.doze === 2) v = Math.max(v, 1.6 + br * 2.7 - Math.abs(wrap(p - .5 - .045 * Math.sin(f.breath * TAU / 9.2))) * N * .6)
        if (f.dizzy === 1) { const d = ((p - f.spin) % 1 + 1) % 1; v = Math.max(v, 5.4 - (1 - d) * 15, 5.4 - d * 60) }
        if (joy) v = Math.max(v * .3, 2.6 + 2.2 * Math.sin(p * TAU * 2 - f.t * 3.2) - Math.abs(wrap(p - .5)) * 9)
        v = clamp(Math.round(v), 0, 5); if (v > f.lit[i]) f.heat[i] = Math.max(f.heat[i], .26); f.lit[i] = v; f.rim.to[i] = v; f.heat[i] *= Math.exp(-dt / .38)
      }
      // what it has seen, for the layer below
      const fade = Math.exp(-dt / 1.5); for (let i = 0; i < f.map.length; i++) f.map[i] *= fade; f.peak = Math.max(f.peak, m.speed); if ((f.clock += dt) > .1) { f.clock = 0; f.past.copyWithin(1, 0); f.past[0] = f.peak; f.speed = mix(f.speed, f.peak, .5); f.peak = 0; f.words = f.speed < 25 ? 'Still' : Math.max(1, Math.round(f.speed / f.dev.dpi * 25.4)) + ' mm/s' }
      if (f.depth > .01) for (let i = 0; i < N; i++) f.seen.to[i] = Math.min(1, Math.sqrt(f.past[i] / 4200)) * 5
    },

    draw(f, g) {
      for (const e of f.eyes) {
        const n = e.roll.x, frac = n - Math.floor(n), moving = Math.abs(e.roll.v) > .02 || Math.abs(e.roll.to - n) > .001, fast = clamp(Math.abs(e.roll.v) * PITCH * DRUM / 2600 * .4, 0, .4), w = e.W / (1 + fast * .6), h = Math.min(312, e.H * (1 + fast)), L = box(w, h, Math.min(w, h) / 2)
        if (!moving) { e.th = 0; g.poly(L, { bend: e.warp, step: 14 }) } else for (const t of [-frac, 1 - frac, .5 - frac, 1.5 - frac, -.5 - frac]) { const rib = Math.abs(t * 2 % 2) > .01 && Math.abs((t + frac) % 1) === .5; e.th = t * PITCH || 1e-6; if (Math.abs(e.th) > 2.2) continue; rib ? g.poly(box(w * .8, 11, 5.5), { bend: e.warp, c: 'melt', step: 14, a: smooth(1.2, 5, Math.abs(e.roll.v)) }) : g.poly(L, { bend: e.warp, step: 14 }) } // between two eyes the drum carries a small orange rib: only the wheel can show it
        e.th = 0
      }
      g.ring(N, i => { const v = f.rim.x[i]; return v < .12 ? null : { rows: Math.min(5, v), push: f.push.x[i], e: f.heat[i] } })
    },
    // what it sees: the retina keeps the way of the mouse for a moment, the rim keeps the last sixty speeds, newest at the side of the mouse
    below(f, g) {
      const k = f.depth, x0 = (f.fx - 251) / 200, y0 = (f.fy - 205) / 160, m = f.dev.mouse, cx = Math.round((m.x * .46 + .5) * COLS - .5), cy = Math.round((m.y * .46 + .5) * ROWS - .5)
      g.wafer(COLS, ROWS, (i, x, y, c, r) => { const on = smooth(0, .35, k * 1.9 - Math.hypot(x - x0, y - y0) * .55), v = c === cx && r === cy ? 1 : f.map[i]; return on < .03 ? null : { c: v > .42 ? 'bone' : v > .1 ? 'ash' : 'dim', s: on * (.86 + .14 * v), e: v > .6 ? (v - .6) * .8 : 0, a: 1 } }, { bend: f.def.retina, gap: 6, r: 7 })
      g.text(f.words, 251, 345, 38, { bold: true, c: f.speed < 25 ? 'ash' : 'bone', a: smooth(.5, .95, k) })
      g.ring(N, i => { const j = (i - 15 + N) % N, on = smooth(0, .3, k * 1.5 - Math.min(j, N - j) / N), v = f.seen.x[j]; return { c: v > .5 ? 'bone' : 'dim', rows: clamp(v, 1, 5) * on, push: (1 - on) * -16, e: j < 2 && v > 1 ? .4 : 0 } })
    },
    retina: (x, y) => [68 + x / W.W * 366, 60 + y / W.H * 236],
  })
})()
