// The stage: both products on a dark desk, lit by the room and by the display itself. Reads the device (dongle.dev), never changes it.
import * as T from 'three'
import * as S from './shaders.js'
import { Rope } from './cable.js'
const W = window.WAFER, { GLASS } = S, rad = Math.PI / 180, V = (...a) => new T.Vector3(...a), clamp = W.clamp, mix = W.mix
export const FINISH = { // row in the ramp, metal, roughness, coat
  nitride: { row: 0, look: [0, .8, .36, .35], ramp: [[0, '#0d1030'], [.22, '#1b1f6e'], [.42, '#4a1f86'], [.62, '#8a2a6a'], [.82, '#c2623a'], [1, '#e0a050']] },
  bone: { row: 1, look: [1, 0, .5, .12], ramp: [[0, '#dcd7ca'], [1, '#dcd7ca']] },
  mineral: { row: 2, look: [2, 0, .74, 0], ramp: [[0, '#8b8c88'], [1, '#8b8c88']] },
  underfire: { row: 3, look: [3, 0, .5, .1], ramp: [[0, '#0c0d0f'], [.3, '#1d0b0a'], [.6, '#7a1406'], [1, '#ff3a08']] },
}
const ORANGE = [.74, .036, .002], CABLE = [.024, .028, .032], STEEL = [.42, .44, .47]
// the wheel has 36 equal grooves: turned by one of them it looks the same. So it only ever turns within one groove and its shade stays where the shell throws it. It rests at -2.5 or 2.5 degrees
const groove = a => { const g = 10 * rad; return ((a - g / 4 + g / 2) % g + g) % g - g / 2 }
// where the camera stands. w = width / height. Angles in degrees, millimetres. tall = the height of the picture at the place it looks at. x, y: place of that point on screen, 0 to 1
const VIEWS = [
  { w: .46, at: [-34, -12, 10], turn: 4, down: 40, tall: 162, fov: 17, x: .47, y: .378, low: [148, 260], mouse: [-9, -101], lead: [330, 2, 12, 366] },
  { w: .84, at: [-34, -8, 12], turn: 5, down: 37, tall: 119, fov: 19, x: .36, y: .43, low: [140, 270], mouse: [4, -98], lead: [330, 6, 13, 368] },
  { w: 1.02, at: [-34, -8, 12], turn: 5, down: 36, tall: 112, fov: 19, x: .33, y: .42, low: [110, 230], mouse: [8, -97], lead: [330, 6, 13, 368] },
  { w: 1.26, at: [-34, 6, 20], turn: 2, down: 23, tall: 76, fov: 27, x: .30, y: .45, low: [-50, 150], mouse: [48, 60], lead: [330, 150, 34, 420] },
  { w: 1.6, at: [-34, 6, 20], turn: 2, down: 22, tall: 67, fov: 27, x: .285, y: .475, low: [-50, 150], mouse: [53, 62], lead: [330, 150, 34, 420] },
  { w: 2.2, at: [-34, 6, 20], turn: 2, down: 22, tall: 67, fov: 27, x: .31, y: .475, low: [-50, 150], mouse: [53, 62], lead: [330, 150, 34, 420] },
]

