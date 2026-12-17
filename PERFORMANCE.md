# 1080p Medium performance review

**60 FPS was not reached on the tested Intel UHD laptop.** The optimized web app renders at the same full resolution. The budget for 60 FPS is 16.67 ms per frame. The fastest moving view in either optimized run averaged 27.70 ms. There is no dynamic downscaling, frame interpolation, forced Low setting or reduction in shadow map size, lighting range, model detail or texture quality.

## Paired results

Two pairs used opposite run orders. Combined FPS divides 240 frames by the sum of the two measured durations per build and view. The optimized build was faster on mean time in both pairs for every view. Slow frames remain an issue. On the second run the atrium p95 increased from 57.2 to 67.9 ms.

| View | Approved combined FPS | Optimized combined FPS | Gain |
|---|---:|---:|---:|
| Exterior | 23.8 | 31.2 | 31% |
| Atrium | 16.0 | 22.4 | 40% |
| Entrance walk | 20.5 | 26.8 | 31% |

The reverse-order repeat ran [optimized](evidence/after-repeat.json) first, then [approved](evidence/before-repeat.json). Exterior, atrium and entrance measured 36.1, 27.8 and 30.4 FPS optimized versus 33.7, 21.1 and 22.8 approved. The fixed-view images below come from the first pair. The comparison is specific to these views, system and test sessions.

## Moving camera • first pair

Tested on Windows 10.0.26300, i5-1235U, 8 GiB RAM, Intel UHD Graphics via ANGLE D3D11, headless Edge 159.0.4402.55. The benchmark verifies Medium, MSAA and a 1920 × 1080 WebGL buffer. It waits for both models, uses a 24-frame warm-up per view and counts 120 rendered frame intervals. The exterior and atrium use repeated horizontal orbit steps. Walk rotates the first-person camera at the entrance with the same sequence of held arrow keys. Its angular travel is time based, so the images during movement can differ. This measures browser frame delivery, not isolated GPU execution time.

| View | Approved FPS | Current FPS | Approved mean ms | Current mean ms | Approved p95 ms | Current p95 ms |
|---|---:|---:|---:|---:|---:|---:|
| Exterior | 18.4 | 27.5 | 54.24 | 36.39 | 99.9 | 64.1 |
| Atrium | 12.9 | 18.7 | 77.32 | 53.36 | 108.5 | 97.1 |
| Walk | 18.6 | 23.9 | 53.70 | 41.75 | 89.1 | 65.4 |

The paired runs used [approved script BAaOkKab](evidence/before-motion.json) followed by [optimized script C6ktYoDz](evidence/after-motion.json) with the same runner. Timing was variable. An earlier 120-frame baseline measured 30.9, 24.1 and 24.9 FPS. Those values exceeded the first optimized run. Workload and device state affect absolute frame times. No claim is made for other devices or sustained performance. Test Low separately if needed.

## Rendering work and original benchmark

The original profile uses 12 samples after three warm-up frames and includes switching into Walk. Short measurements are sensitive to stalls. [Original Phase 7 profile](evidence/before-profile.json) and [current profile](evidence/profile.json) include startup, texture and resource counts.

| Medium | Calls before → after | Triangles before → after | Mean ms before → after | p95 ms before → after |
|---|---:|---:|---:|---:|
| Exterior | 345 → 313 | 338,950 → 338,950 | 52 → 35 | 68 → 61 |
| Atrium | 236 → 228 | 447,540 → 386,788 | 71 → 72 | 111 → 209 |
| Walk | 324 → 292 | 455,622 → 417,754 | 97 → 65 | 436 → 297 |

Emulated Low touch means were 15, 13 and 10 ms. Same GPU, 390 × 844 viewport, 312 × 675 buffer. This is not a physical phone test. Model readiness was observed at 21.56 seconds on desktop and 18.29 seconds in touch emulation, slower than the original 13.43 and 10.72 seconds. Vite still warns about the main chunk, approximately 815 kB minified and 228 kB gzipped. Full package size is 3,717,759 bytes before compression. Per-file gzip estimate totals 640,233 bytes.

## Image checks

Matched 1080p shots used identical camera placement and a fixed water texture phase. The test compares RGB values for all 2,073,600 pixels before motion. Exterior mean absolute channel change was 0.0244 on a 0–255 scale, with 2,515 pixels (0.121%) changing by over eight levels on any channel. Atrium mean was 0.00172 with 139 such pixels (0.0067%). The frames are visually similar and not bit-identical. Render order can affect coincident surfaces and edge samples. These checks cannot rule out differences at every angle or in every lighting preset.

- Exterior [before](evidence/before-exterior.png) and [after](evidence/after-exterior.png)
- Atrium [before](evidence/before-atrium.png) and [after](evidence/after-atrium.png)

## Engineering changes

- Keep indexed primitive vertices, combine door components per material and preserve the original hinge transform, UVs and collider bounds.
- Submit nearby opaque architecture early, draw the sky after opaque surfaces and use back-face culling for closed architectural batches. Cutaway and editing use double-sided materials. Shadows retain both sides.
- Skip zero-contribution point light calculations and unlit directional shadow lookups on standard project surfaces. The shader hook depends on Three r180. Recheck it when upgrading.
- Filter static plant instances against the camera frustum. Restore all source transforms for shadow updates. Tests cover edge intersections, reordering and restoration.
- Avoid updating hidden debug labels and recreating unchanged HUD text. An additional depth prepass was benchmarked and removed because it increased render time.

## Reproduce

Run the README verification commands in order, with performance runs isolated from other tests. Use `npm run motion` after building. To recreate the baseline on Windows, extract the approved Phase 7 Web ZIP to a separate directory, set `$env:MOTION_DIST` to its absolute directory path and run `npm run motion -- --baseline`. Then clear the override with `$env:MOTION_DIST = $null` and run `npm run motion`. These commands replace their respective evidence files. Use the same machine, power mode, browser and display settings. The test reports the FPS shortfall without using it as a functional pass criterion.

