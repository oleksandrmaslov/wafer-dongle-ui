// The light of the room, written once and used by every material: soft boxes that are computed, not looked up, so highlights stay smooth
// on any curve and move correctly when the mouse moves. Lobes follow the GGX shape: its edge is x / sqrt(1 + x²), which costs one inverse root.
const f = x => { const s = String(+(+x).toFixed(5)); return /[.e]/.test(s) ? s : s + '.' }, v3 = a => `vec3(${a.map(f).join(', ')})`
const sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(x => x / l) }

export const GLASS = { w: 38.4, h: 31.4, px: 502, py: 410, n: unit([0, -.848, .53]), t: unit([0, .53, .848]) } // the active area of the display in the dongle's own frame
GLASS.c = GLASS.n.map((x, i) => x * 4.9133 + GLASS.t[i] * 25.021)
export const PATCH = [4, 3] // the display as a light: so many small lamps

export function library(scene) {
  const B = scene.boxes.map(b => { const z = unit(sub(b.to, b.at)), x = unit(cross(z, [0, 0, 1])), y = cross(x, z); return { ...b, x, y, z, L: b.colour.map(c => c * b.power) } })
  const gloss = B.filter(b => b.gloss), soft = B.filter(b => b.soft)
  const shine = (list, occ) => list.map(b => `  s += ${v3(b.L)} * slab(P, R, ${v3(b.at)}, ${v3(b.x)}, ${v3(b.y)}, ${v3(b.z)}, vec2(${f(b.size[0] / 2)}, ${f(b.size[1] / 2)}), w)${occ(b)};`).join('\n')
  const wash = (b, wrap) => `lamp(P, N, ${v3(b.at)}, ${v3(b.z)}, ${f(b.size[0] * b.size[1] / Math.PI)}, ${f(wrap)})`
  const by = n => B.find(b => b.name === n)
  return `
precision highp float; precision highp int; precision highp sampler2D;
uniform vec3 cameraPosition; uniform float uMirror, uRoom, uEmit; uniform vec3 uGC, uGX, uGT, uGN; uniform sampler2D uTiny, uNear, uFar;
const vec2 GLASS = vec2(${f(GLASS.w)}, ${f(GLASS.h)});
float slab(vec3 P, vec3 R, vec3 C, vec3 X, vec3 Y, vec3 Z, vec2 h, float w){
  float k = -dot(R, Z); if (k < .01) return 0.; vec3 d = P - C; float t = dot(d, Z) / k; vec3 q = d + R * t; vec2 p = vec2(dot(q, X), dot(q, Y)); float s = w * t + .5;
  vec4 a = vec4(p + h, p - h) / s; a *= inversesqrt(1. + a * a); return .25 * (a.x - a.z) * (a.y - a.w) * smoothstep(.01, .25, k); }
float lamp(vec3 P, vec3 N, vec3 C, vec3 Z, float A, float wrap){ vec3 d = C - P; float r2 = dot(d, d); d *= inversesqrt(r2); return A / r2 * max(0., -dot(d, Z)) * max(0., (dot(N, d) + wrap) / (1. + wrap)); }
vec3 boxes(vec3 P, vec3 R, float w, float key, float open){ vec3 s = vec3(0.);
${shine(gloss, b => b.name === 'key' ? ' * key' : ' * open')}
  return s; }
vec3 boxesDesk(vec3 P, vec3 R, float w, vec3 seen){ vec3 s = vec3(0.);
${shine(gloss.filter(b => b.desk), b => b.name === 'key' ? ' * seen.r' : ' * seen.b')}
  return s; }
vec3 wash(vec3 P, vec3 N, float key, float open){ return ${soft.map(b => `${v3(b.L)} * ${wash(b, b.name === 'sky' ? .3 : b.size[0] > 200 ? .14 : .08)} * ${b.name === 'key' ? 'key' : 'open'}`).join('\n    + ')}; }
vec4 washDesk(vec3 P, vec3 N){ return vec4(${['key', 'rim', 'fill', 'top'].map(n => wash(by(n), 0)).join(', ')}); }
const vec3 KEY = ${v3(by('key').L)}, RIM = ${v3(by('rim').L)}, FILL = ${v3(by('fill').L)}, TOP = ${v3(by('top').L)};
// the display as ${PATCH[0] * PATCH[1]} small lamps, for surfaces that scatter
vec3 screenWash(vec3 P, vec3 N, float wrap, vec3 face){ vec3 s = vec3(0.); for (int j = 0; j < ${PATCH[1]}; j++) for (int i = 0; i < ${PATCH[0]}; i++) { vec3 Q = uGC + uGX * ((float(i) + .5) / ${PATCH[0]}. - .5) * GLASS.x + uGT * ((float(j) + .5) / ${PATCH[1]}. - .5) * GLASS.y, d = Q - P; float r2 = dot(d, d); vec3 l = d * inversesqrt(r2); s += texelFetch(uTiny, ivec2(i, j), 0).rgb * max(0., (dot(N, l) + wrap) / (1. + wrap)) * max(0., (.08 - dot(l, face)) / 1.08) / (r2 + 40.); } return s * uEmit * GLASS.x * GLASS.y / ${f(PATCH[0] * PATCH[1] * Math.PI)}; }
// the patch of desk that the display lights, as one lamp: it reaches the base of the dongle and the side of the mouse
vec3 bounce(vec3 P, vec3 N){ vec3 f = normalize(vec3(uGN.xy, 0.)), Q = vec3(uGC.xy, 0.) + f * 27., d = Q - P; float r2 = dot(d, d) + 90.; d *= inversesqrt(r2); vec3 c = (texelFetch(uTiny, ivec2(1, 0), 0).rgb + texelFetch(uTiny, ivec2(2, 0), 0).rgb + texelFetch(uTiny, ivec2(1, 1), 0).rgb + texelFetch(uTiny, ivec2(2, 1), 0).rgb) * .25; return c * uEmit * 420. / r2 * max(0., dot(N, d) * .85 + .15) * (.25 + .75 * max(0., -d.z)); }
// the display in a satin mirror: where the ray meets it, in the picture that is blurred enough
vec3 screenShine(vec3 P, vec3 R, float w){ float k = -dot(R, uGN); vec3 d = P - uGC; float h = dot(d, uGN); if (k < .02 || h < 0.) return vec3(0.); float t = h / k; vec3 q = d + R * t; vec2 u = vec2(dot(q, uGX), dot(q, uGT)) / GLASS / 3. + .5; float s = w * t; if (any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) return vec3(0.); vec2 e = min(u, 1. - u); return mix(textureLod(uNear, u, 0.).rgb, textureLod(uFar, u, 0.).rgb, smoothstep(2., 14., s)) * smoothstep(.02, .15, k) * smoothstep(0., .12, min(e.x, e.y)) * uEmit * min(1., 260. / (s * s + 1.)); }
vec3 mirror(vec3 F0, float rough, float NoV){ vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04); float a = min(r.x * r.x, exp2(-9.28 * NoV)) * r.x + r.y; return F0 * (-1.04 * a + r.z) + (1.04 * a + r.w); }
uniform vec4 uFade; uniform vec2 uLow;
float fade(vec2 p){ float r = length((p - uFade.xy) * vec2(1., p.y > uFade.y ? 1.15 : .8)); return 1. - smoothstep(uFade.z, uFade.w, r); }
float grey(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
// film: one look-up, see filmCurve() below
uniform highp sampler3D uFilm; vec3 film(vec3 c){ return textureLod(uFilm, log2(max(c, 0.) * 1024. + 1.) * (.96875 / 14.0001) + .015625, 0.).rgb; }
vec3 linear(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
float grain(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
#ifdef FRAGMENT
float low(){ return smoothstep(uLow.x, uLow.y, gl_FragCoord.y); } // the light ends above the words at the bottom
vec3 dither(vec3 c){ return c + (grain(gl_FragCoord.xy) + grain(gl_FragCoord.xy + 57.) - 1.) / 255.; }
#endif
`
}

