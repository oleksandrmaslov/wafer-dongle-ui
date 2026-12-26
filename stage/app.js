// The page: loads, puts the display on the stage, and the few words and buttons round it.
import { Stage, FINISH } from './stage.js'
import { Hands } from './input.js'
const W = window.WAFER, $ = s => document.querySelector(s), touch = matchMedia('(pointer: coarse)').matches, still = new URLSearchParams(location.search).has('still')
const ORDER = ['time', 'strike', 'dpi', 'click', 'link', 'music', 'pc', 'game', 'timer', 'match', 'next', 'idle']
const keep = { get(k) { try { return localStorage.getItem('wafer.' + k) } catch { return null } }, set(k, v) { try { localStorage.setItem('wafer.' + k, v) } catch { } } } // the visitor's last choice, if the browser lets us

export async function start({ scene, mesh, shades }) {
  await Promise.all(['500 40px Geist', '600 40px Geist'].map(f => document.fonts.load(f).catch(() => { }))) // without the font the words come in the next best one
  const faces = W.faces, order = ORDER.filter(k => faces[k]), picture = document.createElement('canvas'), chip = (() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n })()
  // a graphics chip inside the processor starts a step lower. The display gets as many pixels as the glass shows on this screen
  const ratio = /intel|iris|uhd graphics|radeon\(tm\) graphics|vega \d/i.test(chip) && !/arc\(tm\) [ab]\d/i.test(chip) ? 1.35 : 1.75, sharp = Math.min(devicePixelRatio || 1, ratio), wide = Math.min(innerWidth * .95, innerHeight * .58) * sharp / W.W
  const dongle = new W.Dongle(picture, { scale: wide > 1.45 && Math.min(innerWidth, innerHeight) >= 500 ? 2 : 1.5, order: order.length ? order : Object.keys(faces) }), stage = new Stage({ canvas: $('#stage'), picture, scene, mesh, shades, dongle, quality: { ratio } })
  dongle.go(faces.start ? 'start' : faces.time ? 'time' : Object.keys(faces)[0], { via: 'none' })

  // ---------- words: one gesture at a time
  const lessons = [['press', 'Press the glass'], ['hold', 'Hold it to go one layer down'], ['wheel', touch ? 'Turn the orange wheel' : 'Turn your wheel'], ['click', touch ? 'Tap the mouse to click' : 'Click beside the glass'], ...(touch ? [] : [['fast', 'Move your mouse fast']]), ['swipe', 'Swipe to the next face']], done = new Set(), line = $('#help'); let said = '', own = null
  const say = t => { if (t === said) return; said = t; line.classList.add('off'); setTimeout(() => { line.textContent = said; line.classList.remove('off') }, line.textContent ? 180 : 0) }
  const teach = () => say(own ?? lessons.find(l => !done.has(l[0]))?.[1] ?? (faces.faces && !done.has('home') ? 'Pull up for all faces' : 'Clock and mouse speed are real, the other values are examples'))
  const did = k => { if (window.TOUR?.running) return; if (k === 'hold') done.add('press'); if (!done.has(k)) { done.add(k); setTimeout(teach, 500) } }
  const help = t => { own = t || null; teach() }

  // ---------- faces
  const nav = $('#faces'), tabs = {}; for (const id of order) { const b = document.createElement('button'); b.type = 'button'; b.textContent = faces[id].name || id; b.addEventListener('click', () => { wake(); show(id) }); nav.append(b); tabs[id] = b }
  let last = order[0]; const board = id => { const f = dongle.cur; if (!f.def.open || f.def.open(f, id) === false) dongle.go(id, { via: 'sink' }) } // the board opens a die by itself
  const show = id => { const c = dongle.cur?.id; if (c === id || !faces[id]) return; if (c === 'faces') return board(id); const a = dongle.order.indexOf(c), b = dongle.order.indexOf(id); dongle.go(id, { via: a < 0 ? 'sink' : 'roll', dir: b > a ? 1 : -1 }) }
  const mark = id => { if (dongle.order.includes(id)) last = id; for (const k in tabs) { const on = k === id; tabs[k].setAttribute('aria-pressed', on); if (on) { const b = tabs[k], x = b.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2; nav.scrollTo({ left: x, behavior: W.reduced() ? 'auto' : 'smooth' }) } } }
  dongle.on('face', mark); mark(dongle.cur.id)
  dongle.on('home', () => { if (!faces.faces || dongle.cur.id === 'faces' || dongle.cur.id === 'edit') return; if (!window.TOUR?.running) { done.add('home'); setTimeout(teach, 500) } dongle.go('faces', { via: dongle.order.includes(dongle.cur.id) ? 'shrink' : 'sink' }) }); dongle.on('down', () => { if (dongle.cur.id === 'faces') board(last) })
  dongle.on('order', o => { if (o) dongle.order = [...o]; for (const id of dongle.order) if (tabs[id]) nav.append(tabs[id]) }) // the visitor has sorted the board

  nav.addEventListener('wheel', e => { nav.scrollLeft += e.deltaY + e.deltaX; e.preventDefault() }, { passive: false }); document.addEventListener('click', e => { if (e.detail) e.target.closest?.('button')?.blur() }) // after a click the space key belongs to the glass again

  // ---------- finish, cable, sound, closer
  const sw = [...document.querySelectorAll('#finish button')], setFinish = (n, quick) => { stage.setFinish(n, quick); sw.forEach(b => b.setAttribute('aria-pressed', b.dataset.finish === stage.finish)) }; sw.forEach(b => b.addEventListener('click', () => { wake(); setFinish(b.dataset.finish); keep.set('finish', stage.finish) })); if (FINISH[keep.get('finish')]) setFinish(keep.get('finish'), true)
  const press = (b, on, a, z) => { b.classList.toggle('on', on); b.textContent = on ? z : a }, bp = $('#plug'), bc = $('#closer'), bs = $('#sound')
  const plug = on => { stage.plug(on, W.reduced()); press(bp, on, 'Plug in the mouse', 'Unplug the mouse') }; stage.onplug = on => dongle.plug(on); bp.addEventListener('click', () => { wake(); plug(!stage.plugged) })
  const closer = on => { stage.close.to = on ? 1 : 0; if (W.reduced()) stage.close.jump(stage.close.to); press(bc, on, 'Closer', 'Step back'); document.body.classList.toggle('near', on) }; bc.addEventListener('click', () => { wake(); closer(!stage.close.to) }); addEventListener('keydown', e => { if (e.key === 'Escape' && stage.close.to) closer(false) })
  let loud = false; const listen = on => { loud = on; if (on) { W.sound.start(); W.sound.attach?.(dongle.dev) } W.sound.muted = !on; bs.setAttribute('aria-pressed', on); press(bs, on, 'Sound', 'Sound on') }, sound = () => { wake(); listen(!loud); keep.set('sound', loud ? 'on' : 'off') }; bs.addEventListener('click', sound)
  if (keep.get('sound') === 'on') { const first = e => { for (const n of ['pointerup', 'keydown']) removeEventListener(n, first, true); if (!loud && !e.target.closest?.('#sound')) listen(true) }; for (const n of ['pointerup', 'keydown']) addEventListener(n, first, true) } // a browser plays nothing before the first touch

  // ---------- hands, and the tour when nobody is there
  let alone = 0; const wake = () => { alone = 0; if (window.TOUR?.running) { TOUR.stop(); help() } }
  const hands = new Hands($('#stage'), stage, dongle, { did, wake, face: i => show(dongle.order[i]), sound }); if (touch) { stage.side = 44; dial($('#dial'), hands, wake) } // the wheel at the edge must not lie on the glass

  // ---------- time
  const ro = new ResizeObserver(() => { stage.size(innerWidth, innerHeight); if (still) stage.render() }); ro.observe(document.body); let before = 0, raf = 0, slow = 0, count = 0, level = 0
  let dpr = devicePixelRatio, rung = dongle.dev.timer.done; const step = (dt, ms = 0) => { if (dpr !== devicePixelRatio) { dpr = devicePixelRatio; stage.size() } hands.step(dt, ms); window.TOUR?.step?.(dt); dongle.frame(Math.min(dt, 1 / 15)); W.sound.frame?.(dongle.dev); if (dongle.dev.timer.done > rung) { rung = dongle.dev.timer.done; if (faces.timer && dongle.cur.id !== 'timer') dongle.go('timer', { via: 'rise' }) } stage.step(dt); stage.render() }
  const ease = ms => { // slower than it should be over 60 frames: give up the least visible thing first
    slow += ms; if (++count < 60) return; const avg = slow / 60; slow = count = 0; if (avg < 1000 / Math.min(hands.hz, 60) * 1.18 || level > 5) return; level++; const q = stage.q; if (level === 1) { q.bloom = .8; stage.card.material.uniforms.uCard.value.set(100, 86) } if (level === 2) q.ratio = 1.35; if (level === 3) q.ratio = 1.1; if (level === 4) q.mirror = false; if (level === 5) q.ratio = .85; if (level > 1) stage.size() }
  const loop = now => { raf = requestAnimationFrame(loop); const ms = before ? now - before : 16.7; before = now; if (ms < 1) return; step(Math.min(ms, 100) / 1000, ms); if (stage.t > 2 && ms < 250) ease(ms); alone += ms / 1000; if (alone > (dongle.cur.id === 'idle' ? 32 : 14) && window.TOUR && !TOUR.running && !W.reduced()) { TOUR.start(); if (TOUR.running) help(touch ? 'This is the tour. Touch the glass to take over' : 'This is the tour. Move your mouse to take over') } }
  const run = on => { cancelAnimationFrame(raf); before = 0; if (on && !still) raf = requestAnimationFrame(loop) }; document.addEventListener('visibilitychange', () => { if (document.hidden) hands.release(); if (loud) W.sound.muted = document.hidden; run(!document.hidden) })
  $('#stage').addEventListener('webglcontextlost', e => { e.preventDefault(); run(false); help('The graphics chip took a break. Load the page again.') })
  window.APP = { get lum() { return stage.lum }, dongle, stage, setFinish, plug, closer, help, feed: hands, step, show, run, FINISH }; document.body.classList.add('ready'); teach(); run(!document.hidden)
}

// a small ridged wheel at the edge for fingers
function dial(el, hands, wake) {
  el.hidden = false; const g = el.querySelector('i'); let y = 0, acc = 0, at = 0, id = null; const paint = () => { g.style.backgroundPosition = `0 0, 0 0, 0 ${at}px` }
  el.addEventListener('pointerdown', e => { id = e.pointerId; y = e.clientY; acc = 0; el.setPointerCapture(id); wake(); e.preventDefault() }); el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = y - e.clientY; y = e.clientY; acc += d; at -= d; paint(); wake(); while (Math.abs(acc) > 14) { hands.owe(Math.sign(acc)); acc -= Math.sign(acc) * 14 } }); const end = () => { id = null }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
  el.addEventListener('keydown', e => { const n = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0; if (n) { hands.owe(n); at -= n * 14; paint(); e.preventDefault(); e.stopPropagation() } })
}
