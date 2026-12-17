# Phase 7 release report

These measurements describe the approved baseline. See [the current performance report](PERFORMANCE.md) for the optimization build.

## What was measured

Local Vite production preview in headless Edge 159.0.4402.55 on Windows 10.0.26300. Intel Core i5-1235U, 12 logical processors, 8 GiB RAM. WebGL reported Intel UHD Graphics through ANGLE Direct3D 11. The touch viewport used that same GPU. The launch flag allows SwiftShader fallback. The renderer actually reported Intel hardware.

Run `npm run profile` after building, with no other browser suites active. Each view uses three warm-up frames and twelve samples. Exterior and Atrium use paired opposite zoom actions to redraw the same framing. Walk samples the camera at the entrance during live simulation. Measurements count browser time between rendered frames including input processing. The 95th percentile in a twelve-sample set is the slowest sample. This short test detects stalls but cannot establish sustained frame rate. The [raw report](evidence/before-profile.json) records individual samples, GLB request timing, render buffers and resource counts.

| View | Mean ms | p95 ms | Draw calls | Triangles | Geometries | Textures |
|---|---:|---:|---:|---:|---:|---:|
| Medium exterior | 52 | 68 | 345 | 338,950 | 335 | 20 |
| Medium atrium | 71 | 111 | 236 | 447,540 | 353 | 20 |
| Medium walk | 97 | 436 | 324 | 455,622 | 353 | 20 |
| Low touch exterior | 11 | 13 | 345 | 338,950 | 335 | 19 |
| Low touch atrium | 15 | 72 | 177 | 349,720 | 347 | 19 |
| Low touch walk | 14 | 24 | 234 | 365,478 | 347 | 19 |

**Desktop Medium missed the 60 fps target** of 16.7 ms at 1920 × 1080. Use Low on integrated graphics. The emulated 390 × 844 touch viewport used a 312 × 675 drawing buffer. Its average intervals were below the 33.3 ms goal, with a 72 ms atrium stall. Physical mobile performance remains unverified. The browser did not expose total GPU memory. Geometry and texture counts represent allocated resources, not VRAM bytes.

## Delivery and budgets

- Release size was 3,714,914 bytes unpacked and 638,835 bytes summing gzip estimates per file. Engineering checks cap these at 4 MB and 1.5 MB. Real transfer size depends on host compression. The largest main chunk is 812 kB minified, about 226 kB gzip, above Vite's default advisory threshold.
- The profile checks for up to 600 draw calls and 600,000 triangles per measured view. These are regression limits chosen for this release. The timing targets above remain separate.
- Both binary model requests start asynchronously at startup. The local desktop run requested them around 11.53 s after navigation and both finished by 11.62 s. The test detected loaded plant and furniture markers at 13.43 s on desktop and 10.72 s in touch emulation. These timings include startup and browser work. The test host served uncompressed GLBs. Missing model data uses procedural fallbacks. The shared model pack is loaded as a whole. Per-room network streaming remains outstanding.
- Low omits shadow maps and caps pixel ratio at 0.8. Medium uses a 1024 shadow map and a 1.4 cap. High uses 2048 and a 2.0 cap. Low and Medium use single-pass transparent surfaces for glass, bridge decking and water. Touch devices start without multisample antialiasing. The still overview redraws on demand except for active media and weather.
- The measured Medium walk interval included one 436 ms stall. Before shipping to a wider audience, repeat on target desktop and phone hardware, measure sustained movement and cold startup, and examine GPU shading and shader compilation costs.

## Asset and dependency audit

The web directory contains the project entry point, compiled app, two original Blender GLBs, JSON inventory files and runtime license notices. [THIRD-PARTY.txt](public/THIRD-PARTY.txt) includes the MIT texts for Three.js 0.180.0 and Zod 3.25.76. Keep that file in the distribution. The license check matches installed library versions and license texts, validates the two model hashes and 21 records against [the manifest](public/assets/manifest.json), checks generator paths and rejects unknown public assets. The remaining generated geometry, procedural textures and sounds are project code. Build tools are locked in package-lock.json and are excluded from the web package. This is an inventory and attribution check.

## Extension points

1. Keep plan dimensions and IDs in src/world/layout.json. Add spatial rules to the derived plan and capsule validators, including route and obstruction tests.
2. Register new props in the catalogue, update the generator and manifest, then supply collision bounds, interaction anchors and fallback geometry. Re-run licenses, inventory checks and route tests.
3. Route new input through the walk command handler and session registry. Keep pointer lifecycle in src/app/touch.ts and movement integration in src/app/play.ts. Provide keyboard and touch affordances for each new action.
4. Version and migrate persisted documents before changing a schema. Validate imports before replacing any local data. Re-run the fixed-view profiles and screenshot journeys for changes to geometry, lighting or camera behavior.

## Boundaries

This is a hostable static web application. No public deployment, full mobile editing, multiplayer, generative AI or vehicle driving is included. Testing covers Edge on Windows and simulated touch input. Safari, Firefox, Android and iOS devices, screen readers and thermal endurance have not been validated. This release does not claim accessibility conformance.