// film: AgX, with a little more contrast and colour, from scene light straight to screen values, as a 32³ table
export function filmTable(put, n = 32) {
  const mul = (m, v) => [0, 1, 2].map(r => m[r] * v[0] + m[r + 3] * v[1] + m[r + 6] * v[2]), grey = c => c[0] * .2126 + c[1] * .7152 + c[2] * .0722, inv = i => (2 ** (i / (n - 1) * 14.0001) - 1) / 1024
  const A = [.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956], I = [.856627, .137319, .111898, .0951212, .761242, .0767994, .0482516, .101439, .811302], O = [1.12710, -.14133, -.14133, -.110607, 1.157824, -.110607, -.016494, -.016494, 1.251936], Z = [1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187]
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let c = mul(I, mul(A, [inv(x), inv(y), inv(z)])).map(v => { const q = Math.min(1, Math.max(0, (Math.log2(Math.max(v, 1e-10)) + 12.47393) / 16.5)), a = q * q, b = a * a; return Math.max(0, 15.5 * b * a - 40.14 * b * q + 31.96 * b - 6.868 * a * q + .4298 * a + .1191 * q - .00232) ** 1.16 }); const g = grey(c)
    c = mul(Z, mul(O, c.map(v => Math.max(0, g + (v - g) * 1.07))).map(v => Math.max(0, v) ** 2.2)).map(v => { v = Math.min(1, Math.max(0, v)); return v < .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055 }); put((z * n + y) * n + x, c)
  }
}

