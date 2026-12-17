# The Atrium House • Performance review build

The [current benchmark and image comparison](PERFORMANCE.md) supersedes the timing and package measurements in the Phase 7 release notes. The 1080p Medium 60 FPS goal is still open. The original Phase 7 web build is unchanged and can be used for comparison.

## Run and host

The source package is a Vite, TypeScript and Three.js project. In its extracted root use Node 22.20 or a compatible runtime. Run `npm ci`, then `npm run dev` and open the URL Vite prints. For production use `npm run build`, then `npm run preview` for local review. Publish the **contents of dist** to a static host. The web release ZIP already contains that output. Extract it with index.html at the site root alongside assets/ and THIRD-PARTY.txt. Serve it over HTTP or HTTPS. Keep file names and folders intact and serve JavaScript modules with a JavaScript MIME type. Use a browser with WebGL 2. The web build uses relative asset paths for deployment in a subfolder with a trailing slash. The optional portable build is generated separately by `npm run portable`.

## Mobile Explore and Dollhouse

Open the web app in a WebGL 2 browser. Touch devices start on Low unless you saved another quality setting. In overview, drag to orbit, pinch to zoom, and move two fingers together to pan. Tap Dollhouse and select a level. Fit model restores framing. The slider icon beside Night opens render quality and accessibility preferences.

Tap **Walk inside**. Drag the lower-left joystick to move and drag the scene with your other thumb to look. Tap a visible floor or open **Map**, choose a level and tap a clear destination. Walls, furniture, shafts and closed doors can block a path. Aim at the entrance and use **Slide entrance open**. Actions appear at bottom right. Step into the passenger lift to choose another floor. At a spiral landing choose a destination. Back cancels the current action or returns to overview. Camera switches perspectives. More contains audio, lighting, save, bookmark and fabric undo. Use Return to walk to dismiss the map. A committed lift ride must finish before exiting.

### Accessibility

Use Tab to reach overview controls. Focus the model and press arrow keys to orbit. During a walk, Tab opens or closes the map, left and right select levels, and Escape cancels or exits. Use WASD for direct movement. High contrast changes panel colors, outlines and walk shading. Reduce motion changes tour glides and fades to cuts. These defaults follow system preferences until overridden. On-screen controls can also be enabled with a mouse. Keep them enabled for touch-only use. These preferences persist locally. Location and status feedback use live regions. The 3D view and map still rely on vision. Full assistive technology and physical phone testing are outstanding.

### Hosting checklist

Use the Web ZIP for static hosting. Extract it to the public directory, preserve the assets folder and use a trailing slash on subfolder URLs. Serve index.html with revalidation and use long immutable caching only for hashed JS and CSS. Revalidate models, manifests and notices on updates. Enable gzip or Brotli where supported. Check that the HTML, modules and both GLBs return HTTP 200 and that a reload keeps preferences. Host changes create a separate local storage origin. Back up editor and director JSON before moving. No server database, account or cloud sync is required.

See [measured performance and audit](RELEASE.md) for budget results, hardware, deployment limits and extension points.

## Atmosphere & director

From the overview open **Atmosphere & director**. Choose Daylight, Golden Hour, Rainy Midnight, Cinema or Stargazing. Adjust the clock, rainfall, interior light and ambience. Smart home uses the same devices as walk mode. Save up to 16 atmospheres with their device settings. Discovery lists rooms you have entered on foot.

In Walk press **K** while standing on clear floor to bookmark your view. Escape returns to overview. Open **Director**, select a built-in view or bookmark, drag to aim, and adjust pitch and vertical field of view. Download photo saves a PNG without the controls.

Add at least two shots to play a tour. Each stores the current view and atmosphere. Set a duration of 1–20 seconds per shot and choose how to arrive at the next view on that destination shot. Reorder with the timeline controls. A glide across floors or through an obstacle becomes a fade. Clear a blocked viewpoint before playback. Escape interrupts playback and restores the prior view and scene.

Director JSON stores current settings, saved atmospheres, discovery, up to 32 bookmarks and 32 shots. Export before changing browser or site address. Import replaces the collection after validation against the current house. Design and gameplay saves are separate. Data stays in this browser unless exported.

The clock is manually set. Rain and water are visual effects. Tours play in the browser and export still photographs only. Desktop keyboard and mouse are recommended.

## Design studio

