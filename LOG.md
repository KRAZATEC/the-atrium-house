# Development log
## Intake
Empty workspace on Node 22.20. Layout v2 takes precedence over the render board. Room extents are zones. Treat facade reveals separately from room boundaries. Road lies outside the lot by design. No changes to the supplied files.
## Data checkpoint
Offline clean install from npm cache passed. Nine tests and production build passed. The unlocked graph reaches 29 ordinary zones. Blender 5.3.1 exported an original palm with five material slots.

## Generate and ray-test four structural levels
Build and 13 tests passed. Mesh ray tests cover portal centres and lateral samples, glazed gaps, slab radii, glass bridge and tread tops. Ramps use untransformed level elevations. Reserves remain inactive.

## Build planted site, roof garden and instanced asset loader
Type check, production build and 13 tests passed. Browser loading and fallback still require verification.

## Verify interactive viewer in Edge
13 tests and browser workflow passed including malformed GLB fallback. Screenshots revealed white palm materials, obvious wood repetition and compressed mobile labels. Standard view 140 calls and 318k triangles in headless Edge. Vite warns about main bundle size.

## Phase 1 review build
- Fixed white GLB leaves with explicit material-slot colours, wrapped the procedural grain at tile boundaries and improved mobile labels. Reduced the number of glass rail posts and tessellation of short stair sectors. Adjusted wall junctions and added tests for landing continuity, vehicle access and vertical endpoints.
- The local JSON and supplied Layout v2 have identical SHA-256 hashes. Clean npm install from cached packages, TypeScript, Vite build, portable build and all 16 automated tests passed. Vite reports a 685 kB main bundle, about 179 kB gzip.
- Headless Edge 159.0.4402.55 passed the production smoke workflow with no console errors. Tested orbit, camera bookmarks, all floor masks, display offset restoration, lighting persistence, quality switching, zoom buttons, Escape, a 390 × 844 viewport, malformed GLB fallback and direct file loading with ground isolation. The final offline package includes license notices appended after the identical HTML.
- Renderer counters at 1360 × 850 were 140 calls / ~290k triangles exterior, 119 / ~285k atrium, 30 / ~28k isolated ground dollhouse and 121 / ~137k exploded. These are render counters only. No performance target was verified.
- Review screenshots in evidence/. Physical touch input, browser coverage outside Edge, sustained hardware performance, exact headroom and collision traversal remain untested. Graph access assumes unlocked doors and reserved vertical links. Stop here pending approval.

## Phase 2 • movement and action foundations
Continued from ab299b5 in a local clone. Early test attempts raced the dependency copy. After installation the capsule correctly blocked an invalid route through a planter. Moved test waypoints into the aisle. All 22 tests and strict build passed, including continuous ground-to-upper ascent/descent and cancel/undo. Interior modules await integration and browser verification.

## Phase 2 • integrated walkthrough
- Added a first-person controller with mouse capture, drag fallback, arrow-key look, an east landing prompt and cancellable animation sessions. Parking panels were replaced at the two interactive doors. The four sample areas use original procedural furnishings, warm local lights, a moving screen and editable upholstery.
- Moved the refrigerator one cabinet bay east after an initial route revealed a tight standing area. Adjusted the living-room approach around the sofa. Fixed guided motion dropping unused distance at each sub-waypoint, which had delayed arrival at low frame rates.
- 23 tests passed including vertical ray samples against generated meshes, capsule and collision checks, cancellation, state migration and invalid-save protection. TypeScript and Vite built with a 705 kB minified main chunk advisory. The Edge slice run reached Y 3.30, descended to Y 0, completed both door types and all sample interactions and verified the local save after reload. A 14-frame sample at 1120 × 700 had a 33.8 ms median and 74.6 ms maximum. No claim of 60 FPS or physical-device validation.

## Phase 2 • handoff
- Portable HTML build, production smoke and offline keyboard workflow passed in headless Edge 159.0.4402.55 without console errors. The closed entrance stopped forward travel at Z 23.313. After opening it, the same input reached Grand Foyer. Escape restored overview. Smoke verified camera controls, floor masks, lighting, quality, mobile viewport layout and asset fallback.
- Used the approved lockfile and locally available Phase 1 dependencies. Layout v2 remains unchanged. No whole-house navigation, simulated appliances beyond door state, weather, mobile walking or Phase 3 features. Awaiting approval.
Final archive audit found Windows Git checkout line-ending conversion in layout.json. Confirmed the text matched after line-ending normalization. Restored original bytes and disabled Git conversion for this file.

## Phase 3 • structural routes
Started from b5f5ea0. Baseline 23 tests and build passed. Added aligned stair and lift shaft cutouts, dual helix support, roof collision and two switchback flights. The obsolete ground-floor lower-flight rejection test now checks the lower terminus. All 26 tests and build passed before access gates were attached.