// ---------- the parts of the products
export const partVS = `
uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform vec3 uMin, uSize; uniform vec2 uKeys;
in vec4 position; in vec2 normal; out vec3 vP, vN, vO, vON, vD, vScreen; out vec2 vA;
void main(){
  float w = floor(position.w * 65535. + .5), k = floor(w / 256.); vA = vec2(w - k * 256., k) / 255.;
  vec3 n = vec3(normal, 1. - abs(normal.x) - abs(normal.y)); if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); n = normalize(n); vec3 p = uMin + position.xyz * uSize;
  if (uKeys.x + uKeys.y != 0.) p.x += mix(uKeys.y, uKeys.x, smoothstep(-2.6, -1.6, p.y));
  vO = p; vON = n; vec4 q = modelMatrix * vec4(p, 1.); vP = q.xyz; vN = mat3(modelMatrix) * n; vec3 N = normalize(vN);
  vD = wash(vP, N, vA.y, vA.x) * uRoom * min(1., vA.x * 5.); vScreen = (screenWash(vP + N * .2, N, .15, uGN) + bounce(vP, N)) * vA.x;
  gl_Position = projectionMatrix * viewMatrix * vec4(q.xy, q.z * uMirror, 1.); }`

// paint: two finishes at a time, the new one runs over the old one from the display outwards
export const paintFS = `
in vec3 vP, vN, vO, vON, vD, vScreen; in vec2 vA; out vec4 o;
uniform sampler2D uRamp; uniform vec4 uOld, uNew; uniform float uFront, uDongle; uniform vec3 uUnder; // finish: row in the ramp, metal, roughness, coat
float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), g = fract(p); g = g * g * (3. - 2. * g); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), g.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), g.x), g.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), g.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), g.x), g.y), g.z); }
vec3 coat(vec4 m, float facing, vec3 on){ float u = m.x > 2.5 ? smoothstep(-.3, .78, dot(on, uUnder)) : facing; return textureLod(uRamp, vec2(u * (63. / 64.) + .5 / 64., (m.x + .5) / 4.), 0.).rgb; }
void main(){
  if (gl_FrontFacing == (uMirror < 0.)) { o = vec4(0., 0., 0., 1.); return; }
  vec3 N = normalize(vN), V = normalize(vec3(cameraPosition.xy, cameraPosition.z * uMirror) - vP), on = normalize(vON); float NoV = clamp(dot(N, V), .015, 1.), facing = 1. - NoV; vec3 R = reflect(-V, N);
  vec4 m = uOld; vec3 base; float wet = 0.;
  if (uFront < 900.) { float d = distance(vP, uGC), e = uFront - d + (n3(vO * .13) - .5) * 24. + (n3(vO * .5) - .5) * 7.; float mist = n3(vO * 3.1) * .6 + n3(vO * 7.3) * .4, t = smoothstep(-15., 7., e); t = smoothstep(mist - .3, mist + .3, t * 1.6 - .3);
    base = mix(coat(uOld, facing, on), coat(uNew, facing, on), t); m = mix(uOld, uNew, t); wet = t * exp(-max(e, 0.) / 26.); }
  else { m = uNew; base = coat(uNew, facing, on); }
  float metal = m.y, rough = mix(m.z, .2, wet * .8), a = rough * rough, w = 2. * a * (.35 + .65 * NoV), open = vA.x, sp = clamp(pow(NoV + open, exp2(-16. * a - 1.)) - 1. + open, 0., 1.), key = vA.y * vA.y;
  vec3 F0 = mix(vec3(.035), base, metal), F = mirror(F0, rough, NoV) + (m.w + wet * .5) * (.04 + .96 * pow(1. - NoV, 5.)) * .55;
  vec3 up = mix(vec3(.004, .005, .006), vec3(.018, .021, .025), N.z * .5 + .5) * open; // what the dark room itself gives
  vec3 room = (boxes(vP, R, w, mix(key, 1., .12), sp) + vec3(.012, .014, .017) * sp) * uRoom;
  vec3 c = base * (1. - metal) * (vD + up * uRoom + vScreen) + F * (room + screenShine(vP, R, w) * sp * 1.6);
  c += base * (1. - metal * .4) * vScreen * .35 * metal;
  if (uDongle > .5) { // the shell round the glass and the light that comes back from the desk
    vec3 q = vP - uGC; vec2 g = abs(vec2(dot(q, uGX), dot(q, uGT))) - vec2(21.5, 17.9) + 9.; float r = length(max(g, 0.)) + min(max(g.x, g.y), 0.) - 9., z = dot(q, uGN); vec2 u = clamp(vec2(dot(q, uGX), dot(q, uGT)) / GLASS / 3. + .5, .02, .98); vec3 near = textureLod(uFar, u, 0.).rgb;
    c += (base * .5 + F) * near * uEmit * 1.7 * exp(-max(r, 0.) / 2.2) * smoothstep(-6., 1.5, z) * open;}
  c *= fade(vP.xy); if (uMirror < 0.) { o = vec4(c * exp(-vP.z / 26.), 1.); return; } c *= low();
  o = vec4(dither(film(c)), 1.); }`

