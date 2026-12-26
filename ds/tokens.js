// WAFER design system, tokens. Everything else reads its values from here.
(() => {
  const W = window.WAFER = window.WAFER || {}
  W.W = 502; W.H = 410; W.R = 118; W.C0 = 54 // glass, corner radius, inset of the calm middle
  W.color = { black: '#000000', bone: '#F1EEE6', dim: '#34373B', rim: '#4C515B', ash: '#8F949A', melt: '#FF4B14', limit: '#FFE14A', board: '#121314' }
  // one ribbon of light: a real oxide film on silicon, 66 to 334 nm thick
  W.ribbon = ['655B58', '867595', '606CB5', '4881CD', '5FA1E0', '91C5EE', 'C6E7F7', 'ECFDF8', 'FAFFE3', 'FDF0B6', 'F7C893', 'EE99B5', 'CF70E0', '7F59CD', '2E61B5', '006695', '005965']
  W.film = { dies: { ribbons: 1.35, reach: 66, swirl: 13, tilt: .05 }, sheet: { ribbons: 1.7, reach: 70, swirl: 20, tilt: 0 } }
  // springs: k = stiffness, z = damping (1 = no overshoot)
  W.spring = {
    key: { k: 1100, z: .6 },    // a switch: buttons, taps, winks
    wheel: { k: 1500, z: .85 }, // a detent: anything the wheel moves
    die: { k: 420, z: .56 },    // one die: tiles, digits, single things
    sheet: { k: 170, z: .8 },   // the whole glass: faces, layers, camera
    bead: { k: 95, z: .34 },    // the rim: wobbles longest
    float: { k: 26, z: .95 },   // slow drift: fill levels, temperature
  }
  W.beat = .06 // seconds. Steps of a sequence are whole beats: 1 answer, 2 anticipate, 4 travel, 8 settle
  W.speed = 900 // px per second: how fast light and shock run through the dies
  // energy, 0 to 1. On an HDR screen 1 is about four times white, elsewhere it is bloom while the room goes darker
  W.energy = { rest: 0, glow: .22, lit: .45, hot: .75, flash: 1 }
  W.blur = { near: 5, layer: 12, far: 22 } // px of depth blur: beside, one layer away, two layers away
  // where things come from, as a place on the rim (0 to 1 clockwise from the top middle) and in px
  W.source = { mouse: { u: .25, x: 502, y: 205 }, cable: { u: .5, x: 251, y: 410 }, pc: { u: .5, x: 251, y: 410 }, radio: { u: 0, x: 251, y: 0 } }
  W.reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
})()