Open **Design studio** from the overview. Choose a room, then pick a piece in the 3D view or the room list. Drag to move it or enter east and south coordinates in metres from the northwest corner. Use **Add** for a catalogue piece or **Duplicate** for a copy. Rotate in quarter turns, switch the model in Variant and adjust the uniform scale from 0.8 to 1.2. Body and Frame recolor groups of vertex colors, so coverage varies by model.

The selection shows its footprint. A red preview explains a rejected placement. Apply edit commits one change. Cancel or Escape discards the preview. Finish a preview before switching rooms or using other commands. The editor reserves the gallery, structural elements, portal clearances, lift and stair paths. New placements require 69 cm clearance from other objects. Original close arrangements are grandfathered until moved. Built-ins, special mechanisms, the cinema tiers and integrated Phase 2 furnishings remain fixed. The living room sofa retains its fabric control in walk mode.

**Lighting & themes** adjusts house brightness and light color. A theme also changes the selected room's editable furniture. Undo and Redo retain 40 transactions per session. **Scenes & files** stores up to ten named snapshots. Restore or reset is undoable. Export JSON saves the current design and snapshots. Import checks the complete file before replacing the design. These files contain furnishing and lighting choices. Walk progress, appliance states, audio and viewer preferences stay in separate local browser saves. Export the design before changing browser, host or port. There is no account or cloud sync.

Close the studio with Overview, then choose Walk inside to try seating and navigation. Controls and room interactions follow below.


## Phase 4 room guide

Enter with **E**, then use **Tab** and choose clear floor near a furnishing. Aim toward it until the action appears and press **E**. **Q** rolls back a pending action. **J** mutes, **[** lowers volume and **]** raises it. Audio begins on entering walk mode.

| Area | What to try |
| --- | --- |
| Cinema | Start the generated sunset projection at the screen. Sit in any of 12 recliners and press T to control playback. Starting a screening sets night. |
| Library and vault | Inspect the north shelves, reveal the west stair and take it down. Once discovered, E near the vault threshold locks or unlocks the door from either side. Try the monitor and clue drawer. |
| Maker Lab and service | Start the four-second print, cancel it or reset the finished model. Read the dock guide, operate the workstation and inspect the service panel. |
| Vinyl and wine | Face the jukebox and select 1 or 2, then E to play or stop. Sit at the bar or inspect a wine rack in the cellar. |
| Garage | Use the southern pedestal to open or close the car door. At the northern one, send the car up and back. The lift requires a closed door and the pedestrian barrier stays in place. |
| Atrium and approach | Try the lower pool light, observe the koi, operate the east entry light or frame the house at the west entry marker. Q releases a fixed view. |
| Foyer and dressing area | At the coat storage or vanity, choose 1 for lagoon or 2 for terracotta. V shows the visitor. Try the linen storage, bath and shower. |
| Kitchen, living and dining | Brew coffee at the counter, open the pantry, sit at the island or turn on the fireplace. Aim above the dining table to change the pendant. |
| Spa and greenhouse | Use the steam pedestal, fill the tub, sit on the sauna bench, water the northeast planter or rest in the hammock. |
| Suites | Recline on a bed, press T to advance to the other half of the day and E to stand. Try the bedside lamps, main bedroom shade and guest storage. |
| Studio, art and bridge | Power the workstation, try the task light and alternate piano phrases, paint or clear the easel and frame the bridge from the lounge. |
| Roof | Inspect a star chart. Open the dome at the brass control northwest of the telescope. Use the instrument and Q to return. Explore all four terraces, seating and lighting controls. |

## Asset production

Blender 5.3.1 generated the original 20-model atelier.glb. From the project root run `blender --background --factory-startup --python-exit-code 1 --python scripts/atelier.py` to regenerate it. The exporter updates public/assets/manifest.json. Run `npm run inventory` after changing the catalogue or fixtures to refresh public/assets/rooms.json. This records 21 procedural fixture types and 138 room placements. The car belongs to a separate moving platform. The earlier areca and procedural architectural assets remain in place. All new visuals, screens and synthesized sounds were made locally for this project.

The GLB is shared across floors. Groups of identical pieces switch to simple geometry at 25 metres from their group centre. The same geometry provides immediate fallback if loading fails. The procedural fixtures and collision data load independently. The standalone file embeds both GLBs.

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

Use Node 22.20 or a compatible Vite 7 runtime. Run `npm ci`, then `npm run dev`. Serve the production dist folder with `npm run preview`. The complete verification sequence is below.

