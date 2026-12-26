// Hands: on the glass the pointer is a finger, everywhere else it is the visitor's real mouse. Also feeds the device what a browser can measure.
const W = window.WAFER, clamp = W.clamp
export class Hands {
  constructor(canvas, stage, dongle, { did = () => { }, wake = () => { }, face = () => { }, sound = () => { } } = {}) {
    Object.assign(this, { canvas, stage, dongle, did, wake }); this.finger = null; this.over = null; this.last = null; this.owed = 0; this.acc = 0; this.wait = 0; this.stamps = []; this.touch = new Map(); this.moving = 0; this.nextLoss = 18 + Math.random() * 14; this.space = false; this.frames = []; this.hz = 60
    const on = (el, n, f, o) => el.addEventListener(n, f, o), stop = e => e.preventDefault()
    on(canvas, 'contextmenu', stop); on(canvas, 'pointerdown', e => this.down(e)); on(window, 'pointermove', e => this.move(e)); on(window, 'pointerup', e => this.up(e)); on(window, 'pointercancel', e => this.up(e)); on(window, 'blur', () => this.release())
    on(canvas, 'mousedown', e => { if (e.button) stop(e) }); on(canvas, 'auxclick', stop); on(window, 'mouseup', e => { if (e.button > 2) stop(e) }) // no scrolling with the middle button, no going back with the side keys
    on(canvas, 'wheel', e => { stop(e); this.scroll(e) }, { passive: false }); on(document, 'touchmove', e => { if (!e.target.closest?.('[data-scroll]')) stop(e) }, { passive: false }); on(document, 'gesturestart', stop); on(document, 'dblclick', stop)
    on(window, 'keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const b = e.target.closest?.('button'), k = e.key; if (k === ' ' && b) return
      const n = +k; if (n >= 1 && n <= 9) face(n - 1); else if (dongle.cur?.id === 'faces' && (k === 'ArrowLeft' || k === 'ArrowRight')) dongle.wheel(k === 'ArrowLeft' ? 1 : -1); else if (dongle.cur?.id === 'faces' && k === 'Enter' && !b) { dongle.click(false, true); setTimeout(() => dongle.click(false, false), 90) } else if (k === 'ArrowLeft' || k === 'ArrowRight') { dongle.next(k === 'ArrowLeft' ? -1 : 1); did('swipe') } else if (k === 'ArrowUp') dongle.emit('home'); else if (k === 'ArrowDown') dongle.emit('down'); else if (k === 'm' || k === 'M') sound(); else if (k === ' ') { if (!e.repeat && !this.finger) { this.space = true; this.finger = { id: 'space', x: 251, y: 205, t: 0 }; dongle.down(251, 205) } } else return
      wake(); stop(e)
    }); on(window, 'keyup', e => { if (e.key === ' ' && this.space) { this.space = false; this.lift() } })
  }
  // ---------- the finger
  touchGlass(e, g) { this.finger = { id: e.pointerId, x: g.x, y: g.y, t: performance.now() }; this.held = 0; this.dongle.down(clamp(g.x, 0, W.W), clamp(g.y, 0, W.H)) }
  lift() { const f = this.finger; if (!f) return; this.finger = null; const g = this.dongle.g, mode = g?.mode; this.dongle.up(); if (mode === 'press' || mode === 'held') this.did('press'); if (mode === 'hold') this.did('hold'); if (mode === 'swipe') this.did('swipe') }
  release() { this.lift(); for (const r of [0, 1]) if (this.dongle.dev.mouse[r ? 'right' : 'left']) this.dongle.click(!!r, false); this.stage.keyDown = [false, false]; this.touch.clear(); this.space = false }
  // ---------- pointers
  down(e) {
    this.wake(); const x = e.clientX, y = e.clientY, g = this.stage.glassAt(x, y); try { this.canvas.setPointerCapture(e.pointerId) } catch { }
    if (e.pointerType === 'touch') { if (g?.on && !this.finger) return this.touchGlass(e, g); const what = this.stage.mouseAt(x, y); if (what === 'wheel') this.touch.set(e.pointerId, { what, y, acc: 0 }); else if (what) { this.touch.set(e.pointerId, { what }); this.dongle.click(what === 'right', true) } else { this.touch.set(e.pointerId, { what: 'desk' }); this.point(e) } return }
    if (e.button === 0 && g?.on && !this.finger) this.touchGlass(e, g); else if (e.button === 0) this.dongle.click(false, true); else if (e.button === 2) this.dongle.click(true, true); else if (e.button === 3 || e.button === 4) { this.stage.keyDown[e.button === 4 ? 0 : 1] = true; W.sound.play('click') } if (e.button) e.preventDefault()
  }
  up(e) {
    if (this.finger?.id === e.pointerId && (e.pointerType === 'touch' || e.button === 0 || e.type === 'pointercancel')) this.lift(); const t = this.touch.get(e.pointerId); if (t) { this.touch.delete(e.pointerId); if (t.what === 'left' || t.what === 'right') { this.dongle.click(t.what === 'right', false); this.did('click') } return }
    const m = this.dongle.dev.mouse; if (e.pointerType === 'touch') return; if (e.button === 0 && m.left || e.type === 'pointercancel' && m.left) { this.dongle.click(false, false); this.did('click') } if (e.button === 2 && m.right) { this.dongle.click(true, false); this.did('click') } if (e.button === 3) this.stage.keyDown[1] = false; if (e.button === 4) this.stage.keyDown[0] = false
  }
  move(e) {
    const n = e.getCoalescedEvents?.().length || 1, now = performance.now(); for (let i = 0; i < n; i++) this.stamps.push(now); const t = this.touch.get(e.pointerId)
    if (t?.what === 'wheel') { this.wake(); t.acc += t.y - e.clientY; t.y = e.clientY; while (Math.abs(t.acc) > 16) { this.owe(Math.sign(t.acc)); t.acc -= Math.sign(t.acc) * 16 } return } if (t && t.what !== 'desk') return
    // with several buttons down the browser sends no pointerdown for the second one, only a move with new buttons
    if (e.pointerType === 'mouse' && this.buttons !== undefined && this.buttons !== e.buttons) this.chord(e); this.buttons = e.buttons
    if (this.finger?.id === e.pointerId) { const g = this.stage.glassAt(e.clientX, e.clientY); if (g) { this.dongle.move(clamp(g.x, -40, W.W + 40), clamp(g.y, -40, W.H + 40), Math.max(.004, (now - this.finger.t) / 1000)); this.finger.t = now } this.wake() }
    if (e.pointerType !== 'touch' || t) { this.point(e); this.wake(true) }
  }
  chord(e) { const m = this.dongle.dev.mouse, l = !!(e.buttons & 1), r = !!(e.buttons & 2); if (r !== m.right) this.dongle.click(true, r); if (!this.finger && l !== m.left && e.target === this.canvas) this.dongle.click(false, l); this.stage.keyDown = [!!(e.buttons & 16), !!(e.buttons & 8)] }
  point(e) { // the pointer as the mouse: place round the dongle, speed in px per second
    const b = this.stage.glassBox(), x = clamp((e.clientX - (b[0] + b[2]) / 2) / (innerWidth * .55), -1, 1), y = clamp((e.clientY - (b[1] + b[3]) / 2) / (innerHeight * .55), -1, 1), now = performance.now(), p = this.last; let vx = 0, vy = 0; if (p) { const dt = clamp((now - p.t) / 1000, .004, .1), k = .5; vx = p.vx + ((e.clientX - p.x) / dt - p.vx) * k; vy = p.vy + ((e.clientY - p.y) / dt - p.vy) * k; if (now - p.t > 120) vx = vy = 0 } this.last = { x: e.clientX, y: e.clientY, t: now, vx, vy }
    this.dongle.pointer(x, y, vx, vy); if (Math.hypot(vx, vy) > 2200) this.did('fast'); this.over = e.pointerType === 'mouse' || e.pointerType === 'pen' ? this.stage.glassAt(e.clientX, e.clientY) : null; if (e.target !== this.canvas) this.over = null; this.canvas.style.cursor = this.over?.on ? 'pointer' : 'default'; this.moving = .3
  }
  scroll(e) { // whole detents, away from you is +. A mouse wheel sends big steps, a trackpad many small ones
    if (e.ctrlKey) return; this.wake(); const d = e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? 600 : 1); if (!d) return; if (Math.sign(d) !== Math.sign(this.acc)) this.acc = 0; const big = Math.abs(d) >= 50 && (d % 1 === 0 || e.deltaMode === 1); this.acc += d; const step = big ? Math.min(Math.abs(d), 120) : 42; while (Math.abs(this.acc) >= step - .01) { this.owe(-Math.sign(this.acc)); this.acc -= Math.sign(this.acc) * step; if (big) { this.acc = 0; break } }
  }
  owe(n) { this.owed = clamp(this.owed + n, -3, 3) }
  // ---------- once per frame
  step(dt, ms) {
    this.wait -= dt; if (this.owed && this.wait <= 0) { const n = Math.sign(this.owed); this.owed -= n; this.wait = 1 / 14; this.dongle.wheel(n); this.did('wheel') }
    if (this.over?.on && !this.finger) this.dongle.light.pour(this.over.x, this.over.y, .028, { r: 40 })
    const D = this.dongle.dev, now = performance.now(); while (this.stamps.length && now - this.stamps[0] > 1000) this.stamps.shift(); D.link.rate = this.stamps.length; this.moving -= dt; if (this.moving > 0 && (this.nextLoss -= dt) < 0) { D.link.lost++; this.nextLoss = 18 + Math.random() * 14 }
    if (ms > 0) { const f = D.fps, a = this.frames; f.times[f.i] = ms; f.i = (f.i + 1) % 120; a.push(ms); if (a.length > 120) a.shift(); if (a.length > 8) { const s = [...a].sort((x, y) => x - y), avg = a.slice(-30).reduce((x, y) => x + y, 0) / Math.min(30, a.length), best = 1000 / s[Math.floor(s.length * .15)]; let z = 60; for (const h of [60, 75, 90, 100, 120, 144, 165, 240]) if (Math.abs(h - best) < Math.abs(z - best)) z = h; this.hz = z; f.max = z; f.now = Math.min(z, Math.round(1000 / avg)); f.low = Math.min(f.now, Math.round(1000 / s[Math.floor(s.length * .97)])) } }
  }
}
