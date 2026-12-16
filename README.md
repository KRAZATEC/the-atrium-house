# The Atrium House • Phase 3

Open **Atrium House.html** in a desktop WebGL 2 browser and choose **Walk inside**. The file works offline. Progress is stored by browser and origin, so keep the same file path or local server address.

## Navigation review

1. Face the main doors and press **E**. Walk forward or click the floor. **V** toggles between pointer-locked first person and a third-person follow camera. In third person drag to look and click with the free cursor. In first person aim the dot at the floor and click.
2. **Tab** expands the north-up map. Select any level and click clear floor space. The green arrow indicates your position and heading. A gold trail tracks a route. Rust marks closed portals. Darker floor markings show furniture and obstacles. The map explains unavailable destinations. Use **Q** or a movement key to stop a walk. Open closed doors from nearby with **E**.
3. The main stair landing is on the east edge of the atrium opposite the dining room. From ground press **C** to climb or **B** to descend. From upper or lower press **C** to return to ground. Walk the glass bridge on the upper level. Manual movement follows the same ramp surfaces.
4. Find the bookshelf in the southwest corner of the Secret Library. Stand about a metre north of its right half, press **E**, then **C** to descend to Maker Lab. This discovery unlocks the safe room through the north gallery portal below. Retrace the stairs with **C** from the maker side. The shelf can be closed from the library.
5. Find the passenger lift at the southeast corner of each gallery, north of its map label. **E** calls it if absent. Walk fully inside. **1**, **2** and **3** take you to lower, ground and upper respectively. You may cancel with **Q** during door closure. Once moving, the lift completes its trip before releasing control.
6. Enter the upper Observatory Lobby from the east gallery. Stand just north of the west stair run, open the hatch with **E**, and press **C**. Exit the rooftop observatory north onto the terrace. Use the opposite stair run to return. While open, the hatch also permits mapped routes to and from the roof.
7. **Esc** closes the map, cancels an action or exits walk mode. If the browser releases pointer lock during cancellation, drag to look or use the arrow keys. The overview retains orbit, zoom, pan, floor isolation, exploded view, roof toggle and Inspect.

## Retained interactions

| Input | Action |
| --- | --- |
| WASD / left Shift | Move / move faster |
| Mouse / arrows | Look |
| E | Operate door, lamp, screen, refrigerator, bookshelf or hatch, sit or stand |
| M / Z | Cycle focused sofa upholstery / undo a fabric edit |
| T | Toggle the generated film while seated |
| N / P | Day or night / save project |
| Q | Cancel an action or route. Finish a partially traversed stair manually |

## Build and tests

Use Node 22.20 or a compatible Vite 7 runtime. Run `npm ci`, then `npm run dev`. Use the standalone HTML directly or serve the production dist folder with `npm run preview`. The complete verification sequence is below.

```sh
npm test
npm run build
npm run portable
npm run smoke
npm run slice
npm run house
npm run offline
```

The browser suites use installed Edge by default. CHANNEL=chrome selects Chrome. The production preview ports are 4185, 4187 and 4188 respectively. Offline uses the local file with networking disabled. Browser journeys apply fixed animation deltas to production callbacks and coalesce intermediate paints. They drive controls, read coordinates and capture WebGL checkpoints. The short live timing sample precedes the fixed steps. See [evidence](evidence/), [checklist](CHECKLIST.md) and [log](LOG.md).

## Implementation

- **src/world/layout.json** retains the source schematic in metres. **src/world/building.ts**, **flights.ts** and **transit.ts** generate through-slab openings, the U-shaped switchbacks, sliding bookshelf, retractable roof cover, lift cabin, landing leaves and safe door.
- **src/navigation/capsule.ts** resolves a 0.29 m radius, 1.78 m tall upright capsule against static and moving boxes. Horizontal motion is subdivided into at most 35 mm steps. Analytical floor masks cover the landing, helix, bridge and secondary stairs. **links.ts** defines the shared landings, safe gallery start and vertical routes.
- **src/navigation/route.ts** searches a 20 cm grid derived from walls, portal openings, furniture and current barriers. Sampled line-of-sight smoothing removes unnecessary turns. Cached grids invalidate after state changes. Cross-floor walking uses fixed stair links, including the hidden route for nearby western destinations once accessible. Lift use is deliberate and separate from automatic walking.
- **src/navigation/transit.ts** controls calls, boarding, interlocks, travel, access and cancellation. **src/app/play.ts**, **follow.ts** and **map.ts** manage input, obstruction-aware camera retraction, procedural gait and layered SVG floor plans. The visitor is original geometry and uses the player's capsule. All navigation components are local procedural assets with no third-party model or animation dependencies.
- **src/state/project.ts** validates and migrates saved state. The bookshelf, safe unlock, hatch, upholstery and previous interaction flags autosave at atrium.slice.v2. Camera preferences for day/night and quality use atrium.viewer.v1. Camera mode, position, route, lift location and undo history are session state. Walk mode begins at the approach. Unreadable saves remain untouched.

## Scope

The route tests cover the 26 ordinary room and deck zones, the three passenger lift stops, bridge, landings and stairs. The separate vehicle shaft remains non-walkable. Verification uses representative points and sampled clearances, not every possible click or camera angle. Map routes require reachable, supported floor space. Clicks directly on furniture or into a void can be rejected. The follow camera may retract to first person in confined spaces, while seated or aboard the lift. The upright procedural visitor and unfurnished rooms remain schematic. Free exterior roaming beyond the approach, full furnishing, vehicle simulation and mobile controls are outside this phase.


### Original Phase 2 assets

| ID | Source | Bounds or derivation | Collision and materials |
| --- | --- | --- | --- |
| foyer.entry and living.gallery | src/interactions/doors.ts | two leaves per JSON opening, 2.48 m tall | Moving boxes, swept exclusion zone, teak, oak, glass, bronze and brass |
| lounge.sofa | src/world/slice.ts | 4.74 m wide, main seat plus chaise | Two fixed boxes, rounded procedural geometry, editable cloth |
| lounge.screen | src/assets/screen.ts | 640 × 360 generated canvas on 2.91 × 1.637 m panel | Console proxy, unlit animated texture |
| lounge.light | src/world/slice.ts | 1.84 m floor lamp | Fixed box, brass, emissive shade and warm point light |
| kitchen.fridge | src/world/slice.ts | 1.40 × 2.42 m cabinet face | Fixed cavity and hinged panel boxes, bronze and brass |

All five assemblies use original project geometry, one instance each, one detail level and local procedural materials. They have no external model dependencies or required attribution. The offline test runs the standalone file with networking disabled and sends browser keyboard events against the entrance.