// plain colours: tub, keys, wheel, plugs, cable. uTint, uGloss = roughness, coat
export const plainFS = `
in vec3 vP, vN, vO, vON, vD, vScreen; in vec2 vA; out vec4 o; uniform vec3 uTint; uniform vec2 uGloss; uniform float uDongle;
void main(){
  if (gl_FrontFacing == (uMirror < 0.)) { o = vec4(0., 0., 0., 1.); return; }
  vec3 N = normalize(vN), V = normalize(vec3(cameraPosition.xy, cameraPosition.z * uMirror) - vP); float NoV = clamp(dot(N, V), .015, 1.); vec3 R = reflect(-V, N); float a = uGloss.x * uGloss.x, w = 2. * a * (.35 + .65 * NoV), open = vA.x, sp = clamp(pow(NoV + open, exp2(-16. * a - 1.)) - 1. + open, 0., 1.);
  vec3 F = mirror(vec3(.032), uGloss.x, NoV) + uGloss.y * (.04 + .96 * pow(1. - NoV, 5.)) * .6, up = mix(vec3(.010, .008, .007), vec3(.020, .022, .026), N.z * .5 + .5) * open;
  vec3 c = uTint * (vD + up * uRoom + vScreen * 1.2) + F * (boxes(vP, R, w, vA.y * vA.y, sp) * uRoom + screenShine(vP, R, w) * sp);
  c *= fade(vP.xy); if (uMirror < 0.) { o = vec4(c * exp(-vP.z / 26.), 1.); return; } c *= low();
  o = vec4(dither(film(c)), 1.); }`