```sh
npm test
npm run build
npm run portable
npm run smoke
npm run slice
npm run house
npm run rooms
npm run studio
npm run director
npm run audio
npm run offline
npm run mobile
npm run licenses
npm run profile
npm run motion
```

The browser suites use installed Edge by default. The smoke suite also accepts CHANNEL=chrome. Keep test ports 4185–4197 and 4206 available. Run the profile and motion tests separately. Audio uses 4191. Offline uses the local file with networking disabled. Browser journeys apply fixed animation deltas to production callbacks and coalesce intermediate paints. They drive controls, read coordinates and capture WebGL checkpoints. The short live timing sample precedes the fixed steps. See [evidence](evidence/), [checklist](CHECKLIST.md) and [log](LOG.md).

## Implementation

- **src/world/layout.json** retains the source schematic in metres. **src/world/building.ts**, **flights.ts** and **transit.ts** generate through-slab openings, the U-shaped switchbacks, sliding bookshelf, retractable roof cover, lift cabin, landing leaves and safe door.
- **src/navigation/capsule.ts** resolves a 0.29 m radius, 1.78 m tall upright capsule against static and moving boxes. Horizontal motion is subdivided into at most 35 mm steps. Analytical floor masks cover the landing, helix, bridge and secondary stairs. **links.ts** defines the shared landings, safe gallery start and vertical routes.
- **src/navigation/route.ts** searches a 20 cm grid derived from walls, portal openings, furniture and current barriers. Sampled line-of-sight smoothing removes unnecessary turns. Cached grids invalidate after state changes. Cross-floor walking uses fixed stair links, including the hidden route for nearby western destinations once accessible. Lift use is deliberate and separate from automatic walking.
- **src/navigation/transit.ts** controls calls, boarding, interlocks, travel, access and cancellation. **src/app/play.ts**, **follow.ts** and **map.ts** manage input, obstruction-aware camera retraction, procedural gait and layered SVG floor plans. The visitor is original geometry and uses the player's capsule. All navigation components are local procedural assets with no third-party model or animation dependencies.
- **src/state/project.ts** validates and migrates saved state. The bookshelf, safe unlock, hatch, upholstery and previous interaction flags autosave at atrium.slice.v2. Camera preferences for day/night and quality use atrium.viewer.v1. Camera mode, position, route, lift location and undo history are session state. Walk mode begins at the approach. Unreadable saves remain untouched.

## Scope

The route tests cover the 26 ordinary room and deck zones, the three passenger lift stops, bridge, landings and stairs. The separate vehicle shaft remains non-walkable. Verification uses representative points and sampled clearances, not every possible click or camera angle. Map routes require reachable, supported floor space. Clicks directly on furniture or into a void can be rejected. The follow camera may retract to first person in confined spaces, while seated or aboard the lift. The visitor and furnishings are stylized. Seats and beds use eye-height transitions. Appearance is a choice of two shirt colors. Sleep switches between the two lighting presets. Painting reveals a fixed composition. The dome has an illustrative sky and a fixed zoom. The garage is a stationary-car lift demonstration. Displays, machine cycles, steam and soundscapes are synthetic. Lighting prioritizes the closest enabled fixture. Artwork and scenery are not photorealistic. Free driving, growth, robot following, unrestricted exterior roaming, a full mobile editor and AI features are outside this build.


### Original Phase 2 assets

| ID | Source | Bounds or derivation | Collision and materials |
| --- | --- | --- | --- |
| foyer.entry and living.gallery | src/interactions/doors.ts | two leaves per JSON opening, 2.48 m tall | Moving boxes, swept exclusion zone, teak, oak, glass, bronze and brass |
| lounge.sofa | src/world/slice.ts | 4.74 m wide, main seat plus chaise | Two fixed boxes, rounded procedural geometry, editable cloth |
| lounge.screen | src/assets/screen.ts | 640 × 360 generated canvas on 2.91 × 1.637 m panel | Console proxy, unlit animated texture |
| lounge.light | src/world/slice.ts | 1.84 m floor lamp | Fixed box, brass, emissive shade and warm point light |
| kitchen.fridge | src/world/slice.ts | 1.40 × 2.42 m cabinet face | Fixed cavity and hinged panel boxes, bronze and brass |

All five assemblies use original project geometry, one instance each, one detail level and local procedural materials. They have no external model dependencies or required attribution. The offline test runs the standalone file with networking disabled and sends browser keyboard events against the entrance.


