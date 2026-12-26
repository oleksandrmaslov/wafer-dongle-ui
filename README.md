# WAFER dongle UI

An interactive 3D demo of the WAFER dongle: the receiver of the WAFER Strike gaming mouse, with a small touch display (1.96" AMOLED, 502 × 410 px) that sits next to the mouse pad.

**Open it: https://oleksandrmaslov.github.io/wafer-dongle-ui/**

## Try this

- **Press and hold** the glass: rings open under your finger, then the layer below comes up.
- **Swipe** sideways to change the screen, **pull up** to see all of them.
- **Use your own mouse.** Its movement, clicks and wheel drive the mouse on the desk and the display.
- **Plug in the mouse** to see it charge. The dots at the bottom change the paint.
- **Keyboard:** arrow keys, space and Escape work too.

It starts a short tour when nobody touches it.

## What is real

The clock, the mouse speed and the frame rate are measured in your browser. Battery, PC, music, match and calendar values are examples.

## Run it on your computer

There is nothing to build. The page loads its files over HTTP, so start a small server in this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## What is where

| Folder | Content |
|---|---|
| `ds/` | The design system: colours, springs, drawing, the light film, the display itself |
| `faces/` | One file for each screen |
| `stage/` | The 3D scene, the cable and the input |
| `assets/` | The simplified 3D model and its shadows |
| `lib/`, `fonts/` | three.js and the Geist font |

[DESIGN.md](DESIGN.md) explains the look, the motion rules and how to write a new screen.

## Licences

three.js is under the MIT licence (`lib/three.LICENSE.txt`), Geist under the SIL Open Font License (`fonts/Geist-OFL.txt`). The WAFER design, model and code have no licence for reuse.
