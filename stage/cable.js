// A cable that behaves: a rope of points with bending stiffness and friction on the desk. One end sits in a plug, the other lies far away.
import * as T from 'three'
import * as S from './shaders.js'
const N = 26
export class Rope {
  constructor(lib, shared, { from, far, length, tint, radius = 1.7 }) {
    this.n = N; this.r = radius; this.seg = length / (N - 1); this.p = []; this.q = []; this.head = new T.Vector3(...from); this.dir = new T.Vector3(0, 1, 0); this.far = new T.Vector3(...far); this.pinFar = true; this.stiff = 1; this.bend = 34
    for (let i = 0; i < N; i++) { const t = i / (N - 1); this.p.push(new T.Vector3().lerpVectors(this.head, this.far, t)); this.q.push(this.p[i].clone()) }
    const u = { ...shared, uRope: { value: this.p }, uRadius: { value: radius }, uTint: { value: new T.Vector3(...tint) }, uGloss: { value: new T.Vector2(.42, .1) }, uDongle: { value: 0 } }
    const geo = (nx, ny, y0, y1) => { const g = new T.BufferGeometry(), v = [], x = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) v.push(i / nx, y0 + (y1 - y0) * j / ny, 0); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; x.push(a, b, a + 1, b, b + 1, a + 1) } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(x); return g }
    this.tube = new T.Mesh(geo(150, 12, 0, Math.PI * 2), new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, vertexShader: lib + S.tubeVS(N), fragmentShader: '#define FRAGMENT 1\n' + lib + S.plainFS.replace('if (gl_FrontFacing == (uMirror < 0.)) { o = vec4(0., 0., 0., 1.); return; }', ''), side: T.DoubleSide }))
    this.shade = new T.Mesh(geo(90, 6, -1, 1), new T.RawShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, vertexShader: lib + S.tubeVS(N, true), fragmentShader: '#define FRAGMENT 1\n' + lib + S.ropeShadeFS, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendEquation: T.AddEquation })); this.shade.renderOrder = 6
    this.tube.frustumCulled = this.shade.frustumCulled = false; this.tmp = new T.Vector3()
  }
  step(dt) {
    const { p, q, seg, tmp } = this, n = N, sub = 3, h = Math.min(dt, 1 / 30) / sub
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < n; i++) { const a = p[i], b = q[i], low = a.z < this.r + .05, keep = low ? .90 : .985, vx = (a.x - b.x) * keep, vy = (a.y - b.y) * keep, vz = (a.z - b.z) * .97; b.copy(a); a.x += vx; a.y += vy; a.z += vz - 2600 * h * h }
      for (let k = 0; k < 7; k++) {
        p[0].copy(this.head); for (let i = 1; i <= this.stiff; i++) p[i].copy(this.head).addScaledVector(this.dir, seg * i).setZ(Math.max(this.r, this.head.z - (i > 1 ? (i - 1) * .9 : 0))); if (this.pinFar) p[n - 1].copy(this.far)
        for (let i = 0; i < n - 1; i++) { const a = p[i], b = p[i + 1]; tmp.subVectors(b, a); const d = tmp.length() || 1e-4, m = (d - seg) / d * .5; if (i > 0) a.addScaledVector(tmp, m); b.addScaledVector(tmp, -m) }
        for (let j = 2; j < 5; j++) { const least = this.bend * 2 * Math.sin(Math.min(1.5, j * seg / this.bend / 2)); for (let i = 0; i < n - j; i++) { const a = p[i], c = p[i + j]; tmp.subVectors(c, a); const d = tmp.length() || 1e-4; if (d < least) { const m = (d - least) / d * .35; a.addScaledVector(tmp, m); c.addScaledVector(tmp, -m) } } } // no tighter than the bend radius
        for (let i = 0; i < n; i++) if (p[i].z < this.r) p[i].z = this.r
      }
    }
  }
  lay() { for (let i = 0; i < N; i++) { this.p[i].lerpVectors(this.head, this.far, i / (N - 1)); this.q[i].copy(this.p[i]) } }
  settle(s = 2) { for (let i = 0; i < s * 60; i++) this.step(1 / 60) }
}
