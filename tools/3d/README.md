# UPA 3D tools

These scripts build the files the website's walk-inside tours use. The website does not
need them to run. Use them only to change a demo interior or update three.js.

| Output | What it is |
| --- | --- |
| `upa-website/js/vendor/three.bundle.min.js` | three.js plus GLTFLoader and RoomEnvironment as one classic script (global `THREE`) for `js/tour3d.js` |
| `upa-website/images/models/room.glb` | Listing 1, the rooftop room (3.5 × 4.0 m) |
| `upa-website/images/models/studio.glb` | Listing 9, the studio with kitchen and bathroom (5.2 × 5.0 m) |
| `upa-website/images/models/apt2br.glb` | Listing 8, the 2-bedroom apartment with balcony (6.6 × 9.6 m) |
| `upa-website/images/models/*.glb.js` | The same models as base64, used only when the site is opened from the files (`file://`), where `fetch()` is blocked |

## Build

```bash
cd tools/3d
npm install
npx playwright install chromium   # once, if Playwright's Chromium is not installed yet
node build.mjs                 # bundle three.js and build all three models (about 1–2 minutes)
node build.mjs studio          # rebuild only one model
node build.mjs --three-only    # rebuild only the three.js bundle and the .glb.js copies
```

The build runs in Playwright's Chromium.
It draws the textures on a canvas in the browser, exports each scene with GLTFExporter, and
compresses it with gltfpack (quantized positions and normals; no extra decoder is needed
in the browser).

## How the models are made

- `src/tex.js`: procedural textures (wood floors, tiles, paint, fabric, granite, rugs, art,
  the view outside the windows). They are seeded, so every build gives the same result.
- `src/kit.js`: the building kit. It has rooms, walls with windows and doors, curtains,
  lights, and a furniture library (beds, sofas, kitchen, bathroom, fans, aircon, plants and
  more). It also merges the meshes so each model is only a few dozen draw calls.
- `src/plans.js`: the three floor plans. Every unit records, in the scene's `extras`:
  - the floor areas you can walk on
  - the furniture you bump into
  - the lamp positions
  - the room "spots" that the viewer shows as chips
  - the sun direction

  Use metres. The front door is at z = 0, and +x is to the right when you stand at the door.

Mesh names start with a layer: `main_`, `ceil_` (hidden in Dollhouse view), `ao_` (soft
contact shadows) and `out_` (the view outside the windows).
