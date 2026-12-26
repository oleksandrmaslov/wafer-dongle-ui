# WAFER design system

WAFER is a line of input devices. This system covers the touch display of the WAFER dongle (1.96" AMOLED, 502 × 410 px, lying) and everything drawn with it. The dongle sits on a cable next to the mouse pad and belongs to the Strike mouse.

One idea carries it: **the display is a wafer under glass.** Dies are the only building block, a number is a die that has been cut, and a thin liquid film on the glass turns light into colour.

## Look
- Black is the ground. `bone` is lit, `dim` is unlit, `ash` is second-rank text.
- `melt` (orange) means only one thing: **the mouse wheel moves this.** Never use it to decorate.
- `limit` (yellow) means only one thing: **a limit** (battery low, packet lost, frame spike).
- All other colour comes from the film. Never paint blue, violet or gold yourself: tint comes from `light`, not from fills.
- Words: Geist, 500 or 600, 30 px or larger, sentence case, inside the calm middle (54 px in from the edge: x 54 to 448, y 54 to 356). Few words. No icons from a library, no emoji, no gradients, no shadows, no outlines round things.
- Big numbers are always numerals (`WAFER.Numeral`), never text.
- Whatever reaches the edge bends (`bend: 'core' | 'glass' | 'tiles' | 'cloth'`, `g.ring`, `g.bars`, `g.wafer`).

## Motion: seven rules
1. **Everything comes from somewhere.** The mouse is to the right (`WAFER.source.mouse`, rim u .25). Power and the PC come through the cable at the bottom (`source.cable`, u .5). Radio comes in at the top (`source.radio`, u 0). A finger acts where it touches. Things enter from their source, and leave towards it.
2. **Light brings the news.** Before something changes, light travels to it (`light.run`, `light.pour`), it lands (`light.ripple`), and then the thing changes. Never a flash without a source.
3. **A number is a solid die.** To change, it heals to a solid die, gives a little, and is cut again by a saw with a spark. Use `Numeral.set`.
4. **Steps.** Answer within 1 beat (60 ms), gather for 2, travel for 4, land on a spring, and let the rim wobble last (8 or more). A good event has 4 to 6 steps you can name. Neighbours follow with a delay by distance (`distance / WAFER.speed`), never all at once.
5. **Mass and stretch.** Things stretch along their speed and get thinner across it (`WAFER.stretch`), squash when they land, and overshoot by their spring: `key` for switches, `wheel` for detents, `die` for one thing, `sheet` for the whole glass, `bead` for the rim, `float` for slow levels.
6. **Blur is depth, nothing else.** In front of or behind the glass plane is blurred. Sideways speed is stretch, not blur.
7. **Calm at rest.** With no input at most one thing moves, slowly. Expressive when touched, quiet when not. No strobing: strong light at most 3 times a second. `WAFER.reduced()` true: no floods, no shake, shorter ways.

## How the glass behaves
- Sideways it is a **drum** (swipe, `via: 'roll'`), like the wheel of the mouse. In depth it is a **stack of layers** (hold drops one layer: `below`).
- A finger opens Newton's rings, a drag swirls the film, letting go sends a ripple to the rim. The dongle does this for every face by itself. Do not repeat it.
- The device also answers every real click and wheel detent with a little light at its right side by itself.

## Code
Classic scripts, no build, no imports, everything hangs on `window.WAFER`. Files: `ds/tokens.js`, `ds/motion.js`, `ds/draw.js`, `ds/light.js`, `ds/dongle.js`. **Read all five before you write a face** (they are short and commented), and `faces/time.js` as the reference face. Do not edit `ds/*` or another agent's files. If you need something in `ds`, work around it in your own file and say so in your report.

A face is one file `faces/<id>.js` that calls `WAFER.face({...})`:

| key | called |
| --- | --- |
| `id`, `name`, `film` | `film: { cols }` = number of dies round the rim, `cols: 0` = the film runs as one sheet (use it for big shapes and `g.wafer`) |
| `init(f)` | once. Make springs with `f.spring(x, token)`, `f.field(n, x, token, { link, ring })`, `f.add(new WAFER.Numeral('0'))`, also `Ramp`, `Glow`. Everything added is stepped for you |
| `enter(f, via, dir)`, `leave(f, via)` | start your entrance with `f.run(function* () { … yield .06 … }, 'name')`. It must look right from the first frame and again on every visit |
| `tick(f, dt)` | every frame: aim springs at the data in `f.dev` |
| `draw(f, g)` | every frame: draw with `g.die`, `g.digit`, `g.poly`, `g.dot`, `g.text`, `g.ring`, `g.bars`, `g.wafer`, `g.pour`, `g.clip`, `g.put`, `g.soft`. Pure drawing, no state changes |
| `below(f, g)` | the layer under this face, seen while a finger holds. `f.depth` 0 to 1 says how far down we are: use it to build the layer up |
| `wheel(f, steps)` | whole detents, + is away from you. Return `false` to let the volume take it |
| `click(f, right, down)`, `look(f, x, y, vx, vy)` | the real mouse buttons, the real pointer (−1 to 1 around the dongle) |
| `tap(f, x, y)`, `press(f, x, y)` | a finger. Return `false` from `tap` if it did nothing |
| `grab(f, x, y, dx, dy)` → true, then `drag`, `dragEnd(f, vx, vy)` | take a drag for yourself, otherwise it swipes to the next face. At the rim take it only when `W.along(x, y, dx, dy)` says the finger follows the rim |
| `hold(f, x, y)` → true, then `holdMove`, `lift` | take the hold for yourself, otherwise it drops to `below` |
| `plug(f, on)` | the cable of the mouse |

`f.dev` = the device (see `W.Device` in `ds/dongle.js`), `f.light` = the film, `f.dongle.go(id, { via, dir, rect })` = change face, `WAFER.sound.play(name)` = a sound (a stub until `sound.js` is loaded; use the names `detent click unclick tap touch land cut charge full low tick done open close error lost`).

Light, in words: `light.pour(x, y, .1 shimmer … 1 a lot, { r, vx, vy, hue })`, `light.push` moves the film without light, `light.ripple(x, y, .5 … 3)`, `light.run(u0, u1, seconds, { amount, r })` along the rim, `light.flood(amount, { u })` both ways round, `light.calm` 0 to 3 how restless it is at rest (put it back in `leave`). Energy: `e: 0 … 1` on any shape makes that shape glow and bloom.

Performance budget: `tick` + `draw` under 3 ms on a laptop. Batch: `ring`, `bars` and `wafer` are one path per colour and energy, so prefer them to many `die` calls. No `soft()` on large things every frame. No allocations in hot loops where easy to avoid.
