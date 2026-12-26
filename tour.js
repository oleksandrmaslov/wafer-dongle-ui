// The tour: shows the device by itself when nobody touches it. Every step is a real input, so what you see is what your own hand can do.
(() => {
  const W = window.WAFER, wait = s => ({ s }), T = window.TOUR = { running: false, start() { if (T.running || !window.APP || W.reduced()) return; T.running = true; T.g = script(); T.t = 0; T.hold = null; next() }, stop() { if (!T.running) return; T.running = false; const D = APP.dongle; if (D.g) D.up(); for (const r of [0, 1]) if (D.dev.mouse[r ? 'right' : 'left']) D.click(!!r, false); if (D.dev.plugged) APP.plug(false) } }
  const next = () => { if (!T.running) return; const n = T.g.next(); if (n.done) { T.running = false; return } T.t = n.value?.s ?? 0 }
  T.step = dt => { if (T.running && (T.t -= dt) <= 0) next() } // called once per frame by the page
  const go = function* (id, opt) { if (W.faces[id] && APP.dongle.cur.id !== id) { APP.dongle.go(id, opt); yield wait(1.1) } }
  const look = function* (x, y, dur = .35) { const D = APP.dongle, m = D.dev.mouse, a = m.x, b = m.y; for (let t = 0; t < 1; t += 1 / 60 / dur) { const q = t * t * (3 - 2 * t), k = 6 * t * (1 - t) / dur; D.pointer(a + (x - a) * q, b + (y - b) * q, (x - a) * k * 420, (y - b) * k * 420); yield wait(1 / 60) } }
  const drag = function* (pts, dur) { const D = APP.dongle; D.down(...pts[0]); yield wait(.05); const n = Math.round(dur * 60); for (let i = 1; i <= n; i++) { const q = i / n * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(q)), f = q - k; D.move(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f); yield wait(1 / 60) } D.up() }
  const press = function* (x, y, s) { const D = APP.dongle; D.down(x, y); yield wait(s); D.up(); yield wait(.5) }
  const click = function* (right = false) { const D = APP.dongle; D.click(right, true); yield wait(.12); D.click(right, false) }
  const turn = function* (n, gap = .09) { for (let i = 0; i < Math.abs(n); i++) { APP.dongle.wheel(Math.sign(n)); yield wait(gap) } }
  function* script() {
    for (; ;) {
      yield* go('time', { via: 'rise' }); yield wait(1.6); yield* press(330, 210, .12); yield wait(.8); yield* press(170, 200, 1.7); yield wait(.7)
      yield* go('idle', { via: 'roll', dir: 1 }); yield* look(.9, -.5); yield wait(.6); yield* look(-.8, .3, .25); yield wait(.4); yield* click(); yield wait(.5); yield* click(true); yield wait(.6); for (const x of [.8, -.7, .8, -.7, .6, -.5]) yield* look(x, 0, .11); yield wait(2.4)
      yield* go('strike', { via: 'roll', dir: 1 }); yield* look(.7, .2, .2); yield* look(-.3, .1, .2); yield wait(.5); APP.plug(true); yield wait(4.2); APP.plug(false); yield wait(1.4)
      yield* go('dpi', { via: 'roll', dir: 1 }); yield* turn(8, .07); yield wait(.7); yield* press(404, 312, .1); yield wait(1.5)
      yield* go('click', { via: 'roll', dir: 1 }); yield* click(); yield wait(.35); yield* click(true); yield wait(.35); yield* click(); yield* turn(4, .1); yield* click(); yield wait(.8)
      yield* go('link', { via: 'roll', dir: 1 }); for (const x of [.8, -.6, .7, -.4]) yield* look(x, x * .4, .28); yield* click(); yield wait(.7); yield* press(251, 205, .1); yield wait(2.2)
      yield* go('music', { via: 'roll', dir: 1 }); if (!APP.dongle.dev.music.playing) yield* press(251, 270, .1); yield wait(3); yield* press(364, 270, .1); yield wait(2.6); yield* turn(-6, .08); yield wait(1.2)
      yield* go('pc', { via: 'roll', dir: 1 }); yield wait(.8); yield* press(350, 130, .1); yield wait(2.2); yield* press(251, 200, .1); yield wait(1.2)
      yield* go('game', { via: 'roll', dir: 1 }); yield wait(.8); yield* press(251, 170, .1); yield wait(3.4)
      yield* go('match', { via: 'roll', dir: 1 }); for (let i = 0; i < 6; i++) { yield* click(); yield wait(.1) } yield* press(180, 170, .1); yield wait(.7); yield* click(true); yield wait(1.6)
      yield* go('timer', { via: 'roll', dir: 1 }); yield* turn(5, .08); yield wait(.8); yield* press(251, 200, .1); yield wait(2); yield* press(251, 200, .1); yield wait(.8)
      yield* go('next', { via: 'roll', dir: 1 }); yield wait(.8); yield* press(251, 170, .1); yield wait(1.8)
      yield* go('faces', { via: 'shrink', rect: [338, 277, 159, 129] }); yield* turn(3, .22); yield wait(.8); yield* go('time', { via: 'zoom', rect: [4, 4, 159, 129] }); yield* drag([[250, 330], [330, 260], [250, 180], [170, 250]], 1.2); yield wait(1.5)
    }
  }
})()
