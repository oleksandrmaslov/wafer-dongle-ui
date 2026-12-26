// WAFER design system, drawing. Dies, numerals, the rim, wafers and words, all of them able to bend, stretch and glow.
// Every call paints twice: the colour, and an energy map that tells the light where to glow (red) and what keeps its own colour (green).
(() => {
  const W = window.WAFER, { W: GW, H: GH, R, C0 } = W, CX = GW / 2, CY = GH / 2, H2 = Math.SQRT1_2
  // ---------- the bend. A flat sheet is laid over the glass: its edges land on the outline, its corners bend
  W.bend = (inset, q = 1.7) => {
    const A = CX - inset, B = CY - inset, r = Math.max(R - inset, 0), k = r * (1 - H2), S = Math.min(r * 2.1, Math.min(A, B) * .98)
    const run = (a, p) => { const s = p - (a - S); return s > 0 ? k * (s / S) ** 2 : 0 }, dip = (a, p) => { const d = p - run(a, p) - (a - r); return d > 0 ? r - Math.sqrt(Math.max(0, r * r - d * d)) : 0 }
    const f = (x, y) => { // outside the sheet it carries on in a straight line, so that things may fly off
      const X = x - CX, Y = y - CY, ax = Math.abs(X), ay = Math.abs(Y), x1 = Math.min(ax, A), y1 = Math.min(ay, B), u = (x1 / A) ** q, v = (y1 / B) ** q
      return [CX + Math.sign(X) * (ax - dip(B, y1) * u - v * (run(A, x1) - u * k)), CY + Math.sign(Y) * (ay - dip(A, x1) * v - u * (run(B, y1) - v * k))]
    }
    f.corner = (x, y) => Math.abs(Math.abs(x - CX) - A) < 6 && Math.abs(Math.abs(y - CY) - B) < 6; return f
  }
  const BENDS = { glass: W.bend(0), core: W.bend(C0) }
  // the sheet as cloth over a dome: even in the middle, narrower towards the edge
  W.drape = (k = 1.32) => { const f = BENDS.glass, s = Math.sin(k), g = q => Math.sin(k * W.clamp(q, -1.18, 1.18)) / s, h = (x, y) => f(CX + CX * g((x - CX) / CX), CY + CY * g((y - CY) / CY)); h.corner = f.corner; return h }
  BENDS.cloth = W.drape(); BENDS.tiles = W.drape(1.15)
  // ---------- the rim: u is 0 to 1 clockwise from the top middle, v is px in from the edge
  const TOP = GW - 2 * R, SIDE = GH - 2 * R, ARC = Math.PI / 2 * (R - 26); W.LEN = 2 * (TOP + SIDE) + 4 * ARC
  W.rim = (u, v) => {
    let s = (((u % 1) + 1) % 1) * W.LEN; const q = R - v, h = TOP / 2
    if (s <= h) return [CX + s, v]; s -= h; let t = s / ARC * Math.PI / 2
    if (s <= ARC) return [GW - R + q * Math.sin(t), R - q * Math.cos(t)]; s -= ARC
    if (s <= SIDE) return [GW - v, R + s]; s -= SIDE; t = s / ARC * Math.PI / 2
    if (s <= ARC) return [GW - R + q * Math.cos(t), GH - R + q * Math.sin(t)]; s -= ARC
    if (s <= TOP) return [GW - R - s, GH - v]; s -= TOP; t = s / ARC * Math.PI / 2
    if (s <= ARC) return [R - q * Math.sin(t), GH - R + q * Math.cos(t)]; s -= ARC
    if (s <= SIDE) return [v, GH - R - s]; s -= SIDE; t = s / ARC * Math.PI / 2
    if (s <= ARC) return [R - q * Math.cos(t), R - q * Math.sin(t)]; s -= ARC; return [R + s, v]
  }
  // where on the rim is the point nearest to x, y
  W.rimOf = (x, y) => { const X = Math.abs(x - CX), Y = Math.abs(y - CY), a = TOP / 2, b = SIDE / 2, Q = a + ARC + b, q = X > a && Y > b ? a + Math.atan2(X - a, Y - b) / (Math.PI / 2) * ARC : X - a > Y - b ? a + ARC + b - Math.min(Y, b) : Math.min(X, a); return (x >= CX ? (y < CY ? q : 2 * Q - q) : (y >= CY ? 2 * Q + q : 4 * Q - q)) / (4 * Q) }
  W.along = (x, y, dx, dy) => { const u = W.rimOf(x, y), a = W.rim(u - .004, 20), b = W.rim(u + .004, 20), tx = b[0] - a[0], ty = b[1] - a[1]; return Math.abs(dx * tx + dy * ty) > Math.abs(dx * ty - dy * tx) } // does a finger that starts here follow the rim, or cross it
  W.edge = (x, y) => { const dx = Math.abs(x - CX) - (CX - R), dy = Math.abs(y - CY) - (CY - R); return R - (dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy)) } // px in from the edge
  W.ROWS = [[31, 46], [18.5, 28.5], [9.5, 16], [4, 7.5], [1.2, 2.4]] // the same die, seen steeper and steeper
  // ---------- outlines: polygon [x, y, radius] to curves, and curves through a bend
  const outline = P => {
    const n = P.length, k = .4477, out = []; let first, last
    for (let i = 0; i < n; i++) {
      const [x, y, r = 0] = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n], la = Math.hypot(a[0] - x, a[1] - y) || 1, lb = Math.hypot(b[0] - x, b[1] - y) || 1, q = Math.min(r, la / 2, lb / 2)
      const s = [x + (a[0] - x) / la * q, y + (a[1] - y) / la * q], e = [x + (b[0] - x) / lb * q, y + (b[1] - y) / lb * q]
      if (last) out.push([last, null, null, s]); else first = s
      if (q > .05) out.push([s, [x + (s[0] - x) * k, y + (s[1] - y) * k], [x + (e[0] - x) * k, y + (e[1] - y) * k], e]); last = e
    }
    out.push([last, null, null, first]); return out
  }
  const at = (c, t) => { if (!c[1]) return [c[0][0] + (c[3][0] - c[0][0]) * t, c[0][1] + (c[3][1] - c[0][1]) * t]; const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; return [a * c[0][0] + b * c[1][0] + d * c[2][0] + e * c[3][0], a * c[0][1] + b * c[1][1] + d * c[2][1] + e * c[3][1]] }
  const trace = (path, curves, f, step) => {
    let open = false
    for (const c of curves) {
      const len = Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]); if (len < .01) continue
      if (!f) { if (!open) path.moveTo(c[0][0], c[0][1]); c[1] ? path.bezierCurveTo(c[1][0], c[1][1], c[2][0], c[2][1], c[3][0], c[3][1]) : path.lineTo(c[3][0], c[3][1]); open = true; continue }
      const n = Math.max(1, Math.ceil(len / step)), h = 1 / n, e = 2e-3; let p = f(...at(c, 0)); if (!open) path.moveTo(p[0], p[1]); open = true
      for (let i = 0; i < n; i++) { const a = i * h, b = a + h, q = f(...at(c, b)), pa = f(...at(c, a + e)), qa = f(...at(c, b - e)), m = h / 3 / e; path.bezierCurveTo(p[0] + (pa[0] - p[0]) * m, p[1] + (pa[1] - p[1]) * m, q[0] - (q[0] - qa[0]) * m, q[1] - (q[1] - qa[1]) * m, q[0], q[1]); p = q }
    }
    // no closePath here and below: a fill closes every shape by itself, and Chrome measures the whole path again on each call
  }
  const sharp = (P, f) => f && f.corner ? P.map(p => f.corner(p[0], p[1]) ? [p[0], p[1], 0] : p) : P
  const box = (x, y, w, h, r) => [[x, y, r], [x + w, y, r], [x + w, y + h, r], [x, y + h, r]]
  // ---------- numerals: a solid die, cut by streets. k = how far the saw is: 0 is the solid die, 1 the finished digit
  const glyph = (ch, w, h, s, r, k = 1) => {
    const c0 = [0, 0, r], c1 = [w, 0, r], c2 = [w, h, r], c3 = [0, h, r]; if (k < .03) return [[c0, c1, c2, c3]]
    const u = h * .335, l = h * .665, a = s / 2, f = w * .66 * k, b = w - f, i = Math.min(3, s / 3), e = a, m = w / 2, hl = w * .2 * k, nx = (m + a) * k
    const L = y => [[0, y + a, i], [f, y + a, e], [f, y - a, e], [0, y - a, i]], Q = y => [[w, y - a, i], [b, y - a, e], [b, y + a, e], [w, y + a, i]], slot = y => [[m - hl, y - a, e], [m - hl, y + a, e], [m + hl, y + a, e], [m + hl, y - a, e]]
    const notch = y => { const ny = h - (h - y) * k; return [[nx, h, r], [nx, ny, i * 2], [0, ny, r]] }
    switch (+ch) {
      case 0: return [[c0, c1, c2, c3], [[m - a, h * (.5 - .23 * k), e], [m - a, h * (.5 + .23 * k), e], [m + a, h * (.5 + .23 * k), e], [m + a, h * (.5 - .23 * k), e]]]
      case 1: { const x0 = w * .14 * k, x1 = w - w * .24 * k, x2 = x0 + w * .2 * k, y2 = h - h * .7 * k; return [[[x0, 0, r], [x1, 0, r], [x1, h, r], [x2, h, r], [x2, y2, i * 2], [x0, y2, r * .7]]] }
      case 2: return [[c0, c1, ...Q(l), c2, c3, ...L(u)]]
      case 3: return [[c0, c1, c2, c3, ...L(l), ...L(u)]]
      case 4: return [[c0, [m - a, 0, i], [m - a, h * .4 * k, e], [m + a, h * .4 * k, e], [m + a, 0, i], c1, c2, ...notch(l + a)]]
      case 5: return [[c0, c1, ...Q(u), c2, c3, ...L(l)]]
      case 6: return [[c0, c1, ...Q(u), c2, c3], slot(l)]
      case 7: return [[c0, c1, c2, ...notch(u + a)]]
      case 8: return [[c0, c1, c2, c3], slot(u), slot(l)]
      case 9: return [[c0, c1, c2, c3, ...L(l)], slot(u)]
    }
    return [[c0, c1, c2, c3]]
  }
  // where the saw blade is right now, for sparks and light
  const saw = (ch, w, h, k) => { const u = h * .335, l = h * .665, f = w * .66 * k, m = w / 2, o = w * .2 * k; return { 0: [[m, h * (.5 - .23 * k)], [m, h * (.5 + .23 * k)]], 1: [[w * .34 * k, h * (1 - .7 * k)]], 2: [[f, u], [w - f, l]], 3: [[f, u], [f, l]], 4: [[m, h * .4 * k], [m * k, h - (h - l) * k]], 5: [[w - f, u], [f, l]], 6: [[w - f, u], [m + o, l]], 7: [[m * k, h - (h - u) * k]], 8: [[m + o, u], [m - o, l]], 9: [[m + o, u], [f, l]] }[+ch] || [] }
  // places of digits on the glass: [x, y, w, h, street, corner, bend]
  const S = W.set = {
    Clock: [0, 1, 2, 3].map(i => [C0 + (i % 2) * 202, C0 + (i > 1) * 156, 192, 146, 10, 20, 'core']),
    Full: [0, 1].map(i => [i * 256, 0, 246, GH, 40, 30, 'glass']), Pair: [0, 1].map(i => [C0 + i * 202, C0, 192, 238, 11, 22, 'core']),
    Row: [0, 1, 2, 3].map(i => [C0 + i * 101, C0, 91, 200, 9, 14, 'core']), Triple: [0, 1, 2].map(i => [C0 + i * 134.7, C0, 124.6, 238, 10, 18, 'core']), Small: [0, 1].map(i => [i * 84, 0, 78, 90, 7, 12, null]),
  }
  const css = {}, tint = c => css[c] || (css[c] = W.color[c] || c)
  // ---------- the pen
  W.Pen = class {
    constructor(scale = 2) { const mk = () => { const c = document.createElement('canvas'); c.width = GW * scale; c.height = GH * scale; return c }; this.k = scale; this.col = mk(); this.aux = mk(); this.c = this.col.getContext('2d'); this.a = this.aux.getContext('2d'); this.both = [this.c, this.a]; this.alpha = 1; this.stack = [] }
    begin() { for (const c of this.both) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, this.col.width, this.col.height); c.setTransform(this.k, 0, 0, this.k, 0, 0) } this.alpha = 1 }
    // paint a path: o.c colour, o.e energy 0 to 1, o.a opacity, o.union = true lets shapes in one path overlap without holes, o.keep = true keeps its own colour under the light (orange, yellow and words do this by themselves)
    paint(path, o = {}) {
      const c = o.c || 'bone', keep = o.keep ?? (c === 'melt' || c === 'limit'), al = this.alpha * (o.a ?? 1); if (al <= .003) return
      this.c.globalAlpha = al; this.c.fillStyle = tint(c); this.c.fill(path, o.union ? 'nonzero' : 'evenodd'); this.a.globalAlpha = al; this.a.fillStyle = `rgb(${W.clamp(o.e || 0) * 255 | 0} ${keep ? 255 : 0} 0)`; this.a.fill(path, o.union ? 'nonzero' : 'evenodd')
    }
    // everything inside fn is moved, scaled (sx, sy), turned (rot, radians) about x, y and faded (a). Shapes in it no longer bend by their new place, they carry their bend along
    put({ x = CX, y = CY, dx = 0, dy = 0, sx = 1, sy = sx, rot = 0, a = 1 }, fn) { const al = this.alpha; this.alpha *= a; for (const c of this.both) { c.save(); c.translate(x + dx, y + dy); if (rot) c.rotate(rot); c.scale(sx, sy); c.translate(-x, -y) } fn(); for (const c of this.both) c.restore(); this.alpha = al }
    // draw fn only inside a path, e.g. a fill level
    clip(path, fn) { for (const c of this.both) { c.save(); c.clip(path, 'evenodd') } fn(); for (const c of this.both) c.restore() }
    // a liquid: draws fn below the surface y(x). y may be a number or a function, x from 0 to 502
    pour(y, fn) { const p = new Path2D(); if (typeof y === 'number') p.rect(-60, y, GW + 120, GH + 60 - y); else { p.moveTo(-60, GH + 60); for (let x = -60; x <= GW + 60; x += 8) p.lineTo(x, y(x)); p.lineTo(GW + 60, GH + 60) } this.clip(p, fn) }
    // blur everything in fn by px. Browsers without canvas blur draw it lighter instead
    soft(px, fn) { if (px < .4) return fn(); const ok = 'filter' in this.c, al = this.alpha; if (ok) for (const c of this.both) c.filter = `blur(${px * this.k}px)`; else this.alpha *= 1 / (1 + px * .12); fn(); if (ok) for (const c of this.both) c.filter = 'none'; this.alpha = al }
    // one die. o: c, e, a, r (corner), bend ('core', 'glass', 'tiles', 'cloth' or none), sx, sy, rot, dx, dy (moved and stretched about its own middle, before it bends)
    die(x, y, w, h, o = {}) { const p = new Path2D(); this.trace(p, [box(x, y, w, h, o.r ?? 14)], x + w / 2, y + h / 2, o); this.paint(p, o) }
    // any outline: loops of [x, y, radius]
    poly(loops, o = {}) { const P = loops.flat(), xs = P.map(p => p[0]), ys = P.map(p => p[1]), p = new Path2D(); this.trace(p, loops, (Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, o); this.paint(p, o) }
    trace(path, loops, mx, my, o) {
      const f = typeof o.bend === 'function' ? o.bend : BENDS[o.bend], sx = o.sx ?? 1, sy = o.sy ?? 1, dx = o.dx || 0, dy = o.dy || 0, rot = o.rot || 0, still = sx === 1 && sy === 1 && !dx && !dy && !rot, cs = Math.cos(rot), sn = Math.sin(rot)
      const g = still ? f : (x, y) => { const X = (x - mx) * sx, Y = (y - my) * sy, a = mx + dx + X * cs - Y * sn, b = my + dy + X * sn + Y * cs; return f ? f(a, b) : [a, b] }
      for (const L of loops) trace(path, outline(still ? sharp(L, f) : L), g, o.step || 26)
    }
    // one digit. place = one entry of WAFER.set, o.cut 0 to 1 = how far the saw is, o.spark = energy of the saw blade
    digit(ch, place, o = {}) {
      const [x, y, w, h, s, r, b] = place, ox = x + (o.x || 0), oy = y + (o.y || 0), P = glyph(ch, w, h, o.street ?? s, r, o.cut ?? 1).map(L => L.map(([a, d, q]) => [a + ox, d + oy, q])), q = { bend: b, ...o }, p = new Path2D(); this.trace(p, P, ox + w / 2, oy + h / 2, q); this.paint(p, q)
      if (o.spark > .02) for (const [a, d] of saw(ch, w, h, o.cut ?? 1)) this.dot(ox + a, oy + d, s * .55 + 2, { c: 'bone', e: o.spark, a: Math.min(1, o.spark * 1.6), bend: b })
    }
    dot(x, y, r, o = {}) { const f = typeof o.bend === 'function' ? o.bend : BENDS[o.bend]; if (f)[x, y] = f(x, y); const p = new Path2D(); p.ellipse(x, y, r * (o.sx ?? 1), r * (o.sy ?? 1), o.rot || 0, 0, 7); this.paint(p, o) }
    // words. size in px (30 or more), o: align, bold, c, e, a, w (max width), sx, sy, track
    text(s, x, y, size, o = {}) {
      for (const c of this.both) { c.save(); c.font = `${o.bold ? 600 : 500} ${size}px Geist, Inter, system-ui, sans-serif`; if ('letterSpacing' in c) c.letterSpacing = (o.track ?? -.025) * size + 'px'; c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic'; c.translate(x, y); c.scale(o.sx ?? 1, o.sy ?? 1); c.globalAlpha = this.alpha * (o.a ?? 1); c.fillStyle = c === this.c ? tint(o.c || 'bone') : `rgb(${W.clamp(o.e || 0) * 255 | 0} 255 0)`; c.fillText(s, 0, 0, o.w); c.restore() }
    }
    // the rim. fn(i) gives nothing, a colour, or { c, e, a, rows (1 to 5, from inside), push (px inwards), grow (longer inwards, px), wide (1 = full column) }
    ring(n, fn, { gap = 3, shift = 0 } = {}) {
      const by = new Map(), g = gap / W.LEN / 2
      for (let i = 0; i < n; i++) {
        let q = fn(i); if (!q) continue; if (typeof q === 'string') q = { c: q }; const c = q.c === 'dim' ? 'rim' : q.c || 'bone', e = Math.round(W.clamp(q.e || 0) * 24) / 24, a = Math.round((q.a ?? 1) * 24) / 24; if (a <= 0) continue
        const key = c + e + '|' + a; let b = by.get(key); if (!b) by.set(key, b = { p: new Path2D(), c, e, a, keep: q.keep })
        const push = q.push || 0, m = (i + .5 + shift) / n, hw = (.5 / n - g) * (q.wide ?? 1), rows = q.rows ?? 5
        for (let k = 0; k < Math.min(5, Math.ceil(rows)); k++) { const [v0, v1] = W.ROWS[k], part = Math.min(1, rows - k), s = 1 + Math.max(-.9, push / 60), a0 = v1 - (v1 - v0) * part; W.cell(b.p, m - hw, m + hw, Math.max(.6, a0 * s), Math.max(1, v1 * s + (k ? 0 : q.grow || 0)), Math.min(2.5, (v1 - v0) / 3)) }
      }
      for (const b of by.values()) this.paint(b.p, b)
    }
    // bars that stand on the rim and grow inwards. fn(i) gives { len, c, e, a } with len in px
    bars(n, fn, { gap = 2.6, from = 1.5 } = {}) { const by = new Map(), g = gap / W.LEN / 2; for (let i = 0; i < n; i++) { const q = fn(i); if (!q || q.len < .5) continue; const c = q.c === 'dim' ? 'rim' : q.c || 'bone', e = Math.round(W.clamp(q.e || 0) * 24) / 24, a = Math.round((q.a ?? 1) * 24) / 24, key = c + e + '|' + a; let b = by.get(key); if (!b) by.set(key, b = { p: new Path2D(), c, e, a }); W.cell(b.p, i / n + g, (i + 1) / n - g, from + (q.at || 0), from + (q.at || 0) + q.len, 2) } for (const b of by.values()) this.paint(b.p, b) }
    // dies laid over the whole glass like cloth. fn(i, x, y, col, row) with x, y from -1 to 1 gives nothing, a colour, or { c, e, a, s (size), dx, dy }
    wafer(cols, rows, fn, { gap = 3, bend = 'cloth', r = 4 } = {}) {
      const f = typeof bend === 'function' ? bend : BENDS[bend], w = GW / cols, h = GH / rows, by = new Map(), hw = (w - gap) / 2, hh = (h - gap) / 2; let i = 0
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        let q = fn(i++, (x + .5) / cols * 2 - 1, (y + .5) / rows * 2 - 1, x, y); if (!q) continue; if (typeof q === 'string') q = { c: q }; const c = q.c || 'bone', e = Math.round(W.clamp(q.e || 0) * 24) / 24, a = Math.round((q.a ?? 1) * 24) / 24, s = q.s ?? 1; if (a <= 0 || s <= .02) continue
        const key = c + e + '|' + a; let b = by.get(key); if (!b) by.set(key, b = { p: new Path2D(), c, e, a }); const mx = (x + .5) * w + (q.dx || 0), my = (y + .5) * h + (q.dy || 0), A = hw * s, B = hh * s, k = Math.min(r, A, B), P = b.p
        const p = [[-A, -B + k], [-A + k, -B], [A - k, -B], [A, -B + k], [A, B - k], [A - k, B], [-A + k, B], [-A, B - k]].map(v => f(mx + v[0], my + v[1])), o = [[-A, -B], [A, -B], [A, B], [-A, B]].map(v => f(mx + v[0], my + v[1])); P.moveTo(p[0][0], p[0][1]); for (let j = 0; j < 4; j++) { P.quadraticCurveTo(o[j][0], o[j][1], p[j * 2 + 1][0], p[j * 2 + 1][1]); const z = p[(j * 2 + 2) % 8]; P.lineTo(z[0], z[1]) }
      }
      for (const b of by.values()) this.paint(b.p, b)
    }
  }
  W.cell = (P, u0, u1, v0, v1, r = 2) => { // one die on the rim, bent where the rim bends
    if (u1 <= u0) return; const n = Math.max(1, Math.ceil((u1 - u0) * W.LEN / 7)), d = Math.min(r / W.LEN, (u1 - u0) / 2), k = Math.min(r, Math.abs(v1 - v0) / 2), M = p => P.lineTo(p[0], p[1]), Q = (o, p) => P.quadraticCurveTo(o[0], o[1], p[0], p[1]); let p = W.rim(u0 + d, v0); P.moveTo(p[0], p[1])
    for (let i = 1; i < n; i++) M(W.rim(u0 + (u1 - u0) * i / n, v0)); M(W.rim(u1 - d, v0)); Q(W.rim(u1, v0), W.rim(u1, v0 + k)); M(W.rim(u1, v1 - k)); Q(W.rim(u1, v1), W.rim(u1 - d, v1)); for (let i = n - 1; i > 0; i--) M(W.rim(u0 + (u1 - u0) * i / n, v1)); M(W.rim(u0 + d, v1)); Q(W.rim(u0, v1), W.rim(u0, v1 - k)); M(W.rim(u0, v0 + k)); Q(W.rim(u0, v0), W.rim(u0 + d, v0))
  }
  // ---------- a digit that can change: it heals to a solid die, gives a little, and is cut again
  W.Numeral = class {
    constructor(ch = '0') { this.ch = String(ch); this.want = this.ch; this.cut = new W.Ramp(1); this.sx = new W.Spring(1, 'die'); this.sy = new W.Spring(1, 'die'); this.glow = new W.Glow(.04, .35); this.spark = 0; this.state = 'rest'; this.delay = 0; this.onland = null }
    // set('7') cuts a new digit, set('7', { delay: .1, fast: true }) for running numbers
    set(ch, { delay = 0, fast = false } = {}) { ch = String(ch); if (ch === this.want) return this; this.want = ch; this.fast = fast; this.delay = delay; if (this.state === 'rest' || this.state === 'saw') this.state = 'wait'; return this }
    jump(ch) { this.ch = this.want = String(ch); this.cut.jump(1); this.state = 'rest'; return this }
    step(dt) {
      const b = W.beat * (this.fast ? .5 : 1)
      if (this.state === 'wait' && (this.delay -= dt) <= 0) { this.state = 'heal'; this.cut.go(0, b * 1.6); this.sx.kick(this.fast ? 1 : 2.2); this.sy.kick(this.fast ? -1.4 : -3) }
      if (this.state === 'heal' && this.cut.rest) { this.ch = this.want; this.state = 'saw'; this.cut.go(1, b * 4.5); if (this.onland) this.onland(this) }
      this.spark = this.state === 'saw' && !this.fast ? Math.sin(Math.PI * this.cut.t) ** .6 : 0
      if (this.state === 'saw' && this.cut.rest) { this.state = this.want === this.ch ? 'rest' : 'wait'; if (!this.fast) { this.sy.kick(1.6); this.sx.kick(-1); this.glow.hit(.3) } }
      this.cut.step(dt); this.sx.step(dt); this.sy.step(dt); this.glow.step(dt)
    }
    get rest() { return this.state === 'rest' && this.sx.rest && this.sy.rest }
    draw(g, place, o = {}) { g.digit(this.ch, place, { cut: this.cut.x, spark: this.spark, e: this.glow.x, ...o, sx: this.sx.x * (o.sx ?? 1), sy: this.sy.x * (o.sy ?? 1) }) }
  }
})()