// the glass: the picture, a black border, a soft reflection of the room
const WIN = { at: [-80, -465, 600], to: [-34, 10, 24], w: 230, h: 230 }, wz = unit(sub(WIN.to, WIN.at)), wx = unit(cross(wz, [.35, 0, 1])), wy = cross(wx, wz)
export const glassFS = `
in vec3 vP, vN, vO, vON, vD, vScreen; in vec2 vA; out vec4 o; uniform sampler2D uPicture; uniform float uClear;
void main(){
  vec3 N = normalize(vN), V = normalize(vec3(cameraPosition.xy, cameraPosition.z * uMirror) - vP), R = reflect(-V, N); float NoV = clamp(dot(N, V), .02, 1.); vec3 q = vP - uGC; vec2 u = vec2(dot(q, uGX), dot(q, uGT)) / GLASS + .5; vec3 pic = texture(uPicture, vec2(u.x, 1. - u.y)).rgb; // read before any branch, so that the mip level is right
  pic = dot(N, uGN) > .98 && all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.))) ? linear(pic) : vec3(0.);
  if (gl_FrontFacing == (uMirror < 0.)) { o = vec4(0., 0., 0., 1.); return; }
  if (uMirror < 0.) { float l = max(pic.r, max(pic.g, pic.b)); o = vec4(pic * uEmit * (1. + l) * exp(-vP.z / 34.), 1.); return; }
  float F = .038 + .962 * pow(1. - NoV, 5.); vec3 c = (boxes(vP, R, .05, 1., vA.x) * uClear + slab(vP, R, ${v3(WIN.at)}, ${v3(wx)}, ${v3(wy)}, ${v3(wz)}, vec2(${f(WIN.w / 2)}, ${f(WIN.h / 2)}), .06) * vec3(.80, .92, 1.) * 1.1) * F * uRoom + vec3(.0008); c = film(c); // a window behind the viewer lies softly on the glass
  vec3 p = mix(pic * 12.92, 1.055 * pow(pic, vec3(1. / 2.4)) - .055, step(.0031308, pic)); o = vec4(dither(p + c * (1. - p)), 1.); }`