## Phase 3 • navigation and transport
Verified 26 pedestrian zones plus the three lift stops. First ride test found the ground approach obstructed by an east planter. Moved planting away from the portal and shared its positions between rendering and collision. All 29 tests and the strict build passed. New tests include lift calls, cancellation, all six direct rides, locked and unlocked endpoints, and walking round trips.

## Phase 3 • cameras and waypoint walking
The first regression caught a helix pacing change. Restored 1.65 m/s for assisted stair use, separate from level routes. Fixed the browser harness to dispatch a complete click and advance a frame before reading its result. Production Edge passed world picking, map navigation, cancellation, bookshelf and safe access, lift and roof routes in third person, including a return to the foyer. The earlier vertical slice passed again. Five additional tests passed for structural headroom, camera retraction, invalid destinations and spawn positions.

## Phase 3 • handoff
Final TypeScript build, portable build, 34 automated tests and the smoke, slice, house and offline Edge suites passed. The whole-house run checked the third-person view, a rejected void click, secret route, passenger ride, roof and foyer return, then reloaded to check persistence. Reviewed the foyer and expanded map captures. The route suite moved the collision controller to representative destinations and back across 26 pedestrian zones with furniture, and tested all six directed rides. The vehicle shaft stays closed to pedestrians. Layout v2 matches the original SHA-256.

The map shows obstacles and closed portals. The camera can retract to eye level in tight spaces. The visitor is procedural and several rooms are still schematic. Desktop software WebGL and a narrow viewport were exercised. Physical mobile devices, sustained GPU performance and arbitrary click coordinates remain unverified. Vite warns about the 728 kB main chunk before gzip. Await Phase 3 approval.
## Phase 4 • approved from cbba670
C4-01 • Blender 5.3.1 exported 20 original meshes. The build and 35 tests passed including GLB checksums, bounds, vertex colours, anchors and rejected-load proxies.
C4-02 through C4-04 • Furnished rooms, shared seat and appliance sessions, vehicle shaft, retracting dome, interlocked access, synthetic room and spatial audio. Greenhouse planters obstructed the entrance and the eight dining chairs masked the table target. Relocated the planters and used the pendant as the overhead control. TypeScript build and 37 tests passed including focus, cancel, commit and physical approach for each catalogue action.

## Phase 4 • room review and C4-05
The final catalogue has 138 placements, 103 new action targets and 21 procedural fixture types in addition to 20 Blender meshes. A separate moving platform carries the EV. Tested walking to a clear focus point, selection among catalogue targets, cancellation and commit for each new action. These tests use the navigation controller and shared sessions with stub render callbacks. They complement browser tests of selected workflows. Added an explicit vault latch and checked locking and reopening from inside. Repositioned perimeter palms after a bedroom capture showed clipping. Added textiles, lighting, greenhouse trellis, hammock, coat controls, service details and two record choices. Inspected captures after revision.

The production preview ran on Edge 159.0.4402.55 with software WebGL. Smoke, vertical slice, house and physical-key offline tests passed. The room journey verified brewing, projection, mute, volume, record selection, source count, vehicle interlock, rest and day change, dome, zoom, save reload and a deliberately malformed GLB fallback. Offline audio rendering measured RMS 0.016 at 1 m and 0.001455 at 9 m. Half volume measured 0.008 and muted produced zero. The audio test required running Vite with local filesystem access because sandbox dependency discovery failed. No microphone or external media is used.

The entrance timing sample at 1120 × 700, medium quality, was 58.3 ms median over 14 frames in headless software rendering, 330 calls and 411k triangles. Atrium overview reported 239 calls and 442k triangles. These short measurements are unsuitable for sustained frame-rate claims. Physical mobile, GPU memory usage and other hardware were not verified. Vite flags the main minified bundle over 500 kB. The 2.49 MB furniture library is fetched once with immediate geometry fallback or embedded in the offline file. See README for simulation and visual limits.
Final optical pass replaced a flat disc with a shaded, ringed target and star field. Rechecked the production build, portable build, 37 tests, room workflow including fallback and offline physical keyboard workflow with an explicit check for 20 loaded models. Reviewed the updated bedroom, greenhouse and telescope captures. Layout v2 preserved. Phase 4 awaits approval.

## Phase 5 • design studio
Started from 4b7543c. Added a separate typed design document and room editor. Corrected underscore validation for legacy room IDs and resolved a duplicate status label detected by Edge. All 40 tests passed. Browser workflow verified stair rejection, placement, rotation, material and variant changes, duplicate, remove, undo, redo, theme, snapshot restore, malformed input preservation, JSON round trip and collision and sitting on the new chair after reload.

