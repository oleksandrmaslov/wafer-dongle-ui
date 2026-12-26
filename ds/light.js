// WAFER design system, light. A thin liquid film over the glass, simulated on the graphics chip: it drifts, it swirls when you drag it,
// Newton's rings open where a finger presses, ripples run out to the rim. It tints whatever lies under it and glows where there is energy.
(() => {
  const W = window.WAFER, GW = W.W, GH = W.H, NX = 176, NY = 144, MAX = 16, WAVE = 1 / 300
  const VS = `#version 300 es
  in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`
  const HEAD = `#version 300 es
  precision highp float; precision highp sampler2D;
  const vec2 G = vec2(${GW}., ${GH}.), N = vec2(${NX}., ${NY}.), C = G * .5; const float R = ${W.R}.;
  float edge(vec2 p){ vec2 d = abs(p - C) - (C - R); return R - (min(max(d.x, d.y), 0.) + length(max(d, 0.))); } // px in from the edge
  vec2 inward(vec2 p){ float e = 1.5; return normalize(vec2(edge(p + vec2(e,0.)) - edge(p - vec2(e,0.)), edge(p + vec2(0.,e)) - edge(p - vec2(0.,e))) + 1e-5); }
  `
  const SIM = HEAD + `
  uniform sampler2D uV, uF, uX; uniform float dt, T, calm, keepl; uniform vec4 s0[${MAX}], s1[${MAX}]; uniform int ns; // s0: x, y, radius, light  s1: vx, vy, phase, bump
  `
  const PASS = {
    // velocity: carried along, pushed by touches, a slow breath along the rim, and it slides along the edge
    push: SIM + `out vec4 o; void main(){ vec2 p = gl_FragCoord.xy / N * G; vec2 v = texture(uV, (p - texture(uV, p / G).xy * dt) / G).xy; v *= exp(-dt * 1.5);
      float e = edge(p), rim = exp(-pow((e - 26.) / 30., 2.)); vec2 n = inward(p), tg = vec2(-n.y, n.x); vec2 q = p / 118.; float b = sin(q.x * 1.3 + T * .23) + sin(q.y * 1.7 - T * .19 + 1.) + sin((q.x + q.y) * .9 + T * .13);
      v += dt * calm * (tg * rim * 16. * (1. + .7 * b) + vec2(sin(q.y * 2.1 + T * .31), sin(q.x * 1.9 - T * .27)) * 9.);
      for (int i = 0; i < ns; i++) { vec2 d = p - s0[i].xy; float g = exp(-dot(d, d) / (s0[i].z * s0[i].z)); v += s1[i].xy * g; if (s1[i].w != 0.) v += normalize(d + 1e-4) * s1[i].w * g * 90.; }
      float w = smoothstep(9., 0., e); v -= n * min(dot(v, n), 0.) * w; if (e < -4.) v *= .5; o = vec4(clamp(v, -2400., 2400.), 0., 1.); }`,
    div: SIM + `out vec4 o; void main(){ vec2 u = gl_FragCoord.xy / N, h = 1. / N; o = vec4(.5 * (texture(uV, u + vec2(h.x,0.)).x - texture(uV, u - vec2(h.x,0.)).x + texture(uV, u + vec2(0.,h.y)).y - texture(uV, u - vec2(0.,h.y)).y), 0., 0., 1.); }`,
    solve: SIM + `out vec4 o; void main(){ vec2 u = gl_FragCoord.xy / N, h = 1. / N; o = vec4((texture(uX, u + vec2(h.x,0.)).x + texture(uX, u - vec2(h.x,0.)).x + texture(uX, u + vec2(0.,h.y)).x + texture(uX, u - vec2(0.,h.y)).x - texture(uF, u).x) * .2495, 0., 0., 1.); }`,
    free: SIM + `out vec4 o; void main(){ vec2 u = gl_FragCoord.xy / N, h = 1. / N; o = vec4(texture(uV, u).xy - .5 * vec2(texture(uX, u + vec2(h.x,0.)).x - texture(uX, u - vec2(h.x,0.)).x, texture(uX, u + vec2(0.,h.y)).x - texture(uX, u - vec2(0.,h.y)).x), 0., 1.); }`,
    // film: how far the colours are dragged (xy), light (z), extra thickness (w)
    film: SIM + `out vec4 o; void main(){ vec2 p = gl_FragCoord.xy / N * G, v = texture(uV, p / G).xy; vec4 f = texture(uF, (p - v * dt) / G); f.xy -= v * dt; f.xy *= exp(-dt * .55); f.z *= exp(-dt * 1.7) * keepl; f.w *= exp(-dt * .9);
      for (int i = 0; i < ns; i++) { vec2 d = p - s0[i].xy; float g = exp(-dot(d, d) / (s0[i].z * s0[i].z)); f.z += s0[i].w * g; f.w += s1[i].z * g; } o = vec4(clamp(f.xy, -900., 900.), clamp(f.z, 0., 1.6), clamp(f.w, -8., 8.)); }`,
    // ripples: height and its speed
    wave: SIM + `out vec4 o; void main(){ vec2 u = gl_FragCoord.xy / N, h = 1. / N, p = u * G; vec2 s = texture(uX, u).xy; vec2 l = texture(uX, u + vec2(h.x,0.)).xy + texture(uX, u - vec2(h.x,0.)).xy + texture(uX, u + vec2(0.,h.y)).xy + texture(uX, u - vec2(0.,h.y)).xy - 4. * s;
      s.y += dt * (l.x * 24000. - s.x * 14. - s.y * 2.6) + l.y * .015; for (int i = 0; i < ns; i++) { vec2 d = p - s0[i].xy; float r = s0[i].z * .7; s.y += s1[i].w * exp(-dot(d, d) / (r * r)) * 60.; } s.x += s.y * dt; s *= smoothstep(-14., 2., edge(p)) * .02 + .98; o = vec4(clamp(s, -60., 60.), 0., 1.); }`,
    copy: SIM + `out vec4 o; void main(){ o = texture(uX, gl_FragCoord.xy / N); }`,
  }
  const LOOK = HEAD + `
  uniform sampler2D cA, aA, cB, aB, uF, uX, uPal; uniform float K, T, seed, ribbons, reach, swirl, tilt, cols, gain, calmA; uniform vec4 mA, mB, rA, rB, xA, xB, press, press2; uniform vec2 rollv; uniform float order;
  layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  float h1(float i){ return fract(sin((seed * 9.7 + i) * 127.1) * 43758.5453); }
  float wav(vec2 p, float s, float k){ float v = 0.; for (int i = 0; i < 3; i++) { float a = h1(k + float(i)) * 6.283, f = .7 + .6 * h1(k + float(i) + 7.); v += sin(dot(p, vec2(cos(a), sin(a))) * f / s * 6.283 + h1(k + float(i) + 13.) * 6.283 + T * (.05 + .03 * float(i))); } return v / 2.4; }
  float hs(float a, float b, float c){ return fract(sin(a * 127.1 + b * 311.7 + c * 74.7 + seed) * 43758.5453) - .5; }
  float around(vec2 p){ vec2 q = abs(p - C), ab = C - R; float arc = 1.5708 * (R - 26.), Q = ab.x + arc + ab.y, s = q.x > ab.x && q.y > ab.y ? ab.x + atan(q.x - ab.x, q.y - ab.y) / 1.5708 * arc : q.x - ab.x > q.y - ab.y ? ab.x + arc + ab.y - min(q.y, ab.y) : min(q.x, ab.x); return (p.x >= C.x ? (p.y < C.y ? s : 2. * Q - s) : (p.y >= C.y ? 2. * Q + s : 4. * Q - s)) / (4. * Q); }
  vec3 pal(float x){ return texture(uPal, vec2(x + .3, .5)).rgb; }
  // one sheet: m = offset, scale; x = blur, opacity, gain, unused; r = the rectangle it fills (width 0: the whole glass)
  void sheet(sampler2D c, sampler2D a, vec4 m, vec4 r, vec4 x, vec2 p, out vec4 col, out vec4 aux){
    vec2 q = p; float mask = 1.; if (r.z > 0.) { vec2 hc = r.xy + r.zw * .5, d = abs(p - hc) - r.zw * .5; float rad = R * clamp(r.z / G.x, .12, 1.); d += rad; mask = smoothstep(.8, -.8, min(max(d.x, d.y), 0.) + length(max(d, 0.)) - rad); q = (p - r.xy) / r.zw * G; }
    vec2 n = (q - C) / C; vec2 k = clamp(abs(rollv), 0., 1.) * 1.42; if (k.x > .01) n.x = mix(n.x, asin(clamp(n.x * sin(1.42), -1., 1.)) / 1.42 * 1.22, k.x / 1.42); if (k.y > .01) n.y = mix(n.y, asin(clamp(n.y * sin(1.42), -1., 1.)) / 1.42 * 1.22, k.y / 1.42);
    q = C + (n * C - m.xy) / m.zw; vec2 u = q / G; col = vec4(0.); aux = vec4(0.); float b = x.x; if (x.y < .003) return;
    if (b < .6) { if (all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.)))) { col = texture(c, u); aux = texture(a, u); } }
    else { float lod = max(0., log2(b * K * .55)), an = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283; for (int i = 0; i < 10; i++) { float f = float(i), rr = sqrt((f + .5) / 10.) * b * 1.5, th = f * 2.39996 + an * .35; vec2 v = u + vec2(cos(th), sin(th)) * rr / G; vec2 in1 = step(vec2(0.), v) * step(v, vec2(1.)); float w = in1.x * in1.y; col += textureLod(c, v, lod) * w; aux += textureLod(a, v, lod) * w; } col /= 10.; aux /= 10.; }
    col *= x.y * mask; aux *= x.y * mask; col.rgb *= x.z;
  }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, ${GH}. * K - gl_FragCoord.y) / K; float e = edge(p); if (e < -1.) { o0 = vec4(0., 0., 0., 1.); o1 = vec4(0.); return; }
    vec4 f = texture(uF, p / G); vec2 hh = texture(uX, p / G).xy; float hx = texture(uX, (p + vec2(3.,0.)) / G).x - hh.x, hy = texture(uX, (p + vec2(0.,3.)) / G).x - hh.x;
    vec2 dp = p - press.xy; float dd = length(dp), bump = press.z * exp(-dd * dd / (press.w * press.w)); // the finger makes the glass give a little
    vec2 q = p - normalize(dp + 1e-4) * bump * smoothstep(0., 30., dd) * 7. + vec2(hx, hy) * 5.;
    vec4 ca, aa, cb, ab; sheet(cA, aA, mA, rA, xA, q, ca, aa); sheet(cB, aB, mB, rB, xB, q, cb, ab); vec4 col, aux; if (order > .5) { col = cb + ca * (1. - cb.a); aux = ab + aa * (1. - cb.a); } else { col = ca + cb * (1. - ca.a); aux = aa + ab * (1. - ca.a); }
    float energy = aux.r, keep = clamp(aux.g, 0., 1.), lum = max(col.r, max(col.g, col.b));
    // thickness of the film here
    vec2 w = p + f.xy * .8; float A = wav(w, 360., 0.), B = wav(w + 40. * A, 230., 5.), D = wav(w + vec2(60. * B, -50. * A), 150., 9.), v = max(0., 1. - (e + (f.x + f.y) * .06 - swirl * (A * .7 + B * .6)) / reach);
    float th = ribbons * pow(v, 1.35) + v * ribbons * .3 * (B + .5 * D); if (cols > 0. && e < 48.) { float u = around(p) * cols, i = floor(u), j = e < 3. ? 0. : e < 8.7 ? 1. : e < 17.2 ? 2. : e < 29.7 ? 3. : 4.; th += tilt * (1. - clamp(max(rollv.x, rollv.y), 0., 1.)) * (hs(i, j, 1.) * 2. + hs(i, j, 2.) * 2.6 * (u - i - .5)); }
    float rings = press.z > .003 ? press.z * press2.w * exp(-dd * dd / (press2.x * press2.x)) : 0., liquid = clamp(f.z, 0., 1.4) + rings; // light that lies in the film
    float ph = th + f.w + hh.x * .05 + rings * 0. + (press.z > .003 ? smoothstep(0., .25, rings) * (dd * dd / (press2.y * press2.y) - press2.z) : 0.) + liquid * .22;
    float t = smoothstep(0., .2, th); t = clamp(t + liquid * 1.25 + abs(hh.x) * .06, 0., 1.); vec3 film = mix(vec3(1.), pal(ph), t), glow = pal(ph + .06), deep = pow(glow, vec3(1.7)) * 1.35; deep = max(deep, vec3(0.)); glow = mix(deep, glow, smoothstep(.0, .35, lum)); // thin light on black stays pure
    vec3 c = col.rgb * mix(film, vec3(1.), keep); // the film tints what lies under it
    float open = 1. - keep; c += glow * liquid * open * (.10 + .10 * clamp(rings * 1.5, 0., 1.) + .7 * smoothstep(0., .3, lum)) * pow(1. - min(lum, 1.), 1.6) * gain; // unlit dies light up, even the streets shine a little
    c += glow * smoothstep(.5, 6., length(vec2(hx, hy)) * 3.) * open * .25; // the slope of a ripple catches light
    vec3 self = mix(mix(col.rgb, glow * max(lum, .4), .6), col.rgb, keep); c += self * energy * .3; float line = smoothstep(2.2, 0., abs(e - 1.6)) * (.05 + .5 * liquid); c += glow * line;
    float in_ = smoothstep(-.6, .6, e); o0 = vec4(c * in_, 1.); o1 = vec4((self * energy * .8 + glow * liquid * open * (.10 + .30 * lum)) * in_, 1.);
  }`
  const POST = HEAD + `uniform sampler2D i0, i1; uniform float K, bloom; out vec4 o; void main(){ vec2 u = gl_FragCoord.xy / (G * K); vec3 c = texture(i0, u).rgb, b = vec3(0.); vec2 h = 1. / G;
    for (int k = 0; k < 4; k++) { float l = 1.6 + float(k) * 1.15, s = exp2(l) * .55; vec3 q = textureLod(i1, u, l).rgb * .4; for (int j = 0; j < 4; j++) { float a = float(j) * 1.5708 + float(k) * .6; q += textureLod(i1, u + vec2(cos(a), sin(a)) * s * h, l).rgb * .15; } b += q * (.5 - float(k) * .06); }
    c += b * bloom; float m = max(c.r, max(c.g, c.b)); if (m > 1.) c = mix(c / m, vec3(1.), clamp((m - 1.) * .22, 0., .7)); float e = edge(vec2(gl_FragCoord.x, ${GH}. * K - gl_FragCoord.y) / K); o = vec4(c * smoothstep(-.6, .6, e), 1.); }`

  W.Light = class {
    // canvas: where the finished picture appears, scale: pixels per display pixel (2 is sharp, 1.5 is light)
    constructor(canvas, scale = 2) {
      this.canvas = canvas; this.k = scale; canvas.width = GW * scale; canvas.height = GH * scale; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('This browser has no WebGL 2'); gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear')
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      this.p = {}; for (const k in PASS) this.p[k] = this.prog(PASS[k]); this.look = this.prog(LOOK); this.post = this.prog(POST)
      const f16 = () => { const t = this.tex(NX, NY, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f } }
      this.V = [f16(), f16()]; this.F = [f16(), f16()]; this.Q = [f16(), f16()]; this.H = [f16(), f16()]; this.S = f16()
      const w = canvas.width, h = canvas.height, mips = Math.floor(Math.log2(Math.max(w, h))) + 1; this.o0 = this.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); this.o1 = this.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR); this.out = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.out); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.o0, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.o1, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
      const px = new Uint8Array(256 * 4), rib = W.ribbon.map(s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16))); for (let i = 0; i < 256; i++) { const q = i / 256 * (rib.length - 1), a = Math.floor(q), m = q - a; for (let j = 0; j < 3; j++) px[i * 4 + j] = rib[a][j] * (1 - m) + rib[Math.min(a + 1, rib.length - 1)][j] * m; px[i * 4 + 3] = 255 }
      this.pal = this.tex(256, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, px); gl.bindTexture(gl.TEXTURE_2D, this.pal); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
      this.sheets = [0, 1].map(() => [0, 1].map(() => this.tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR_MIPMAP_LINEAR)))
      this.t = 0; this.keepl = 1; this.q = []; this.runs = []; this.calm = 1; this.gain = 1; this.bloom = 1; this.film = { ...W.film.dies, cols: 60, seed: 2 }; this.goal = null
      this.pressure = new W.Spring(0, { k: 320, z: .5 }); this.finger = { x: 251, y: 205, r: 70, on: false, t: 0 }
    }
    prog(fs) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x) } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i-- > 0;) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n) } return { p, u } }
    tex(w, h, i, f, t, min, data = null) { const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x }
    // ---------- what faces call
    // pour light in at a place. amount .1 is a shimmer, 1 a lot. r = size in px, vx, vy = it moves, hue = shifts the colour (1 = once round)
    pour(x, y, amount = .5, { r = 40, vx = 0, vy = 0, hue = 0, bump = 0 } = {}) { const sp = Math.hypot(vx, vy); if (sp > 640) { vx *= 640 / sp; vy *= 640 / sp } if (this.q.length < 96) this.q.push([x, y, r, amount, vx, vy, hue, bump]) }
    push(x, y, vx, vy, { r = 46, amount = 0 } = {}) { this.pour(x, y, amount, { r, vx, vy }) } // drag the film without light
    ripple(x, y, amp = 1, { r = 24, amount = .25 } = {}) { this.pour(x, y, amount, { r, bump: amp }) } // a drop falls on it. amp 1 = a tap, 3 = a hit
    // a light that runs along the rim from u0 to u1 in dur seconds (u may go past 0 or 1), v = px in from the edge
    run(u0, u1, dur = .6, { amount = .5, v = 24, r = 26, hue = 0, ease = W.reduced() ? null : 'out', tail = 1 } = {}) { this.runs.push({ u0, u1, dur, amount, v, r, hue, ease, tail, t: 0, p: W.rim(u0, v) }) }
    fade(k = .5) { this.keepl *= 1 - k } // take light out of the film, .5 = half of it, before something quiet arrives
    flood(amount = .4, { u = .5 } = {}) { if (W.reduced()) return; this.run(u, u + .5, .7, { amount, r: 44 }); this.run(u, u - .5, .7, { amount, r: 44 }) } // from one place both ways round, meets on the other side
    touch(x, y, r = 70) { const f = this.finger; if (!f.on) this.ripple(x, y, .5, { amount: .15 }); else { const vx = (x - f.x) * 26, vy = (y - f.y) * 26, d = Math.hypot(x - f.x, y - f.y); if (d > .3) this.pour(x, y, Math.min(.35, d * .02), { vx, vy, r: 44 }) } f.x = x; f.y = y; f.r = r; if (!f.on) f.t = 0; f.on = true; this.pressure.to = 1 }
    release() { const f = this.finger; if (!f.on) return; f.on = false; this.pressure.to = 0; this.ripple(f.x, f.y, 1.4, { r: 30, amount: .35 }) }
    // the film of a face: { cols (dies round the rim, 0 = one sheet), ribbons, reach, swirl, tilt, seed }. It flows over to the new values
    wear(film = {}) { this.goal = { ...(film.cols === 0 ? W.film.sheet : W.film.dies), cols: 60, seed: this.film.seed, ...film } }
    // ---------- once per frame
    draw(prog, target, w, h, set) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, w, h); gl.useProgram(prog.p); this.unit = 0; const bind = (n, t) => { if (prog.u[n] === undefined) return; gl.activeTexture(gl.TEXTURE0 + this.unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(prog.u[n], this.unit++) }; set(prog.u, bind); gl.drawArrays(gl.TRIANGLES, 0, 3) }
    simulate(dt) {
      const gl = this.gl, near = this.finger; this.t += dt; this.pressure.step(dt); if (near.on) near.t += dt
      for (const r of this.runs) { const a = r.t; r.t = Math.min(1, r.t + dt / r.dur); const E = q => r.ease === 'out' ? 1 - (1 - q) ** 2.2 : q, n = Math.max(1, Math.ceil(Math.abs(E(r.t) - E(a)) * Math.abs(r.u1 - r.u0) * W.LEN / 16)); for (let i = 1; i <= n; i++) { const q = E(a + (r.t - a) * i / n), p = W.rim(r.u0 + (r.u1 - r.u0) * q, r.v), sp = .2 / Math.max(dt, .004) / n; this.pour(p[0], p[1], r.amount * .16 * r.tail, { r: r.r, vx: (p[0] - r.p[0]) * sp, vy: (p[1] - r.p[1]) * sp, hue: r.hue * .1 }); r.p = p } } this.runs = this.runs.filter(r => r.t < 1)
      const steps = Math.max(1, Math.min(3, Math.round(dt / (1 / 60)))), h = Math.min(dt / steps, 1 / 40)
      for (let s = 0; s < steps; s++) {
        const list = this.q.splice(0, MAX), a = new Float32Array(MAX * 4), b = new Float32Array(MAX * 4); list.forEach((q, i) => { a.set(q.slice(0, 4), i * 4); b.set([q[4], q[5], q[6], q[7]], i * 4) }); if (s === steps - 1 && this.q.length > MAX * 3) this.q.length = MAX * 3
        let sub = h, count = list.length; const go = (name, pair, tx) => this.draw(this.p[name], pair[1].f, NX, NY, (u, bind) => { bind('uV', tx.v || this.V[0].t); bind('uF', tx.f || this.F[0].t); bind('uX', tx.x || this.H[0].t); if (u.dt) gl.uniform1f(u.dt, sub); if (u.T) gl.uniform1f(u.T, this.t); if (u.calm) gl.uniform1f(u.calm, this.calm); if (u.keepl) gl.uniform1f(u.keepl, s ? 1 : this.keepl); if (u.ns) gl.uniform1i(u.ns, count); if (u.s0) gl.uniform4fv(u.s0, a); if (u.s1) gl.uniform4fv(u.s1, b) }), swap = p => p.reverse()
        go('push', this.V, {}); swap(this.V); this.draw(this.p.div, this.S.f, NX, NY, (u, bind) => bind('uV', this.V[0].t)); for (let i = 0; i < 10; i++) { go('solve', this.Q, { x: this.Q[0].t, f: this.S.t }); swap(this.Q) } go('free', this.V, { x: this.Q[0].t }); swap(this.V); go('film', this.F, {}); swap(this.F); this.owed = Math.min((this.owed || 0) + h, .05); sub = WAVE; if (list.some(q => q[7]) && this.owed < WAVE) this.owed = WAVE; for (; this.owed >= WAVE; this.owed -= WAVE) { go('wave', this.H, { x: this.H[0].t }); swap(this.H); count = 0 } sub = h; count = list.length // the ripples keep their own clock: with the step of the frame they build up to noise as soon as the frames are uneven
      }
      this.keepl = 1; if (this.goal) { const k = 1 - Math.exp(-dt / .22); for (const n of ['ribbons', 'reach', 'swirl', 'tilt']) this.film[n] += (this.goal[n] - this.film[n]) * k; this.film.cols = this.goal.cols; this.film.seed = this.goal.seed }
    }
    // a, b: { pen, x, y, scale, blur, a (opacity), gain, rect: [x, y, w, h] } or nothing. roll: 0 to 1, how much the glass is a drum
    compose(a, b, { roll = 0, rolly = 0, top = 0 } = {}) {
      const gl = this.gl, F = this.film, load = (i, s) => { if (!s) return; for (const [j, cv] of [[0, s.pen.col], [1, s.pen.aux]]) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sheets[i][j]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (s.blur > .6) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D) } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR) } }
      load(0, a); load(1, b); const w = this.canvas.width, h = this.canvas.height, f = this.finger
      this.draw(this.look, this.out, w, h, (u, bind) => {
        bind('cA', this.sheets[0][0]); bind('aA', this.sheets[0][1]); bind('cB', this.sheets[1][0]); bind('aB', this.sheets[1][1]); bind('uF', this.F[0].t); bind('uX', this.H[0].t); bind('uPal', this.pal)
        for (const [s, k] of [[a, 'A'], [b, 'B']]) { gl.uniform4f(u['m' + k], s?.x || 0, s?.y || 0, s?.scale ?? 1, s?.scale ?? 1); gl.uniform4f(u['r' + k], ...(s?.rect || [0, 0, 0, 0])); gl.uniform4f(u['x' + k], s?.blur || 0, s ? s.a ?? 1 : 0, s?.gain ?? 1, 0) }
        const v = { K: this.k, T: this.t, seed: F.seed, ribbons: F.ribbons, reach: F.reach, swirl: F.swirl, tilt: F.tilt * (1 - W.clamp((a?.blur || 0) / 4)), cols: F.cols, gain: this.gain, order: top }; for (const n in v) if (u[n]) gl.uniform1f(u[n], v[n]); gl.uniform2f(u.rollv, roll, rolly); gl.uniform4f(u.press, f.x, f.y, Math.max(0, this.pressure.x), f.r); const grow = 1 - Math.exp(-f.t * 2.2); gl.uniform4f(u.press2, f.r * (.95 + .55 * grow), f.r * (.78 + .2 * grow), f.t * .42, 1 - .62 * W.clamp(this.under || 0))
      }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.o1); gl.generateMipmap(gl.TEXTURE_2D)
      this.draw(this.post, null, w, h, (u, bind) => { bind('i0', this.o0); bind('i1', this.o1); gl.uniform1f(u.K, this.k); gl.uniform1f(u.bloom, this.bloom) })
    }
  }
})()