// ---------- the desk
// the display is tipped down a little here: more light on the desk than a flat panel really gives
export const deskVS = `
uniform mat4 viewMatrix, projectionMatrix; in vec3 position; out vec3 vP, vScreen; out vec4 vW;
void main(){ vP = position; vW = washDesk(position, vec3(0., 0., 1.)); vScreen = screenWash(position, vec3(0., 0., 1.), .04, normalize(uGN + vec3(.16, 0., -.66))); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`
export const deskFS = `
in vec3 vP, vScreen; in vec4 vW; out vec4 o; uniform sampler2D uShadeA, uShadeB, uMirrored, uSkin; uniform vec4 uPlaceA, uPlaceB; uniform vec2 uRes, uTurnA, uTurnB; uniform vec3 uGround; uniform float uReflect; // place: x, y, cos, sin
vec3 shade(sampler2D t, vec4 pl, vec2 mid){ vec2 d = vP.xy - pl.xy; d = vec2(d.x * pl.z + d.y * pl.w, d.y * pl.z - d.x * pl.w) - mid; vec2 u = d / 220. + .5, e = min(u, 1. - u); return mix(vec3(1.), textureLod(t, u, 0.).rgb, smoothstep(0., .06, min(e.x, e.y))); }
void main(){
  vec2 sk = texture(uSkin, vP.xy / 31.).rg * .6 + texture(uSkin, vP.yx / 7.3).rg * .4; float lit = fade(vP.xy) * low(); if (lit <= 0.) { o = vec4(0., 0., 0., 1.); return; }
  vec3 V = normalize(cameraPosition - vP); float NoV = max(V.z, .02); vec3 s = shade(uShadeA, uPlaceA, vec2(0., 28.)) * shade(uShadeB, uPlaceB, vec2(0.));
  float skin = sk.r; vec3 N = normalize(vec3((sk - .5) * .02, 1.)); vec3 R = reflect(-V, N);
  vec3 ground = uGround * (.86 + .28 * skin); vec3 c = ground * uRoom * (KEY * vW.x * s.r + RIM * vW.y * s.b + (FILL * vW.z + TOP * vW.w) * s.g + .02 * s.g);
  float rough = .5, a = rough * rough; vec3 F = mirror(vec3(.02), rough, NoV); c += F * boxesDesk(vP, R, 2. * a * (.5 + .5 * NoV), s) * uRoom;
  c += (ground + .014) * vScreen * 5.5 * (.8 + .4 * skin);
  if (uReflect > .5) { vec2 u = gl_FragCoord.xy / uRes; float j = grain(gl_FragCoord.xy); vec3 m = vec3(0.); float n = 0.; for (int i = 0; i < 4; i++) { float t = (float(i) + j) / 4. * 2. - 1., g = exp(-t * t * 1.6), x = fract(float(i) * .618 + j * .37) - .5; m += textureLod(uMirrored, u + vec2(x * .03, t * .11 + .02), 2.9).rgb * g; n += g; } c += m / n * F * 1.25; }
  o = vec4(dither(film(c * lit)), 1.); }`

// ---------- light round the glass
export const cardVS = `
uniform highp sampler2D uTiny; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; out vec2 vU; flat out vec3 vAll; uniform vec2 uCard; void main(){ vAll = (texelFetch(uTiny, ivec2(0, 1), 0).rgb + texelFetch(uTiny, ivec2(1, 1), 0).rgb + texelFetch(uTiny, ivec2(2, 1), 0).rgb + texelFetch(uTiny, ivec2(3, 1), 0).rgb + texelFetch(uTiny, ivec2(1, 0), 0).rgb + texelFetch(uTiny, ivec2(2, 2), 0).rgb) / 6.; vU = position.xy * uCard; vec4 q = modelMatrix * vec4(vU, 0., 1.); gl_Position = projectionMatrix * viewMatrix * q; }`
export const cardFS = `in vec2 vU; flat in vec3 vAll; out vec4 o; uniform vec2 uCard; uniform float uBloom;
void main(){ vec2 u = vU / GLASS / 3. + .5, e = max(vec2(0.), 1. - abs(vU) / (uCard * .5)); float win = smoothstep(0., .8, e.x) * smoothstep(0., .8, e.y); if (win <= 0.) discard; vec2 g = abs(vU) - vec2(21.4, 17.8) + 9.; float r = length(max(g, 0.)) + min(max(g.x, g.y), 0.) - 9.;
  vec2 k = min(u, 1. - u); float in_ = smoothstep(0., .1, min(k.x, k.y)); vec3 c = (texture(uNear, u).rgb * .012 + texture(uFar, u).rgb * .045) * in_;
  c += vAll * .004 / (1. + pow(max(r, 0.) / 16., 2.)); c *= win * uBloom * mix(.10, 1., smoothstep(-3., 4., r)); c = 1. - exp(-c * uEmit); c = pow(c, vec3(1. / 1.15)); o = vec4(dither(c), 1.); }`

