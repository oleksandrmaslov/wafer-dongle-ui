// Faces. All faces as a board of dies, laid over the glass. The orange drop runs from die to die with the wheel, a tap opens one.
// The board itself (WAFER.board) is shared with edit.js, so that holding a die and moving it is one motion.
(() => {
  const W = window.WAFER, GW = W.W, GH = W.H, CX = GW / 2, CY = GH / 2, { clamp, mix, smooth } = W, flat = W.bend(0), PAD = 4, LOOSE = 8.5, mod = (a, n) => ((a % n) + n) % n
  const NAME = { time: 'Time', strike: 'Strike', dpi: 'DPI', click: 'Click', link: 'Link', music: 'Music', pc: 'PC', game: 'Game', timer: 'Timer', match: 'Match', next: 'Next', idle: 'Idle', start: 'Start' }, nameOf = id => NAME[id] || W.faces[id]?.name || id
  const DIM = [52, 55, 59], BONE = [241, 238, 230], tone = q => q <= .01 ? 'dim' : q >= .99 ? 'bone' : `rgb(${DIM.map((v, i) => Math.round(mix(v, BONE[i], q))).join(' ')})`
  const pen = document.createElement('canvas').getContext('2d'), wide = {}, width = s => wide[s] ||= (pen.font = '600 100px Geist, Inter, system-ui, sans-serif', (pen.measureText(s).width - s.length * 2.5) / 100) // of a word, for a size of 1 px

  // ---------- the grid: up to 9 faces lie in 3 x 3 places, up to 12 in 4 x 3. The same sheet over the same glass, with four columns it is pulled a little less, so that the outer ones stay wide enough
  const MOST = 12, grids = {}, grid = n => { const C = n > 9 ? 4 : 3; return grids[C] ||= lay(C) }
  const lay = C => {
    const CW = GW / C, RH = GH / 3, all = C * 3, kx = C === 3 ? 1.15 : .7, ky = 1.15, over = (k, q) => Math.sin(k * clamp(q, -1.18, 1.18)) / Math.sin(k), sheet = (x, y) => flat(CX + CX * over(kx, (x - CX) / CX), CY + CY * over(ky, (y - CY) / CY))
    const MID = Array.from({ length: all }, (_, i) => sheet((i % C + .5) * CW, (Math.floor(i / C) + .5) * RH)) // the middle of every place, on the glass
    const X = Array.from({ length: C - 1 }, (_, i) => sheet((i + 1) * CW, CY)[0]), Y = [1, 2].map(i => sheet(CX, i * RH)[1]), WIDE = Array.from({ length: C }, (_, c) => sheet((c + 1) * CW - PAD, CY)[0] - sheet(c * CW + PAD, CY)[0]) // the streets, and how wide a die is
    // where the sign and the word stand in a place: middle x, middle of the sign, base line of the word, size of the sign, room for the word
    const PUT = MID.map((m, i) => { const c = i % C, r = Math.floor(i / C), end = c === 0 || c === C - 1, dir = c * 2 < C - 1 ? 1 : c * 2 > C - 1 ? -1 : 0
      if (C === 3) { const z = r === 1 ? 1 : end ? .88 : .95; return { x: dir * (r === 1 ? 12 : 20), s: [14, 0, -21][r] - 16, w: [14, 0, -21][r] + mix(38, 35, (1 - z) * 8), z, room: end ? 92 : 150 } }
      const x = !end ? m[0] : r === 1 ? 60 : 69; return { x: (end && c ? GW - x : x) - m[0], s: [end ? 60 : 55, 189, end ? 322 : 326][r] - m[1], w: [end ? 104 : 103, 242, 370][r] - m[1], z: end ? (r === 1 ? .92 : .76) : r === 1 ? 1.04 : .9, room: end ? (r === 1 ? 94 : 79) : 112 } })
    return { C, all, CW, RH, sheet, MID, X, Y, WIDE, PUT, hand: C === 3 ? [200, 156] : [152, 150] }
  }

  // ---------- a small live sign for every face, about 92 x 40, drawn round 0, 0. c = colour, what is not lit is the same colour, thinner
  const rr = (p, x, y, w, h, r) => { if (w > .3 && h > .3) p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)) }
  const OFF = .24, fill = (g, on, off, c) => { if (off) g.paint(off, { c, a: OFF, keep: true }); if (on) g.paint(on, { c, keep: true }) }
  const figures = (g, s, w, h, c, level = 1) => { // digits as in the big faces, full up to a level
    const n = s.length, x0 = -(n * w + (n - 1) * 3) / 2, put = (c, a) => [...s].forEach((d, i) => g.digit(d, [x0 + i * (w + 3), -h / 2, w, h, Math.max(3.4, Math.min(w, h) * .16), Math.max(3, Math.min(w, h) * .17), null], { c, a, keep: true }))
    if (level >= .995) return put(c); put(c, OFF); const p = new Path2D(); p.rect(x0 - 2, h / 2 - h * level, n * (w + 3) + 4, h * level + 2); g.clip(p, () => put(c))
  }
  const track = (() => { const w = 92, h = 42, r = 17, n = 22, L = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r, at = (s, v) => { s = ((s % L) + L) % L; const a = w / 2, b = h / 2, q = r - v, A = Math.PI / 2 * r; let t = s; if (t < a - r) return [t, -b + v]; t -= a - r; if (t < A) return [a - r + q * Math.sin(t / r), -b + r - q * Math.cos(t / r)]; t -= A; if (t < h - 2 * r) return [a - v, -b + r + t]; t -= h - 2 * r; if (t < A) return [a - r + q * Math.cos(t / r), b - r + q * Math.sin(t / r)]; t -= A; if (t < w - 2 * r) return [a - r - t, b - v]; t -= w - 2 * r; if (t < A) return [-a + r - q * Math.sin(t / r), b - r + q * Math.cos(t / r)]; t -= A; if (t < h - 2 * r) return [-a + v, b - r - t]; t -= h - 2 * r; if (t < A) return [-a + r - q * Math.cos(t / r), -b + r - q * Math.sin(t / r)]; return [-a + r + t - A, -b + v] }
    return { n, cell: (p, i) => { const a = i / n * L + 1.1, b = (i + 1) / n * L - 1.1, k = 4; for (let j = 0; j <= k; j++) { const q = at(mix(a, b, j / k), 0); j ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]) } for (let j = k; j >= 0; j--) { const q = at(mix(a, b, j / k), 9); p.lineTo(q[0], q[1]) } } } })()
  const SIGN = {
    time(g, d, c) { const n = d.now, s = String(n.getHours()).padStart(2, '0') + String(n.getMinutes()).padStart(2, '0'); [0, 1].forEach(i => g.put({ x: 0, y: 0, dx: i ? 24.5 : -24.5 }, () => figures(g, s.slice(i * 2, i * 2 + 2), 20, 40, c))) },
    strike(g, d, c) { figures(g, String(Math.min(99, Math.round(d.battery))).padStart(2, '0'), 27, 42, c, d.battery / 100) },
    dpi(g, d, c) { const on = new Path2D(), off = new Path2D(); d.stages.forEach((s, i) => { const h = 15 + i * 9; rr(s === d.dpi || (i === d.stages.length - 1 && !d.stages.includes(d.dpi)) ? on : off, -46 + i * 24, 21 - h, 20, h, 5) }); fill(g, on, off, c) },
    click(g, d, c) { const on = new Path2D(), off = new Path2D(), y = -21 + 42 * d.clickPoint; [0, 1].forEach(i => { const x = i ? 2 : -46, v = clamp(d.travel[i].x) * 42; rr(off, x, -21, 44, y + 21 - 1.6, 6); rr(off, x, y + 1.6, 44, 21 - y - 1.6, 6); rr(on, x, -21, 44, Math.min(v, y + 21 - 1.6), 6); if (v > y + 21) rr(on, x, y + 1.6, 44, v - (y + 21) - 1.6, 6) }); fill(g, on, off, c) },
    link(g, d, c) { const on = new Path2D(), off = new Path2D(), busy = clamp(d.mouse.speed / 900), t = Math.floor(d.t * (4 + busy * 26)); for (let i = 0; i < 40; i++) { const x = i % 10, y = i / 10 | 0, a = ((t - i) % 40 + 40) % 40; rr(a < 7 + busy * 24 ? on : off, -46.5 + x * 9.4, -21 + y * 10.8, 7.4, 8.8, 2) } fill(g, on, off, c) },
    music(g, d, c) { const on = new Path2D(), m = d.music; for (let i = 0; i < 11; i++) { const b = Math.abs(i - 5) * 6, h = m.playing ? 7 + 36 * Math.min(1, m.spectrum[b] * (1.15 - i * .01)) : 6 + 5 * W.hash(i + 3); rr(on, -46 + i * 8.5, -h / 2, 6.4, h, 2.4) } fill(g, on, null, c) },
    pc(g, d, c, b) { const on = new Path2D(), off = new Path2D(); for (let i = 0; i < 4; i++) { const w = 92 * clamp(b.pc[i].x, .06, 1), y = -21 + i * 11; rr(off, -46, y, 92, 8.6, 2.6); rr(on, -46, y, w, 8.6, 2.6) } fill(g, on, off, c) },
    game(g, d, c) { const s = String(Math.min(999, Math.round(d.fps.now))); figures(g, s, s.length > 2 ? 24 : 27, 42, c, clamp(d.fps.now / Math.max(1, d.fps.max))) },
    timer(g, d, c) { const on = new Path2D(), off = new Path2D(), k = d.timer.left / d.timer.len * track.n; for (let i = 0; i < track.n; i++) track.cell(i < k - .01 ? on : off, i); fill(g, on, off, c) },
    idle(g, d, c) { const on = new Path2D(), x = d.mouse.x * 10, y = d.mouse.y * 5; for (const s of [0, 1]) { const h = 36 * (1 - .84 * clamp(d.travel[s].x)); rr(on, x + (s ? 17 : -17) - 7, y + 18 - h, 14, h, 7) } fill(g, on, null, c) }, // it looks where the mouse is, and winks with a click
    match(g, d, c) { const m = d.match, on = new Path2D(), off = new Path2D(), s = String(Math.round(clamp(m.health, 0, 100))).padStart(2, '0'), k = Math.ceil(clamp(m.ammo / Math.max(1, m.magazine)) * 15); g.put({ x: 0, y: 0, dx: -16.5 }, () => figures(g, s, (59 - 3 * (s.length - 1)) / s.length, 42, c, m.health / 100)); for (let i = 0; i < 15; i++) rr(i < k ? on : off, 20.4 + (i % 3) * 8.8, 13.8 - Math.floor(i / 3) * 8.7, 7.2, 7.2, 2); fill(g, on, off, c) }, // health as a level, and the magazine
    next(g, d, c) { const on = new Path2D(), off = new Path2D(), m = d.next.at ? clamp(Math.ceil((d.next.at - d.now.getTime()) / 60000 - 1e-4), 0, 99) : 13; g.put({ x: 0, y: 0, dy: -6.5 }, () => figures(g, String(m).padStart(2, '0'), 44.5, 29, c)); for (let i = 0; i < 12; i++) rr(i * 5 < m ? on : off, -46 + i * 7.76, 12.5, 6, 8.5, 2); fill(g, on, off, c) }, // minutes, and the hour ahead
  }

  // ---------- the board
  class Board {
    constructor(d) { this.d = d; this.sc = new W.Score(); this.dies = {}; this.head = new W.Spring(0, { k: 760, z: .68 }); this.tail = new W.Spring(0, { k: 250, z: .7 }); this.land = new W.Spring(1, 'die'); this.sel = this.order[Math.min(4, this.n - 1)]; this.head.jump(this.at(this.sel)); this.tail.jump(this.head.x); this.hand = null; this.pc = ['cpu', 'gpu', 'ram', 'temp'].map(k => new W.Spring(d.dev.pc[k] / 100, 'float')); this.wet = false; this.last = 0 }
    get order() { return this.d.order } get n() { return Math.min(MOST, this.order.length) } get G() { return grid(this.n) }
    at(id) { const i = this.order.indexOf(id); return i < this.n ? i : -1 } mid(i) { const M = this.G.MID; return M[clamp(Math.round(i) || 0, 0, M.length - 1)] } // always a real place
    die(id) { const S = (x, t) => new W.Spring(x, t); return this.dies[id] ||= { id, L: S(this.at(id), { k: 330, z: .66 }), s: S(1, 'key'), sq: S(0, { k: 460, z: .36 }), dx: S(0, { k: 380, z: .42 }), dy: S(0, { k: 380, z: .42 }), rot: S(0, { k: 260, z: .5 }), lit: S(0, { k: 500, z: 1 }), k: S(1, { k: 330, z: .66 }), pad: S(PAD, { k: 260, z: .5 }), loose: S(0, 'sheet'), ink: S(id === this.sel ? 1 : 0, { k: 330, z: 1 }), ox: 0, oy: 0, show: new W.Ramp(1), glow: new W.Glow(.04, .4), ph: W.hash(this.at(id) + 3) * 6.28 } }
    each(f) { for (let i = 0; i < this.n; i++) f(this.die(this.order[i]), i) }
    sync() { this.each((o, i) => { if (!this.hand && Math.abs(o.L.to - i) > .5) o.L.jump(i) }); if (this.at(this.sel) < 0) { this.sel = this.order[0]; this.wet = false } if (!this.wet) { this.head.jump(this.at(this.sel)); this.tail.jump(this.head.x) } }
    step(dt) {
      this.sc.step(dt); const d = this.d.dev; ['cpu', 'gpu', 'ram', 'temp'].forEach((k, i) => { this.pc[i].to = d.pc[k] / 100; this.pc[i].step(dt) }); this.head.step(dt); this.tail.step(dt); this.land.step(dt)
      this.each(o => { for (const k of ['L', 's', 'sq', 'dx', 'dy', 'rot', 'lit', 'k', 'pad', 'loose', 'ink', 'glow', 'show']) o[k].step(dt) }); const h = this.hand; if (h) for (const k of ['x', 'y', 's']) h[k].step(dt)
      if (this.wet && !this.dropping && Math.abs(this.head.x - this.tail.x) < .012 && Math.abs(this.head.v) < .3 && Math.abs(this.tail.v) < .3) { this.wet = false; const j = mod(Math.round(this.head.to), this.G.all); this.head.jump(j); this.tail.jump(j); this.each(o => o.ink.jump(o.id === this.sel ? 1 : 0)) }
    }
    slotAt(x, y) { const G = this.G; return G.Y.filter(q => y >= q).length * G.C + G.X.filter(q => x >= q).length }
    idAt(x, y) { const i = this.slotAt(x, y); return i < this.n ? this.order[i] : undefined } // nothing where the glass is empty
    onStreet(x, y) { const G = this.G; return Math.min(...G.X.map(q => Math.abs(x - q)), ...G.Y.map(q => Math.abs(y - q))) < 9 }
    rect(i) { const { C, CW, RH, sheet, all } = this.G; i = clamp(i, 0, all - 1); const c = i % C, r = i / C | 0, X = [], Y = []; for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) { const p = sheet(c * CW + PAD + (CW - 2 * PAD) * a / 4, r * RH + PAD + (RH - 2 * PAD) * b / 4); X.push(p[0]); Y.push(p[1]) } const x = Math.min(...X), y = Math.min(...Y); return [x, y, Math.max(...X) - x, Math.max(...Y) - y] }
    // a shock that runs from a place through all dies: later and weaker the further away
    shock(x, y, power = 1, but = null) { if (W.reduced()) return; this.each(o => { if (o.id === but || o === this.hand?.o) return; const m = this.mid(o.L.to), dx = m[0] - x, dy = m[1] - y, d = Math.hypot(dx, dy) || 1, k = power * Math.exp(-d / 210); this.sc.run(function* () { yield d / W.speed; o.dx.kick(dx / d * 460 * k); o.dy.kick(dy / d * 460 * k); o.s.kick(-1.5 * k); o.rot.kick((dx > 0 ? 1 : -1) * .5 * k); o.glow.hit(.28 * k) }) }) }
    // light that runs outwards from a place, on all sides
    ring(x, y, amount = .3, v = 760) { if (W.reduced()) v = 200; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3, c = Math.cos(a), s = Math.sin(a); this.d.light.pour(x + c * 34, y + s * 28, amount, { r: 26, vx: c * v, vy: s * v }) } }
    // the orange drop: 1 light is there first, 2 the head runs ahead, 3 a neck gets thin behind it, 4 it lands and is squashed, 5 the tail catches up, 6 the neighbours give way
    move(steps) {
      const n = this.n, L = this.d.light; if (!this.wet) { this.wet = true; const i = this.at(this.sel); this.head.jump(i); this.tail.jump(i) } const all = this.G.all, st = Math.sign(steps); let to = Math.round(this.head.to); for (let k = Math.abs(steps); k-- > 0;) do to += st; while (mod(to, all) >= n) // over the edge and round, past empty places
      const i = mod(to, all), dir = Math.sign(to - this.head.x) || 1; this.head.to = to; this.sel = this.order[i]
      const m = this.mid(i), fast = Math.abs(this.head.x - to) > 1.6; L.pour(m[0] - dir * 30, m[1], .34, { r: 52, vx: dir * 420 }); this.dropping = true; const o = this.die(this.sel); o.s.kick(-1)
      this.sc.run(function* () { yield W.beat * .6; this.tail.to = to; yield () => Math.abs(this.head.x - to) < .06; this.dropping = false; this.land.kick(fast ? 1.2 : 2); o.sq.kick(-.8); L.ripple(m[0], m[1], fast ? .7 : 1.1, { r: 28, amount: .14 }); this.shock(m[0], m[1], fast ? .3 : .55, this.sel) }.bind(this), 'drop'); if (fast) this.tail.to = to - dir
    }
    // the orange goes to a die without a journey: it drains away here and wells up under the finger there
    pour(id, x, y) { if (this.wet) { this.wet = false; this.dropping = false; this.sc.stop('drop'); this.each(o => o.ink.jump(o.id === this.sel ? 1 : 0)) } if (id === this.sel) return; const old = this.die(this.sel), o = this.die(id), m = this.mid(old.L.to); old.ox = m[0]; old.oy = m[1]; old.ink.to = 0; this.sel = id; o.ox = x; o.oy = y; o.ink.to = 1; o.ink.kick(3); this.head.jump(this.at(id)); this.tail.jump(this.head.x) }
    // ---------- one die: a rectangle on the sheet, moved and turned there, bent with it, or lifted off into the hand
    warp(o, c, r) {
      const { CW, RH, sheet, hand } = this.G, t = this.sc.t, l = o.loose.x, cx = (c + .5) * CW, cy = (r + .5) * RH, k = o.k.x, s = o.s.x + l * (-.012 + .012 * Math.sin(t * 2.3 + o.ph)), a = o.rot.x + l * .016 * Math.sin(t * 1.7 + o.ph * 2), sx = s * (1 + o.sq.x), sy = s * (1 - o.sq.x), dx = o.dx.x + l * 1.6 * Math.sin(t * 1.3 + o.ph), dy = o.dy.x + l * 1.6 * Math.cos(t * 1.1 + o.ph), ca = Math.cos(a), sa = Math.sin(a), h = this.hand
      const lie = (x, y) => { const X = (x - cx) * sx, Y = (y - cy) * sy; return sheet(cx + dx + X * ca - Y * sa, cy + dy + X * sa + Y * ca) }; if (k > .999 && k < 1.001 || !h || h.o !== o) return lie
      const fw = hand[0] / (CW - 2 * PAD) * h.s.x, fh = hand[1] / (RH - 2 * PAD) * h.s.x, v = Math.hypot(h.x.v, h.y.v), [st, th] = W.stretch(v, .32), ux = v > 1 ? h.x.v / v : 1, uy = v > 1 ? h.y.v / v : 0
      return (x, y) => { const X = (x - cx) * fw, Y = (y - cy) * fh, A = X * ca - Y * sa, B = X * sa + Y * ca, p = (A * ux + B * uy) * st, q = (B * ux - A * uy) * th, m = lie(x, y); return [mix(h.x.x + p * ux - q * uy, m[0], k), mix(h.y.x + p * uy + q * ux, m[1], k)] }
    }
    outline(o, c, r) { const { C, CW, RH } = this.G, p = o.pad.x, R = mix(26 / 1.2, 20, clamp(o.k.x)) * smooth(-.6, 2.5, p), z = (a, b) => (c === a && r === b && o.k.x > .5 ? 3 : R), x = c * CW + p, y = r * RH + p, w = CW - 2 * p, h = RH - 2 * p; return [[x, y, z(0, 0)], [x + w, y, z(C - 1, 0)], [x + w, y + h, z(C - 1, 2)], [x, y + h, z(0, 2)]] }
    // where a die shows: one place, or two while it goes over the edge from the end of a row to the start of the next
    spots(L) { const C = this.G.C, r = Math.floor(L / C), c = L - r * C; return c >= C - .001 ? [[c - C, mod(r + 1, 3)]] : c > C - .999 ? [[c, mod(r, 3)], [c - C, mod(r + 1, 3)]] : [[c, mod(r, 3)]] }
    // words are as large as the longest of them allows in the smallest place, 30 px if they can and never under 26. A word that still has no room is left out, the sign says it alone
    get size() { if (this.n <= 9) return 30; const k = this.n + this.order.length; if (this.sized !== k) { this.sized = k; let w = 0; for (let i = 0; i < this.n; i++) w = Math.max(w, width(nameOf(this.order[i]))); this.fits = clamp(Math.floor(79 / w), 26, 30) } return this.fits }
    label(g, o, c, r, f, color, a = 1) {
      const { C, CW, RH, WIDE, PUT } = this.G, m = f((c + .5) * CW, (r + .5) * RH), l = f((c + .06) * CW, (r + .5) * RH), e = f((c + .94) * CW, (r + .5) * RH), k = clamp(o.k.x), q = clamp(c, 0, C - 1), c0 = Math.floor(q), c1 = Math.ceil(q), t = q - c0, s = mix(1.16, clamp(Math.hypot(e[0] - l[0], e[1] - l[1]) / (mix(WIDE[c0], WIDE[c1], t) * .905), 0, 1.12), k); if (s < .12) return
      const A = PUT[r * C + c0], B = PUT[r * C + c1], at = (n, hand) => mix(hand, mix(A[n], B[n], t), k), S = SIGN[o.id], word = nameOf(o.id), size = this.size, need = width(word) * size, on = S ? smooth(need - 5, need, at('room', 150)) : 1, z = at('z', 1), low = 1 - on
      g.put({ x: 0, y: 0, dx: m[0] + at('x', 0), dy: m[1], sx: s, sy: mix(1.16, Math.max(.8, Math.min(1.06, o.s.x * (1 - o.sq.x))), k), rot: o.rot.x + o.loose.x * .016 * Math.sin(this.sc.t * 1.7 + o.ph * 2), a: a * o.show.x * smooth(.12, .5, s) }, () => {
        const y = at('s', -16), b = at('w', 38); if (!S) return g.text(word, 0, (y + b) / 2 + 2, C === 3 ? 36 : size, { bold: true, c: color, w: at('room', 150) }); g.put({ x: 0, y: 0, dy: mix(y, (y + b) / 2 - 2, low), sx: z * (1 + .14 * low) }, () => S(g, this.d.dev, color, this)); if (on > .01) g.text(word, 0, b, size, { bold: true, c: color, a: on })
      })
    }
    // the outline of the drop while it travels: two bodies and a neck
    stream() {
      const { C, CW, RH, sheet } = this.G, h = this.head.x, t = this.tail.x, D = Math.abs(h - t), lo = Math.min(h, t), hi = Math.max(h, t), right = h >= t, land = clamp(this.land.x, .8, 1.14), nk = mix(1, .1, smooth(.08, 1.05, D)), back = mix(1, .42, smooth(.1, 1.1, D)), front = mix(1, .84, smooth(.3, 1, D)) * land, P = new Path2D(), LB = CW * .82, B = q => 1 - smooth(.3, 1.2, q), near = (a, b) => 1 - clamp(Math.abs(a - b) * 3)
      for (let r = Math.floor((lo + .001) / C), z = Math.floor((hi + .999) / C); r <= z; r++) {
        const c0 = lo - r * C, c1 = hi - r * C, x0 = c0 * CW + PAD, x1 = (c1 + 1) * CW - PAD; if (x1 < 4 || x0 > GW - 4) continue; const q = mod(r, 3), cy = (q + .5) * RH, H = RH / 2 - PAD, a = right ? back : front, b = right ? front : back
        const half = x => { const L = B((x - x0) / LB), R = B((x1 - x) / LB), u = smooth(.25, .75, (x - x0) / (x1 - x0)); return H * (nk + (mix(a, b, u) - nk) * (1 - (1 - L) * (1 - R))) }
        const edge = (sg, r0, r1) => { const p = []; const put = (x, d, R) => { const h = half(x); p.push([x, cy + sg * (d < R ? h - R + Math.sqrt(Math.max(0, R * R - (R - d) ** 2)) : h)]) }; r0 = Math.min(r0, H * a); r1 = Math.min(r1, H * b); for (let i = 0; i <= 7; i++) { const d = r0 * (1 - Math.cos(i / 7 * Math.PI / 2)); put(x0 + d, d, r0) } const m = Math.max(2, Math.ceil((x1 - x0 - r0 - r1) / 9)); for (let i = 1; i < m; i++) put(mix(x0 + r0, x1 - r1, i / m), 1e3, 1); for (let i = 7; i >= 0; i--) { const d = r1 * (1 - Math.cos(i / 7 * Math.PI / 2)); put(x1 - d, d, r1) } return p }
        const top = edge(-1, q === 0 ? mix(20, 3, near(c0, 0)) : 20, q === 0 ? mix(20, 3, near(c1, C - 1)) : 20), bot = edge(1, q === 2 ? mix(20, 3, near(c0, 0)) : 20, q === 2 ? mix(20, 3, near(c1, C - 1)) : 20).reverse(); [...top, ...bot].forEach((p, i) => { const s = sheet(p[0], p[1]); i ? P.lineTo(s[0], s[1]) : P.moveTo(s[0], s[1]) }); P.closePath()
      } return P
    }
    draw(g) {
      const { C, all } = this.G, held = this.hand?.o, one = (o, c, r) => {
        const f = this.warp(o, c, r), pts = this.outline(o, c, r), path = new Path2D(); g.trace(path, [pts], 0, 0, { bend: f, step: 30 }); const e = o.glow.x, lit = clamp(o.lit.x), ink = this.wet ? 0 : clamp(o.ink.x); if (ink < .995) { g.paint(path, { c: tone(lit), e: Math.max(e, lit * .5) }); this.label(g, o, c, r, f, lit > .5 ? 'black' : 'bone') }
        if (ink > .005) { const body = () => { g.paint(path, { c: 'melt', e: e * .7 }); this.label(g, o, c, r, f, 'black') }; if (ink >= .995) body(); else { const w = new Path2D(); w.arc(o.ox, o.oy, 185 * ink, 0, 7); g.clip(w, body) } }
      }
      this.each(o => { if (o !== held) for (const [c, r] of this.spots(o.L.x)) one(o, c, r) })
      if (this.wet) { const P = this.stream(), lo = Math.min(this.head.x, this.tail.x) - 1, hi = Math.max(this.head.x, this.tail.x) + 1; g.paint(P, { c: 'melt', e: Math.min(.5, Math.abs(this.head.v) * .02) }); g.clip(P, () => this.each((o, i) => { const j = i + all * Math.round(((lo + hi) / 2 - i) / all); if (j > lo && j < hi) { const c = i % C, r = i / C | 0; this.label(g, o, c, r, this.warp(o, c, r), 'black') } })) }
      if (held) { const i = clamp(Math.round(held.L.x), 0, all - 1); one(held, i % C, i / C | 0) }
    }
  }
  W.board = d => d.board ||= new Board(d); W.board.PAD = PAD; W.board.LOOSE = LOOSE

  W.face({
    id: 'faces', name: 'Faces', film: { cols: 0, seed: 53 },
    init(f) { W.sound.attach?.(f.dev); f.b = W.board(f.dongle); f.press = null },
    // ---------- coming in. From a face: 1 the face falls into its die, 2 the die takes it and gives, 3 a ring runs out, 4 the neighbours give way. From nowhere: the sheet lies there whole and is cut along its streets
    enter(f, via) {
      const b = f.b, d = f.dongle, from = d.tr?.from.id, home = b.at(from); f.press = null; f.opening = false; f.stop('open'); if (via === 'none' && f.fromEdit) { b.sync(); f.fromEdit = false; return } b.wet = b.dropping = false; b.sync(); f.fromEdit = false; b.sc.list = [] // nothing left over from the last visit
      b.each(o => { o.s.jump(1); o.lit.jump(0); o.k.jump(1); o.loose.jump(0); o.pad.jump(PAD); o.dx.jump(0); o.dy.jump(0); o.rot.jump(0); o.sq.jump(0); o.show.jump(1); o.ink.jump(o.id === b.sel ? 1 : 0) }); b.hand = null; b.wet = b.dropping = false; if (home >= 0 && via === 'fade') { b.sel = from; b.sync(); b.each(o => o.ink.jump(o.id === from ? 1 : 0)) }
      if (via === 'shrink' && home >= 0) {
        const i = home, o = b.die(from), m = b.mid(i); b.sel = from; b.each(o => o.ink.jump(0)); o.ox = m[0]; o.oy = m[1]; o.show.jump(0); b.head.jump(i); b.tail.jump(i); d.tr.rect = b.rect(i); o.glow.hit(.6)
        f.run(function* () { yield W.beat * 2.5; o.ink.to = 1; o.ink.kick(5); o.show.go(1, .14); b.ring(m[0], m[1], .34); yield W.beat * .5; o.sq.kick(4.2); o.s.kick(-3); o.glow.hit(.9); f.light.ripple(m[0], m[1], 3.4, { r: 44, amount: .6 }); W.sound.play('land', { gain: .7 }); b.shock(m[0], m[1], 1.5, from); yield W.beat * 2; if (!W.reduced()) f.light.flood(.26, { u: W.rimOf(m[0], m[1]) }) }, 'enter')
      } else f.run(function* () { b.each(o => o.pad.jump(-.4)); if (!W.reduced()) f.light.flood(.3, { u: W.source.mouse.u }); yield W.beat; const m = b.mid(b.at(b.sel)); b.each((o, i) => { const c = b.mid(i), q = Math.hypot(c[0] - m[0], c[1] - m[1]) / W.speed; b.sc.run(function* () { yield q; o.pad.to = PAD; o.pad.kick(60); o.s.kick(-1.2); o.glow.hit(.25) }) }) }, 'enter')
    },
    leave(f, via) { f.light.calm = 1; f.b.each(o => { o.s.to = 1; if (via === 'zoom' && o.id === f.into) { o.show.go(0, .09); o.lit.to = 0 } }) },
    tick(f, dt) { f.b.step(dt); if (f.press && f.dongle.g?.mode === 'press') f.b.die(f.press).s.to = .95 - .05 * clamp(f.dongle.g.t / .38); f.light.calm = 1.15 },
    whole(f) { f.stop('enter'); f.b.each(o => { o.show.jump(1); if (o.pad.to < PAD) o.pad.to = PAD; o.ink.to = o.id === f.b.sel ? 1 : 0 }) },
    let(f) { if (f.press) f.b.die(f.press).s.to = 1; f.press = null },
    wheel(f, steps) { f.def.whole(f); f.b.move(-steps) }, // towards you = on to the next die, as on a page
    press(f, x, y) { if (f.opening) return; f.press = f.b.idAt(x, y); if (!f.press) return; const o = f.b.die(f.press); o.s.to = .95; o.glow.hit(.2) },
    // ---------- open: 1 the die is pressed in, 2 light fills it, 3 the others step back, 4 it grows into its face
    open(f, id, x, y) {
      const b = f.b, i = b.at(id); f.def.let(f); if (f.opening || i < 0) return false; const o = b.die(id), m = b.mid(i); f.opening = true; o.s.kick(-3.4); o.glow.hit(.8); if (id !== b.sel) o.lit.to = 1; f.light.pour(x ?? m[0], y ?? m[1], .55, { r: 70 }); f.light.ripple(m[0], m[1], 1.3, { r: 34, amount: .2 }); b.shock(m[0], m[1], .8, id); W.sound.play('open')
      f.run(function* () { yield W.beat * 1.6; f.opening = false; if (f.dongle.cur !== f) { o.lit.to = 0; return } if (!W.faces[id]) { o.lit.to = 0; o.sq.kick(1.6); W.sound.play('error', { gain: .6 }); return } if (!b.wet && id !== b.sel) f.light.push(m[0], m[1], 0, 0, { amount: .2, r: 80 }); f.into = id; f.dongle.go(id, { via: 'zoom', rect: b.rect(b.at(id)) }) }, 'open')
    },
    tap(f, x, y) { return f.def.open(f, f.b.idAt(x, y), x, y) },
    click(f, right, down) { if (right) return; const o = f.b.die(f.b.sel); if (down) { o.s.to = .92; f.down = f.b.sel } else { if (f.down) f.b.die(f.down).s.to = 1; if (f.down === f.b.sel) f.def.open(f, f.b.sel); f.down = null } },
    // a push across the board: the sheet gives, holds, and springs back
    grab(f, x, y) { f.def.let(f); f.gx = x; f.gy = y; return true },
    drag(f, x, y) { const dx = x - f.gx, dy = y - f.gy; f.b.each((o, i) => { const m = f.b.mid(i), q = .2 * Math.exp(-Math.hypot(m[0] - x, m[1] - y) / 150); o.dx.to = clamp(dx, -200, 200) * q; o.dy.to = clamp(dy, -200, 200) * q }) },
    dragEnd(f) { f.b.each(o => { o.dx.to = 0; o.dy.to = 0 }) },
    // hold: the die comes off the sheet and the board is loose (edit.js)
    hold(f, x, y) { if (!W.faces.edit || f.opening) return false; const id = f.b.idAt(x, y); if (!id) return false; f.def.let(f); f.def.whole(f); f.b.lifted = { id, x, y }; f.dongle.go('edit', { via: 'none' }); return true },
    draw(f, g) { f.b.draw(g) },
  })
})()