## Phase 5 • hosting and regression
Relative production asset URLs allow the app to run under /house/ and at the site root. Verified the editor workflow on /house/ including pointer drag, rejection, cancellation, commit, undo and redo, color, scene, JSON round trip, reload, physical blocker and seating. Verified all nine web archive entries against dist. The local preview returned the application and both GLBs byte for byte. Layout v2 is unchanged.

40 tests passed. Edge passed overview smoke, vertical slice, whole house, room interactions, studio, audio and offline checks during this phase. The final asset path and LOD pass was covered by the studio, walk, room, house and offline runs. Vite warned about the 789 kB main bundle before compression. The editor targets desktop. Placement uses conservative box clearance and protected zones. Testing covers representative edits and routes, not all possible furnishing combinations. Snapshots and design JSON contain the editable furniture and design lighting. Gameplay saves remain local and separate. Scene files support version 1 design migration. No external deployment was performed.
Phase 6 began at 9a8f2af. Verified shot path sampling, shortest turns, registry conflicts and timeline schemas. Build and 43 tests passed.

## Phase 6 • atmosphere and director
Phase 5 was approved. Added five scene presets, manual time and weather, sky and light changes, rain and water effects, spatial ambience, discovery and a panel sharing the existing interaction registry. The versioned director file holds scenes, bookmarks and a timed shot list. Playback checks occupied viewpoints and samples glides at 2.5 cm or less. Across floors or blocked paths the director fades. Escape restores the previous framing and mix. Returning from a photo clears local room effects.

Build and 44 tests passed. The first overview load timed out during concurrent Edge runs. The rerun passed, including model fallback and mobile width. Edge also passed director, audio, house, offline, rooms, slice and studio workflows. Director testing under /house/ covered PNG download, scene switches, interrupted and completed tours, malformed and blocked import rejection, round trip, walking discovery, bookmarking and reload. Verified all nine web archive entries and local HTTP responses against dist. Layout v2 is unchanged.

Limits include manual time, visual weather, desktop-focused input and still PNG export. This is a browser tour, without video encoding. Tests used Edge and software rendering, with no hardware frame-rate certification or public deployment. The Vite main chunk is 806 kB minified, 224 kB gzipped, above the default advisory threshold.

## Phase 7 • mobile
Phase 6 approved at 210841f. Clean install used the registry after an offline cache miss. Initial typecheck and 44 unit tests passed. The browser exposed a map initialization ordering bug. Moved creation before touch binding and rebuilt. Edge passed pinch zoom, opening the entrance, simultaneous joystick and pan, pointer cancellation, camera, map, resize, bookmark and exit. License checks passed. Initial profile measured 58, 89 and 86 ms per frame on Medium at 1080p. The initial size assertion compared a 1.5 MB transfer allowance with the expanded 3.71 MB tree. Separate compressed and installed size accounting is needed.

## Phase 7 • release verification
Medium and Low now draw double-sided glass, bridge and water in one pass. Medium uses a 1024 shadow map. Low on touch skips MSAA. Medium atrium dropped from 252 calls to 236. A short live Edge profile on Intel UHD reported 52, 71 and 97 ms average intervals at 1080p Medium, missing the 16.7 ms target. The emulated Low viewport averaged 11, 15 and 14 ms. This does not certify a physical phone. See RELEASE.md and evidence/profile.json for methodology, startup, limitations, size and rendering budgets. Size and draw limits passed.

All 44 unit tests passed. Edge workflows passed for overview, vertical slice, house, rooms, design studio, director, audio, offline and mobile. The expanded map test first waited for a collapsed element to be visible. Corrected the assertion to check collapse, restored joystick, arrival and movement after rotation. No uncaught errors in final checked journeys. The asset check verified 21 records, two model hashes and both runtime MIT licenses. A separate npm ci install reproduced all nine web files byte for byte. Web ZIP and HTTP preview matched dist. Layout v2 unchanged. No deployment performed. Waiting for Phase 7 approval.

## Post-approval performance work
Started from c78b7e2. Added an instrumented motion test and fixed-view image comparison. A separate depth pass slowed the first experiment, so it was removed. Fixed initial visibility of debug markers. Kept the full resolution, original LOD distances, MSAA, shadow resolution and PBR controls. Geometry submission dropped in the three fixed views. Build and 45 unit tests passed. Paired FPS improved but varied substantially, and the desktop 60 FPS goal remains unmet. See PERFORMANCE.md.

## Performance review release
Verified 45 tests and all Edge journeys for overview, touch, vertical slice, whole house, room interactions, studio, director, offline and audio. During concurrent testing the overview suite timed out at the malformed palm reload. The unchanged suite passed in isolation. License check passed. Profile and motion benchmarks completed. Production ZIP and local HTTP responses match all nine dist files. The main chunk exceeds Vite’s default size advisory. No deployment or quality downgrade. 60 FPS on the test laptop is still open. Approval pending.