export class Stage {
  constructor({ canvas, picture, scene, mesh, shades, dongle, quality = {} }) {
    this.dongle = dongle; this.def = scene; this.q = { bloom: 1, ratio: 1.75, mirror: true, ...quality }; this.canvas = canvas
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.setClearColor(0x000000, 1); r.autoClear = false; r.info.autoReset = false
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(22, 1, 20, 2600); this.cam.up.set(0, 0, 1); this.t = 0
    this.lib = S.library(scene); const FL = '#define FRAGMENT 1\n' + this.lib
    // ---- the display as a picture and as a lamp
    const pic = this.pic = new T.CanvasTexture(picture); pic.flipY = false; pic.colorSpace = T.NoColorSpace; pic.generateMipmaps = true; pic.minFilter = T.LinearMipmapLinearFilter; pic.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy())
    const target = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o })
    this.tiny = target(...S.PATCH, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.lamp = target(96, 80); this.near = target(96, 80); this.far = target(96, 80); this.swap = target(96, 80); this.mirrored = target(8, 8, { depthBuffer: true, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
    this.fade = new T.Vector4(0, 10, 130, 330); this.u = { uFade: { value: this.fade }, uLow: { value: new T.Vector2(-2, -1) }, uMirror: { value: 1 }, uRoom: { value: 0 }, uEmit: { value: 2.2 }, uGC: { value: V() }, uGX: { value: V() }, uGT: { value: V() }, uGN: { value: V() }, uTiny: { value: this.tiny.texture }, uNear: { value: this.near.texture }, uFar: { value: this.far.texture }, uFilm: { value: this.filmT() } }
    const flat = (fs, uniforms) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: S.flatVS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false })
    this.fs = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); this.fs.frustumCulled = false; this.fsScene = new T.Scene(); this.fsScene.add(this.fs); this.fsCam = new T.Camera()
    this.lampM = flat(S.lampFS, { uPicture: { value: pic }, uPad: { value: 3 }, uLod: { value: 3 }, uCell: { value: new T.Vector2() } }); this.blurM = flat(S.blurFS, { uIn: { value: null }, uStep: { value: new T.Vector2() } })
    // ---- materials
    const mat = (fs, extra, o = {}) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: this.lib + S.partVS, fragmentShader: FL + fs, side: T.DoubleSide, uniforms: { ...this.u, uKeys: { value: new T.Vector2() }, ...extra }, ...o })
    this.paint = { uRamp: { value: this.ramp() }, uOld: { value: new T.Vector4(...FINISH.nitride.look) }, uNew: { value: new T.Vector4(...FINISH.nitride.look) }, uFront: { value: 999 }, uUnder: { value: V(-.5, -.25, -.83).normalize() } }; this.front = null; this.finish = 'nitride'
    // ---- parts
    const parts = this.parts = {}; const dv = new DataView(mesh), hl = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(mesh, 4, hl))), base = 4 + hl; this.tris = 0
    for (const p of head.parts) { const src = new Uint8Array(mesh, base + p.at, p.points * 12), a = new Uint8Array(p.points * 8), b = new Uint8Array(p.points * 4); for (let i = 0; i < p.points; i++) { a.set(src.subarray(i * 12, i * 12 + 8), i * 8); b.set(src.subarray(i * 12 + 8, i * 12 + 12), i * 4) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Uint16Array(a.buffer), 4, true)); g.setAttribute('normal', new T.BufferAttribute(new Int16Array(b.buffer), 2, true)); const at = base + p.index; g.setIndex(new T.BufferAttribute(p.wide ? new Uint32Array(mesh.slice(at, at + p.count * 4)) : new Uint16Array(mesh.slice(at, at + p.count * 2)), 1)); parts[p.name] = { g, p } }
    const add = (n, m, to) => { const { g, p } = parts[n]; m.uniforms.uMin = { value: V(...p.min) }; m.uniforms.uSize = { value: V(...p.size) }; const o = new T.Mesh(g, m); o.frustumCulled = false; to.add(o); return o }
    const paint = d => mat(S.paintFS, { ...this.paint, uDongle: { value: d } }), plain = (tint, gloss, d) => mat(S.plainFS, { uTint: { value: V(...tint) }, uGloss: { value: new T.Vector2(...gloss) }, uDongle: { value: d } })
    const D = this.dg = new T.Group(), M = this.mg = new T.Group(); this.scene.add(D, M); D.position.set(...scene.place.dongle, 0); D.rotation.z = scene.turn.dongle * rad; M.position.set(...scene.place.mouse, 0); M.rotation.order = 'ZYX'; M.rotation.z = scene.turn.mouse * rad
    add('d_shell', paint(1), D); add('d_tub', plain(ORANGE, [.45, 0], 1), D); this.glass = add('d_display', mat(S.glassFS, { uPicture: { value: pic }, uClear: { value: .55 } }), D); add('d_usb_c_plug', plain(CABLE, [.5, 0], 0), D)
    const body = this.body = new T.Group(); M.add(body); add('shell', paint(0), body); add('tub', plain(ORANGE, [.45, 0], 0), body); this.keysU = new T.Vector2(); const keys = add('keys', plain(ORANGE, [.36, .25], 0), body); keys.material.uniforms.uKeys = { value: this.keysU }
    this.plates = [-1, 1].map(s => { const h = new T.Group(), i = new T.Group(); h.position.set(0, -14.5, 32); i.position.set(0, 14.5, -32); if (s < 0) i.scale.x = -1; h.add(i); body.add(h); add('click_right', paint(0), i); return h })
    this.wheel = new T.Group(); this.wheel.position.set(0, 37.683, 15.054); const wi = new T.Group(); wi.position.set(0, -37.683, -15.054); this.wheel.add(wi); body.add(this.wheel); add('wheel', plain(ORANGE, [.36, .25], 0), wi)
    this.plugG = new T.Group(); this.scene.add(this.plugG); this.plugM = add('plug', plain(CABLE, [.5, 0], 0), this.plugG); add('tip', plain(STEEL, [.3, .5], 0), this.plugG).position.set(0, -50.25, -10.63); this.plugM.scale.y = .66; this.plugM.position.set(0, -50.25 * .66, -10.63) // origin of the group: its tip, on its axis
    this.plugS = new T.Mesh(new T.PlaneGeometry(26, 44), new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: { uDark: { value: 0 } }, vertexShader: S.spotVS, fragmentShader: S.spotFS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendEquation: T.AddEquation })); this.plugS.renderOrder = 6; this.plugS.frustumCulled = false; this.scene.add(this.plugS)
    // ---- desk
    const dg = this.deskGrid(); const tex = (img, o = {}) => { const t = new T.Texture(img); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; Object.assign(t, o); t.needsUpdate = true; return t }
    const skin = this.skin()
    this.desk = new T.Mesh(dg, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: this.lib + S.deskVS, fragmentShader: FL + S.deskFS, uniforms: { ...this.u, uShadeA: { value: tex(shades.dongle) }, uShadeB: { value: tex(shades.mouse) }, uMirrored: { value: this.mirrored.texture }, uSkin: { value: skin }, uPlaceA: { value: new T.Vector4() }, uPlaceB: { value: new T.Vector4() }, uRes: { value: new T.Vector2() }, uGround: { value: V(.0135, .0155, .0175) }, uReflect: { value: 1 } } })); this.desk.renderOrder = 5; this.desk.frustumCulled = false; this.scene.add(this.desk)
    // ---- light round the glass
    const card = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); this.card = new T.Mesh(card, new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: S.cardVS, fragmentShader: FL + S.cardFS, uniforms: { ...this.u, uCard: { value: new T.Vector2(134, 116) }, uBloom: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendEquation: T.AddEquation }))
    this.card.renderOrder = 10; this.card.frustumCulled = false; D.add(this.card); this.card.matrixAutoUpdate = false; { const n = V(...GLASS.n), t = V(...GLASS.t), x = V(1, 0, 0), c = V(...GLASS.c).addScaledVector(n, .4); this.card.matrix.makeBasis(x, t, n).setPosition(c) }
    // ---- cables
    D.updateMatrixWorld(); const end = V(0, 95, 10.63).applyMatrix4(D.matrixWorld); const cd = V(0, 1, 0).applyQuaternion(D.quaternion)
    this.tail = new Rope(this.lib, this.u, { from: end.toArray(), far: [end.x + 70, end.y + 330, 1.7], length: 365, tint: CABLE }); this.tail.dir.copy(cd); this.tail.settle(2.5); this.scene.add(this.tail.tube, this.tail.shade)
    this.lead = new Rope(this.lib, this.u, { from: [230, 150, 6], far: [430, 40, 1.7], length: 420, tint: ORANGE }); this.lead.stiff = 2; this.scene.add(this.lead.tube, this.lead.shade)
    // ---- what moves
    const sp = (x, t) => new W.Spring(x, t); this.mx = sp(0, { k: 210, z: .78 }); this.my = sp(0, { k: 210, z: .78 }); this.yaw = sp(0, { k: 260, z: .5 }); this.roll = sp(0, { k: 300, z: .45 }); this.nudge = sp(0, 'key'); this.turn = sp(0, 'wheel'); this.press = [0, 1].map(() => sp(0, 'key')); this.keyS = [0, 1].map(() => sp(0, 'key')); this.keyDown = [false, false]
    this.close = sp(0, { k: 60, z: .92 }); this.lookx = sp(0, { k: 40, z: 1 }); this.looky = sp(0, { k: 40, z: 1 }); this.room = sp(0, { k: 14, z: 1 }); this.room.to = 1; this.lum = 0; this.mood = 1; this.lead1 = { on: false, score: new W.Score(), s: sp(0, { k: 90, z: .8 }), in: sp(1, 'key') }; this.lead1.score.add(this.lead1.s); this.lead1.score.add(this.lead1.in); this.plugged = false
    dongle.on('wheel', n => { this.turn.to -= n * 15 * rad }); this.size(); this.reset(); this.aimLead()
  }
  ramp() {
    const n = 64, d = new Uint16Array(n * 4 * 4), h = T.DataUtils.toHalfFloat, lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, hex = s => [1, 3, 5].map(i => lin(parseInt(s.slice(i, i + 2), 16) / 255))
    for (const k in FINISH) { const { row, ramp } = FINISH[k], st = ramp.map(([p, c]) => [p, hex(c)]), at = i => st[clamp(i, 0, st.length - 1)]; for (let i = 0; i < n; i++) { const x = i / (n - 1); let j = 0; while (j < st.length - 2 && x > st[j + 1][0]) j++; const t = clamp((x - at(j)[0]) / (at(j + 1)[0] - at(j)[0])), b = k === 'underfire' ? [0, 1 - t * t * (3 - 2 * t), t * t * (3 - 2 * t), 0] : [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]; for (let c = 0; c < 3; c++) d[(row * n + i) * 4 + c] = h(b[0] * at(j - 1)[1][c] + b[1] * at(j)[1][c] + b[2] * at(j + 1)[1][c] + b[3] * at(j + 2)[1][c]); d[(row * n + i) * 4 + 3] = h(1) } }
    const t = new T.DataTexture(d, n, 4, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t
  }
  filmT() { const n = 32, d = new Uint16Array(n ** 3 * 4), h = T.DataUtils.toHalfFloat, one = h(1); S.filmTable((i, c) => { d[i * 4] = h(c[0]); d[i * 4 + 1] = h(c[1]); d[i * 4 + 2] = h(c[2]); d[i * 4 + 3] = one }, n); const t = new T.Data3DTexture(d, n, n, n); t.type = T.HalfFloatType; t.format = T.RGBAFormat; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t }
  skin() { const n = 256, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 90; const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t }
  deskGrid() { // dense where the display throws its light, wide elsewhere
    const line = (a, b, c0, n) => { const out = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, s = Math.sinh(t * 3.4) / Math.sinh(3.4); out.push(s < 0 ? c0 + (c0 - a) * s : c0 + (b - c0) * s) } return out }
    const [px, py] = this.def.place.dongle, xs = line(-900, 1100, px + 4, 110), ys = line(-420, 1500, py - 14, 120), v = [], x = [], m = ys.length; for (const a of xs) for (const b of ys) v.push(a, b, 0); for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; x.push(a, b, a + 1, b, b + 1, a + 1) } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(x); return g
  }
  // ---------- finish: the new paint runs out from the display
  setFinish(name, quick = false) { if (!FINISH[name] || name === this.finish) return; const p = this.paint; if (this.front) p.uOld.value.copy(p.uNew.value); p.uNew.value.set(...FINISH[name].look); this.finish = name; if (quick || W.reduced()) { p.uFront.value = 999; this.front = null; return } this.front = { t: 0 }; p.uFront.value = -14 }
  // ---------- the cable of the mouse
  nose(out) { return out.set(0, 52.8, 4.2).applyMatrix4(this.mg.matrixWorld) }
  plug(on, quick = false) {
    if (on === this.plugged) return; this.plugged = on; const L = this.lead1; L.score.stop('plug'); const self = this
    if (on && L.s.x < .01) { L.s.jump(0); this.aimLead(); this.lead.lay() }
    if (quick) { L.s.jump(on ? 1 : 0); L.in.jump(on ? 0 : 1); this.aimLead(); this.lead.settle(1.5); this.onplug?.(on); return }
    if (on) L.score.run(function* () { L.in.to = 1; L.s.tune({ k: 60, z: .9 }); L.s.to = 1; yield () => L.s.x > .985; L.in.tune({ k: 120, z: 1 }); L.in.to = 1.35; yield .12; L.in.tune('key'); L.in.to = 0; L.in.v = -16; yield () => L.in.x < .12; self.nudge.v -= 34; self.onplug?.(true) }, 'plug')
    else L.score.run(function* () { L.in.tune({ k: 700, z: .7 }); L.in.to = -.12; yield .07; L.in.to = 1.2; L.in.v = 10; yield .05; self.nudge.v += 18; self.onplug?.(false); yield .16; L.s.tune({ k: 26, z: 1 }); L.s.to = 0 }, 'plug')
  }
  aimLead() { // s: 0 lies outside on the right, 1 stands before the nose; in: 1 is 16 mm off, 0 is in
    const L = this.lead1, s = L.s.x, a = this._a ||= V(), d = this._d ||= V(); this.mg.updateMatrixWorld(); this.nose(a); d.set(0, 1, 0).applyQuaternion(this.mg.quaternion); const lift = Math.sin(clamp(s) * Math.PI) * 26, k = clamp(s); a.addScaledVector(d, 1.1 + L.in.x * 15)
    const l = this.view.lead, ox = a.x + 170, oy = a.y + Math.min(90, l[1] * .6); this.plugG.position.set(mix(ox, a.x, k * k * (3 - 2 * k)), mix(oy, a.y, 1 - (1 - k) ** 2), mix(4.9, a.z, k) + lift); const ang = this.mg.rotation.z + (1 - k) * -1.5; this.plugG.rotation.set(-lift * .012 * (1 - k), 0, ang); this.plugG.updateMatrixWorld()
    this.lead.head.set(0, 45.2 * .66 - .6, 0).applyMatrix4(this.plugG.matrixWorld); this.lead.dir.set(0, 1, 0).applyQuaternion(this.plugG.quaternion); this.lead.far.set(mix(ox + l[3] * .97, a.x + l[0], k), mix(oy + l[1] * .3, a.y + l[1], k), 1.7); const show = s > .004; { const g = this.plugG.position, a = this.plugG.rotation.z, h = Math.max(0, g.z - 4.2), m = this.plugS; m.position.set(g.x - Math.sin(a) * 16 + h * .35, g.y + Math.cos(a) * 16 - h * .6, .05); m.rotation.z = a; m.scale.setScalar(1 + h * .02); m.material.uniforms.uDark.value = .8 / (1 + h * .12) } this.plugS.visible = this.plugG.visible = this.lead.tube.visible = this.lead.shade.visible = show
  }
  // ---------- size and camera
  size(w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight) {
    this.w = w; this.h = h; const k = Math.min(devicePixelRatio || 1, this.q.ratio); this.r.setPixelRatio(k); this.r.setSize(w, h, false); const u = this.desk.material.uniforms; u.uRes.value.set(Math.round(w * k), Math.round(h * k)); this._k = k; const s = Math.min(.36, 420 / Math.max(w, h)); this.mirrored.setSize(Math.max(64, Math.round(w * s)), Math.max(64, Math.round(h * s)))
    const a = w / h; let i = 0; while (i < VIEWS.length - 2 && a > VIEWS[i + 1].w) i++; const A = VIEWS[i], B = VIEWS[i + 1], t = clamp((a - A.w) / (B.w - A.w)); const v = this.view = {}; for (const k in A) v[k] = Array.isArray(A[k]) ? A[k].map((x, j) => mix(x, B[k][j], t)) : mix(A[k], B[k], t); if (A.lead[2] !== B.lead[2]) { const s = W.smooth(.3, .7, t); for (const k of ['mouse', 'lead']) v[k] = A[k].map((x, j) => mix(x, B[k][j], s)); /* half way between the two pictures the wheel would stand behind the buttons */ v.y += .052 * W.smooth(.35, .65, t) * W.smooth(1, .8, t) } if (h < 500) { v.tall *= 1.2; v.y -= .03; v.low = [-30, 90] } this.stack = w < 860 && h >= 500; if (this.stack) v.low = [Math.max(v.low[0], -6), Math.max(v.low[1], 194)]; if (this.lead) { this.lead.bend = v.lead[2]; this.lead.stiff = v.lead[2] > 20 ? 2 : 1; this.lead.seg = v.lead[3] / (this.lead.n - 1) }
    this.u.uLow.value.set(v.low[0] * k, v.low[1] * k); this.fade.set(v.mouse[0] * .35 - 12, 8, 110 + v.tall * .5, 250 + v.tall * 1.1)
  }
  pose(out, v, c, bx, by) { // one camera: place, target, field of view and where on screen the target stands
    const a = (v.turn + bx) * rad, e = clamp(v.down + by, 4, 88) * rad, d = v.tall / 2 / Math.tan(v.fov * rad / 2); out.dir.set(Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)); out.at.set(...v.at); out.d = d; out.fov = v.fov; out.x = v.x; out.y = v.y; return out
  }
  camera() {
    const P = this._p ||= { dir: V(), at: V() }, Q = this._q ||= { dir: V(), at: V() }, c = clamp(this.close.x, -.05, 1.1), calm = W.reduced() ? 0 : 1, bx = this.lookx.x * 1.7 * calm, by = this.looky.x * -1.1 * calm; this.pose(P, this.view, c, bx, by)
    if (c > .001) { // straight in front of the glass, large
      const u = this.u, w = this.w / this.h, side = this.stack ? this.side || 0 : 0, tall = Math.max(GLASS.h / (this.h < 500 ? .6 : .67), (GLASS.w + 3) / .94 / w / (1 - side / this.w)), fov = 16; Q.dir.copy(u.uGN.value).addScaledVector(u.uGX.value, bx * rad * .8).addScaledVector(u.uGT.value, by * rad * .8).normalize(); Q.at.copy(u.uGC.value); Q.d = tall / 2 / Math.tan(fov * rad / 2); Q.x = .5 - side / this.w / 2; Q.y = this.stack ? .43 : .455
      P.dir.lerp(Q.dir, c).normalize(); P.at.lerp(Q.at, c); const s0 = P.d * Math.tan(P.fov * rad / 2), s1 = Q.d * Math.tan(fov * rad / 2), s = Math.exp(mix(Math.log(s0), Math.log(s1), c)); P.fov = mix(P.fov, fov, c); P.d = s / Math.tan(P.fov * rad / 2); P.x = mix(P.x, Q.x, c); P.y = mix(P.y, Q.y, c)
    }
    const lo = this.view.low, k = this._k; this.u.uLow.value.set(mix(lo[0], this.stack ? 125 : 50, clamp(c)) * k, mix(lo[1], this.stack ? 225 : 150, clamp(c)) * k)
    const m = this.cam; m.position.copy(P.at).addScaledVector(P.dir, P.d); m.up.set(0, 0, 1); m.lookAt(P.at); m.fov = P.fov; m.aspect = this.w / this.h; m.near = Math.max(10, P.d - 170); m.far = P.d + 1500; m.setViewOffset(this.w, this.h, (.5 - P.x) * this.w, (.5 - P.y) * this.h, this.w, this.h); m.updateProjectionMatrix(); m.updateMatrixWorld()
  }
  reset() { this.place(); this.camera() }
  place() {
    const u = this.u, D = this.dg, M = this.mg, v = this.view; D.updateMatrixWorld(); u.uGC.value.set(...GLASS.c).applyMatrix4(D.matrixWorld); u.uGN.value.set(...GLASS.n).applyQuaternion(D.quaternion); u.uGT.value.set(...GLASS.t).applyQuaternion(D.quaternion); u.uGX.value.set(1, 0, 0).applyQuaternion(D.quaternion)
    M.position.set(v.mouse[0] + this.mx.x, v.mouse[1] + this.my.x, 0); M.rotation.set(0, 0, this.def.turn.mouse * rad + this.yaw.x); const n = this.nudge.x, th = M.rotation.z; M.position.x -= Math.sin(th) * n; M.position.y += Math.cos(th) * n; // a push along the nose
    this.body.rotation.set(0, this.roll.x, 0); this.body.position.z = Math.abs(this.roll.x) * 9
    const w = this.desk.material.uniforms, f = (o, g) => o.value.set(g.position.x, g.position.y, Math.cos(g.rotation.z), Math.sin(g.rotation.z)); f(w.uPlaceA, D); f(w.uPlaceB, M); M.updateMatrixWorld()
  }
  // ---------- once per frame
  step(dt) {
    dt = Math.min(dt, 1 / 15); this.t += dt; const d = this.dongle, m = d.dev.mouse, sm = this.w / this.h < 1.1 ? .55 : 1
    this.mx.to = clamp(m.x, -1.3, 1.3) * 12 * sm; this.my.to = clamp(-m.y, -1.3, 1.3) * 8 * sm; const vx0 = this.mx.v, vy0 = this.my.v; this.mx.step(dt); this.my.step(dt); const ax = clamp((this.mx.v - vx0) / dt, -6000, 6000), ay = clamp((this.my.v - vy0) / dt, -6000, 6000)
    this.yaw.v += (-ax * .0011 - ay * .0003) * dt * 6; this.roll.v += ax * .0009 * dt * 6; this.yaw.step(dt); this.roll.step(dt); this.yaw.x = clamp(this.yaw.x, -.09, .09); this.roll.x = clamp(this.roll.x, -.02, .02); this.nudge.step(dt)
    this.press[0].to = m.left ? 1 : 0; this.press[1].to = m.right ? 1 : 0; this.press.forEach((s, i) => { s.step(dt); this.plates[i].rotation.x = -clamp(s.x, -.25, 1.2) * 1.2 * rad }); this.keyS.forEach((s, i) => { s.to = this.keyDown[i] ? 1 : 0; s.step(dt) }); this.keysU.set(this.keyS[0].x * .7 + 1e-5, this.keyS[1].x * .7)
    this.turn.step(dt); this.wheel.rotation.x = groove(this.turn.x); this.lookx.to = clamp(m.x, -1, 1); this.looky.to = clamp(m.y, -1, 1); this.lookx.step(dt); this.looky.step(dt); this.close.step(dt)
    if (this.front) { const f = this.front; f.t += dt; const far = 12 + Math.hypot(this.view.mouse[0] - this.def.place.dongle[0], this.view.mouse[1] - this.def.place.dongle[1]) + 105, q = f.t / 1.55; this.paint.uFront.value = -14 + (q * .55 + q * q * .45) * (far + 14); if (this.paint.uFront.value > far + 14) { this.paint.uFront.value = 999; this.paint.uOld.value.copy(this.paint.uNew.value); this.front = null } }
    // the eye adapts: the brighter the display, the darker the room
    const id = d.cur?.id; this.mood = id === 'idle' ? .5 : id === 'time' ? .86 : 1; this.room.to = this.mood * (1 - .55 * W.smooth(.45, 1.3, this.lum)); this.room.step(dt); this.u.uRoom.value = Math.max(0, this.room.x) * this.def.exposure
    this.place(); this.lead1.score.step(dt); this.aimLead(); if (this.lead.tube.visible) this.lead.step(dt); this.camera()
  }
  pass(m, target) { this.fs.material = m; this.r.setRenderTarget(target); this.r.render(this.fsScene, this.fsCam) }
  render() {
    const r = this.r, L = this.lampM.uniforms, B = this.blurM.uniforms; r.info.reset(); this.pic.needsUpdate = true
    L.uPad.value = 1; L.uCell.value.set(1 / S.PATCH[0], 1 / S.PATCH[1]); L.uLod.value = 5; this.pass(this.lampM, this.tiny); L.uPad.value = 3; L.uCell.value.set(1 / 96, 1 / 80); L.uLod.value = 2.5; this.pass(this.lampM, this.lamp)
    const blur = (a, b, s) => { B.uIn.value = a.texture; B.uStep.value.set(s / 96, 0); this.pass(this.blurM, this.swap); B.uIn.value = this.swap.texture; B.uStep.value.set(0, s / 80); this.pass(this.blurM, b) }; blur(this.lamp, this.near, .8); blur(this.near, this.far, 3.1)
    const mir = this.q.mirror, u = this.desk.material.uniforms; u.uReflect.value = mir ? 1 : 0; this.card.material.uniforms.uBloom.value = this.q.bloom
    if (mir) { this.u.uMirror.value = -1; this.desk.visible = this.card.visible = this.tail.shade.visible = false; const s = this.lead.shade.visible; this.lead.shade.visible = this.plugS.visible = false; r.setRenderTarget(this.mirrored); r.setClearColor(0, 0); r.clear(); r.render(this.scene, this.cam); r.setClearColor(0x000000, 1); this.u.uMirror.value = 1; this.desk.visible = this.card.visible = this.tail.shade.visible = true; this.lead.shade.visible = this.plugS.visible = s }
    r.setRenderTarget(null); r.clear(); r.render(this.scene, this.cam); this.measure()
  }
  measure() { // average brightness of the display, read back without waiting
    if (this.busy || (this.n = (this.n || 0) + 1) % 3) return; this.busy = true; const n = S.PATCH[0] * S.PATCH[1], b = this._b ||= new Uint16Array(n * 4); this.r.readRenderTargetPixelsAsync(this.tiny, 0, 0, ...S.PATCH, b).then(() => { let s = 0; for (let i = 0; i < n; i++) s += .21 * T.DataUtils.fromHalfFloat(b[i * 4]) + .72 * T.DataUtils.fromHalfFloat(b[i * 4 + 1]) + .07 * T.DataUtils.fromHalfFloat(b[i * 4 + 2]); this.lum = s / n; this.busy = false }, () => { this.busy = false })
  }
  // ---------- where is the pointer
  ray(x, y) { const c = this._c ||= new T.Raycaster(); c.setFromCamera(this._v2 ||= new T.Vector2(), this.cam); this._v2.set(x / this.w * 2 - 1, 1 - y / this.h * 2); c.setFromCamera(this._v2, this.cam); return c.ray }
  glassAt(x, y) { const r = this.ray(x, y), u = this.u, k = r.direction.dot(u.uGN.value); if (k > -.02) return null; const t = this._t ||= V(); const d = t.subVectors(u.uGC.value, r.origin).dot(u.uGN.value) / k; t.copy(r.origin).addScaledVector(r.direction, d).sub(u.uGC.value); const px = (t.dot(u.uGX.value) / GLASS.w + .5) * GLASS.px, py = (.5 - t.dot(u.uGT.value) / GLASS.h) * GLASS.py; return { x: px, y: py, on: W.edge(clamp(px, 0, W.W), clamp(py, 0, W.H)) > -6 && px > -14 && px < W.W + 14 && py > -14 && py < W.H + 14 } }
  mouseAt(x, y) { // the wheel or a plate of the mouse under a finger
    const s = this.screen(this._w ||= V(), this.wheel, 0, 0, 0), e = this.screen(this._e ||= V(), this.wheel, 7, 0, 0), wide = Math.max(24, Math.hypot(e.x - s.x, e.y - s.y) * 1.3), top = this.screen(e, this.wheel, 0, 0, 16), long = Math.max(30, Math.hypot(top.x - s.x, top.y - s.y) * 1.2); if (Math.abs(x - s.x) < wide && Math.abs(y - s.y) < long) return 'wheel'
    const r = this.ray(x, y), m = this._m ||= new T.Matrix4(), o = this._o ||= V(), d = this._dd ||= V(); m.copy(this.body.matrixWorld).invert(); o.copy(r.origin).applyMatrix4(m); d.copy(r.direction).transformDirection(m); const t = (27 - o.z) / d.z; o.addScaledVector(d, t); return o.y > -20 && o.y < 62 && Math.abs(o.x) < 32 ? o.x < 0 ? 'left' : 'right' : null
  }
  screen(out, obj, x, y, z) { obj.updateWorldMatrix(true, false); out.set(x, y, z).applyMatrix4(obj.matrixWorld).project(this.cam); out.x = (out.x + 1) / 2 * this.w; out.y = (1 - out.y) / 2 * this.h; return out }
  glassBox() { const u = this.u, a = this._ga ||= V(), o = [1e9, 1e9, -1e9, -1e9]; for (const sx of [-.5, .5]) for (const sy of [-.5, .5]) { a.copy(u.uGC.value).addScaledVector(u.uGX.value, sx * GLASS.w).addScaledVector(u.uGT.value, sy * GLASS.h).project(this.cam); const x = (a.x + 1) / 2 * this.w, y = (1 - a.y) / 2 * this.h; o[0] = Math.min(o[0], x); o[1] = Math.min(o[1], y); o[2] = Math.max(o[2], x); o[3] = Math.max(o[3], y) } return o }
}