// ---------- small passes: the display in three sizes of blur, linear light. The picture sits in the middle third
export const flatVS = `in vec3 position; out vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`
export const lampFS = `precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uPicture; uniform float uPad, uLod; uniform vec2 uCell;
vec3 lin(vec3 c){ c = pow(c, vec3(2.2)); float l = max(c.r, max(c.g, c.b)); return c * (1. + 1.6 * smoothstep(.7, 1., l)); }
void main(){ vec3 s = vec3(0.); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { vec2 u = vU + (vec2(float(i), float(j)) - 1.5) / 4. * uCell; u = (u - .5) * uPad + .5; if (all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.)))) s += lin(textureLod(uPicture, vec2(u.x, 1. - u.y), uLod).rgb); } o = vec4(s / 16., 1.); }`
export const blurFS = `precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uIn; uniform vec2 uStep; void main(){ vec3 s = vec3(0.); float n = 0.; for (int i = -7; i <= 7; i++) { float w = exp(-float(i * i) / 18.); s += texture(uIn, vU + uStep * float(i)).rgb * w; n += w; } o = vec4(s / n, 1.); }`

// ---------- cable: a tube round a rope of points
export const tubeVS = (n, flat) => `
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uRope[${n}]; uniform float uRadius; in vec3 position; out vec3 vP, vN, vO, vON, vD, vScreen; out vec2 vA; ${flat ? 'out vec2 vS;' : ''}
void main(){ float x = position.x * ${n - 1}.; int i = min(int(x), ${n - 2}); float t = x - float(i); vec3 b = uRope[i], c = uRope[i + 1], a = i > 0 ? uRope[i - 1] : 2. * b - c, d = i < ${n - 2} ? uRope[i + 2] : 2. * c - b;
  vec3 p = .5 * (2. * b + (c - a) * t + (2. * a - 5. * b + 4. * c - d) * t * t + (3. * b - a - 3. * c + d) * t * t * t), T = normalize(.5 * ((c - a) + 2. * (2. * a - 5. * b + 4. * c - d) * t + 3. * (3. * b - a - 3. * c + d) * t * t) + 1e-5), S = normalize(cross(T, vec3(0., 0., 1.)) + 1e-5), U = cross(S, T);
  ${flat ? `vS = vec2(position.y, p.z); vP = vec3(p.xy + S.xy * position.y * (uRadius * 2.6 + p.z * .5) + vec2(.35, -.6) * p.z, .06); vN = vec3(0., 0., 1.); vA = vec2(1.);`
    : `vN = S * cos(position.y) + U * sin(position.y); vP = p + vN * uRadius; vA = vec2(mix(.35, 1., smoothstep(-1., .6, vN.z)), smoothstep(-.6, .4, vN.z));`}
  vO = vP; vON = vN; vD = wash(vP, vN, vA.y, vA.x) * uRoom; vScreen = screenWash(vP, vN, .15, uGN) * vA.x; gl_Position = projectionMatrix * viewMatrix * vec4(vP.xy, vP.z * uMirror, 1.); }`
export const ropeShadeFS = `in vec2 vS; out vec4 o; void main(){ float d = 1. - abs(vS.x); float k = smoothstep(0., 1., d) * .72 / (1. + max(0., vS.y - 2.) * .12); o = vec4(vec3(1. - k), 1.); }`
export const spotVS = `uniform mat4 modelMatrix, viewMatrix, projectionMatrix; in vec3 position; in vec2 uv; out vec2 vS; void main(){ vS = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }`
export const spotFS = `precision highp float; in vec2 vS; out vec4 o; uniform float uDark; void main(){ vec2 q = max(abs(vS) - vec2(.25, .45), 0.) / vec2(.75, .55); o = vec4(vec3(1. - uDark * smoothstep(1., .05, length(q))), 1.); }`
