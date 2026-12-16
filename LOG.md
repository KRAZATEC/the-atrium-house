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
