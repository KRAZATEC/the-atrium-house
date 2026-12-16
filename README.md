# The Atrium House • Phase 2

Open **Atrium House.html** in a desktop WebGL 2 browser. Select **Walk inside**. You start on the south path facing the sliding entrance. The HTML includes the model, generated textures, film, code and license notices. The Vite app has the same features. Keep using the same origin or file path for local saves.

## Try the slice

1. Press **E** to slide the entrance open. Walk forward through the foyer to the pond. Look around with the mouse. If the browser denies pointer lock, drag or use the arrow keys.
2. Follow the left gallery north, past the library to the hinged glass doors. Face the doors and press **E**. Leave enough space for the swing. Inside, switch the floor lamp on, walk around the front of the sectional, look at its cushions and press **M**. **Z** undoes the fabric edit.
3. Press **E** to sit. **T** starts or stops the original animated sunset on the screen. **E** stands you back up. You can also face the screen and press **E** when standing nearby.
4. Cross the north gallery to the kitchen. Walk between the island and cabinets. Face the dark refrigerator at the far end, leaving room for the door, and press **E** to open or close it.
5. From the kitchen, turn left along the east gallery and approach the timber landing opposite the dining room. Press **C** when prompted to follow the helix. The capsule advances continuously, turning with the flight. Walk out onto the upper gallery. Return to that landing and press **C** to descend. Manual walking also follows the ramp height.
6. Press **N** for night, **P** to save, **Esc** to return to the overview. Reload to check persistence.

| Input | Action |
| --- | --- |
| W A S D / left Shift | Walk / move faster |
| Mouse / arrows | Look around |
| E | Use the focused object or stand |
| M / Z | Cycle sofa fabric while focused or seated / undo a fabric edit |
| T | Toggle film while seated |
| C | Follow one flight from the east landing |
| Q | Cancel an in-progress action or assisted traversal. Continue on foot if stopped on stairs |
| N / P | Toggle day or night / save locally |
| Esc | Release pointer and exit walk mode. If cancelling an action, press again to exit |

The overview retains orbit, pan, zoom, floor isolation, roof visibility, cutaway, exploded display, quality settings and Inspect. Inspect shows schematic connectivity. The display transforms never change collision data.

## Build and verify

Use Node 22.20 or a compatible Vite 7 runtime. From this directory install with `npm ci`, then start the development server with `npm run dev`. Use `npm run preview` to serve dist after building.

```sh
npm test
npm run build
npm run portable
npm run smoke
npm run slice
npm run offline
```

Smoke uses the production preview on 127.0.0.1 port 4185 and opens the local HTML. Slice uses port 4187. Both use installed Edge by default, with CHANNEL=chrome available for Chrome. The slice harness measures live browser frames before switching to fixed animation deltas for repeatability. It synthesizes movement, look and interaction input, coalesces intermediate renders and captures WebGL checkpoints. Player coordinates are read for assertions. All motion uses the same collision and action logic as interactive play. The measurements in evidence/timing.json represent a short headless sample, not sustained hardware performance.

## Systems

- **src/world/layout.json** is the original schematic in metres. The plan, structure, building and mesh modules validate it and generate the levels. **src/world/slice.ts** contains the authored interior placements and action anchors for Layout v2.
- **src/navigation/capsule.ts** sweeps a 0.29 m radius, 1.78 m upright capsule using at most 35 mm horizontal steps, with axis sliding, an analytical annular ramp and floor support masks. Entry and exit height continuity prevent switching floors through the void. Wall, glazing and prop boxes include dynamic leaves.
- **src/interactions/** owns action reservations, proximity and occlusion, door pivots, rollback and commit. **src/app/play.ts** routes first-person input and blends seat and stair cameras. The screen is local canvas animation from **src/assets/screen.ts**.
- **src/state/project.ts** validates and migrates saved state. Completed actions and upholstery changes autosave at atrium.slice.v2. The fabric undo stack is per session. View preferences use atrium.viewer.v1. Returning to walkthrough starts at the approach. Position, transient camera, partial actions and seated pose are not serialized. If storage is disabled or the record is unreadable, the app keeps changes in memory and leaves the existing record alone.
- **public/assets/manifest.json** records asset origin and reuse. All new furnishings, finish variations and moving artwork were authored in code. The original Phase 1 palm can be regenerated in Blender 5.3 with `blender --background --factory-startup --python scripts/palm.py`. Update the manifest hash after regeneration. Runtime notices are in public/THIRD-PARTY.txt.

## Scope and limits

Only the south approach, central gallery, sample rooms, ground-to-upper flight and upper arrival are in this playable slice. Remaining rooms are schematic. Lower flight, lift systems, hidden passage and observatory access are reserved. There is no whole-house routing, third-person rig, mobile walking UI, project editor or environmental simulation. The film is silent. Interaction and placement use authored proxies. The stair checks sample support and headroom along the intended line and do not certify every off-axis pose. Finish and glass rendering remain approximate. Vite warns about the bundled Three.js chunk size.

See [verification evidence](evidence/), [development log](LOG.md) and [checklist](CHECKLIST.md). Stop here for review before Phase 3.

### Original Phase 2 assets

| ID | Source | Bounds or derivation | Collision and materials |
| --- | --- | --- | --- |
| foyer.entry and living.gallery | src/interactions/doors.ts | two leaves per JSON opening, 2.48 m tall | Moving boxes, swept exclusion zone, teak, oak, glass, bronze and brass |
| lounge.sofa | src/world/slice.ts | 4.74 m wide, main seat plus chaise | Two fixed boxes, rounded procedural geometry, editable cloth |
| lounge.screen | src/assets/screen.ts | 640 × 360 generated canvas on 2.91 × 1.637 m panel | Console proxy, unlit animated texture |
| lounge.light | src/world/slice.ts | 1.84 m floor lamp | Fixed box, brass, emissive shade and warm point light |
| kitchen.fridge | src/world/slice.ts | 1.40 × 2.42 m cabinet face | Fixed cavity and hinged panel boxes, bronze and brass |

All five assemblies use original project geometry, one instance each, one detail level and local procedural materials. They have no external model dependencies or required attribution. The offline test runs the standalone file with networking disabled and sends browser keyboard events against the entrance.
