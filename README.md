# The Atrium House · Phase 1

Open **Atrium House.html** in a WebGL 2 browser for a self-contained review. The architecture is a metre-scale schematic for a virtual environment. The standalone version embeds the app and the Blender palm. It makes no remote asset requests.

## Development

Use Node 22.20 or a compatible Vite 7 runtime. From the repository root run the following commands.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Stop the server with Ctrl+C. Rebuild both versions before the browser checks.

```sh
npm test
npm run build
npm run portable
npm run smoke
```

The normal production output in dist/ needs HTTP serving. Use `npm run preview` locally. The smoke test starts its own production preview on 127.0.0.1 port 4185. It uses installed Edge by default. Set CHANNEL to chrome to use installed Chrome. The test writes PNGs to evidence/. The portable HTML is generated, so edit src/ and rebuild.

## Review sequence

1. Drag to orbit, right-drag to pan and scroll to zoom. Touch uses one finger for rotation and two for pan/zoom. Use the bottom fit icon to reframe. Escape resets the camera, selection and inspection tools.
2. Select **Atrium** to view the planted pond, helix and bridge from just inside the gallery at 1.62 m. This is a camera bookmark. Orbit can pass through walls.
3. Choose **Dollhouse**, a level and **Plan**. The exterior is hidden and internal walls shortened for inspection. Plan uses a nearly vertical perspective camera. **Inspect** overlays zone IDs, bounds, protected footprints, portals and a schematic graph. Expand the list for opening widths and vertical connections. Isolate a floor to avoid label overlap.
4. **Exploded** adds 6 m per level interval to display transforms. **Exterior** restores the site and full shell. Mode changes reset isolation. The roof switch toggles the rooftop in a combined view. The roof level button isolates just that level.
5. Day/night and render quality persist in local storage if available. Low caps pixel ratio at 0.8 and disables shadows. Medium and High cap at 1.4 and 2 respectively. Rendering is on demand. No account or cloud service is involved.

## Sources and systems

| File | Role |
| --- | --- |
| src/world/layout.json | Supplied Layout v2, X east, Z south, Y up |
| src/world/plan.ts | Runtime schema, geometry constraints and unlocked graph |
| src/world/structure.ts | Derived room polygons, edges, glazing, reserves and tread stations |
| src/world/building.ts and mesh.ts | Slab extrusion, stair ramps, wall proxies, bridge, basins, guards, pavilion and material batching |
| src/world/site.ts | Site circulation, planting, instancing and fallback |
| src/assets/materials.ts | Procedural texture maps and PBR slots |
| src/diagnostics/overlay.ts | Debug lines, markers and room labels |
| src/app/ | Scene, lighting, quality, camera masks, preferences and responsive controls |
| tests/ | Invalid layout fixtures, ray tests, browser checks |
| scripts/ | Blender authoring source and offline packaging |

The floor plan and site images guide the interpretation of the JSON. The concept board guides finish choices. The model assumes 240 mm slabs, parked sliding leaves, generated façade windows and a fixed glazed skylight. The room zoning margin is separate from the 200 mm outer wall. The foyer portal at Z 22.6 aligns through the south shell at Z 23. The east opening at X 37 serves the reserved shaft. The 2.2 m gallery dimension is nominal before wall faces and fittings.

### Asset convention

Original geometry and textures are procedural. The palm is an original GLB created in Blender 5.3.1. Regenerate from the project root with `blender --background --factory-startup --python scripts/palm.py`. Update public/assets/manifest.json after changes. Each entry records ID, category, author, local source or licensed URL, attribution, license, SHA-256, XYZ bounds in metres, material names, collision primitives, LODs, visibility budget and fallback. The loader maps exported material slots to a local palette and instances the shared geometry. A failed decode substitutes procedural planting. Runtime packages are pinned in package-lock.json.

## Limits and approval gate

- Intended graph reachability assumes unlocked access. Lines indicate adjacency and can cross obstacles. Orange footprints indicate protected or reserved space. Ramps and wall proxies are inputs for later collision work. No swept capsule, headroom certification, pathfinding or fall prevention has been tested.
- The lift shafts, hidden stairs and roof stair/hatch are static reservations. Sliding panels, vehicle openings, dome, water and planting have no operational simulation. The lower basin and supported ground pond are separate meshes.
- The material study uses procedural surfaces, approximate alpha glazing, simple shadows and studio environment lighting. Final photorealism, furniture, AI, animation and simulation remain outside Phase 1. Transparent surfaces can show sorting artifacts. No hardware FPS or touch-device claims.
- Only viewer preferences are saved. Project editing and save migrations are deferred. The main bundle exceeds Vite's default 500 kB advisory. The GLB loader is split from the main web build.
- After review, Phase 2 should first validate capsule clearance, rail blocking, landing continuity under movement and one complete stair traversal. Then test foyer–atrium–living–kitchen interactions and one undoable, persistent edit. No Phase 2 work has begun.

See [checklist](CHECKLIST.md), [development log](LOG.md) and [verification images](evidence/).
