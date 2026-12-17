<div align="center">

# The Atrium House

**Three floors · A rooftop observatory · One continuous walk**

[Run locally](#run-locally) · [Tour the house](#tour-the-house) · [Design a room](#design-a-room) · [Direct a film](#direct-a-film) · [Host the app](#host-the-app)

[![The atrium pond, spiral stair and glass bridge, captured in Director mode](evidence/photo.png)](evidence/photo.png)

*An in-app photograph from the atrium gallery. Select any image to see it full size.*

</div>

## Run locally

Use Node.js 22.20, npm and a WebGL 2 browser. Clone with an account that has access to this repository.

```sh
git clone https://github.com/KRAZATEC/the-atrium-house.git
cd the-atrium-house
npm ci
npm run dev
```

Open the URL Vite prints. Choose **Walk inside**, aim at the front doors and press <kbd>E</kbd>. On a phone, tap **Slide entrance open** and drag the joystick.

[Open the full guide](GUIDE.md) · [Download the offline build](https://github.com/KRAZATEC/the-atrium-house/raw/refs/heads/main/Atrium%20House.html)

## Tour the house

Choose a stop below to reveal the route. Each screenshot comes from the running app.

| [Day](evidence/exterior.png) | [Night](evidence/night.png) | [Exploded view](evidence/exploded.png) |
|:---:|:---:|:---:|
| [![Daytime approach](evidence/exterior.png)](evidence/exterior.png) | [![Lit facade](evidence/night.png)](evidence/night.png) | [![Separated floor plates](evidence/exploded.png)](evidence/exploded.png) |

<details open>
<summary><b>01 · Ground — Follow the water to the stairs</b></summary>

Walk through the foyer to the pond. The spiral landing is on the east side, opposite the dining room. Press <kbd>C</kbd> to climb or <kbd>B</kbd> to descend. Try <kbd>V</kbd> to follow your visitor in third person.

[![Third-person exploration](evidence/third-person.png)](evidence/third-person.png)

</details>

<details>
<summary><b>B1 · Lower — Start a private screening</b></summary>

Take the stairs down. Open the map with <kbd>Tab</kbd> and select clear floor in the cinema. Start the projector at the screen, then sit in a recliner with <kbd>E</kbd>. Press <kbd>T</kbd> to pause or resume.

[![Cinema screening](evidence/screening.png)](evidence/screening.png)

</details>

<details>
<summary><b>02 · Upper — Cross the glass bridge</b></summary>

From the ground gallery, enter the passenger lift and press <kbd>3</kbd>. Walk across the bridge and look down at the pond. Press <kbd>K</kbd> on clear floor to keep a camera bookmark.

[![Upper gallery](evidence/upper.png)](evidence/upper.png)

</details>

<details>
<summary><b>R · Roof — Look through the telescope</b></summary>

In the upper Observatory Lobby, open the hatch with <kbd>E</kbd> and take the stairs with <kbd>C</kbd>. Open the dome at the brass control northwest of the telescope. Use the instrument, then press <kbd>Q</kbd> to return.

[![Telescope view](evidence/optics.png)](evidence/optics.png)

</details>

<details>
<summary><b>Secret route · Reveal the bookshelf puzzle</b></summary>

In the southwest corner of the ground-floor library, stand about a metre north of the bookshelf’s right half. Press <kbd>E</kbd> and then <kbd>C</kbd>. The hidden stair leads to the Maker Lab and unlocks the safe room off the lower north gallery.

[![The library mechanism](evidence/bookcase.png)](evidence/bookcase.png)

</details>

<details>
<summary><b>Open the pocket controls and mobile map</b></summary>

| Move | Look | Navigate | Stop |
|---|---|---|---|
| WASD or left joystick | Mouse, arrows or right thumb | Tab or Map, then select clear floor | Q cancels a route. Escape or Back returns control. |

In Dollhouse, drag to orbit and pinch to zoom. The settings icon beside Night opens quality, contrast and motion preferences.

[![Landscape exploration with touch controls](evidence/mobile-landscape.png)](evidence/mobile-landscape.png)

[Portrait map](evidence/mobile-map.png) · [Touch entrance](evidence/mobile-entry.png) · [Dollhouse](evidence/mobile-doll.png)

</details>

## Design a room

[![Design studio with furniture placement controls](evidence/studio.png)](evidence/studio.png)

Pick a room in **Design studio**. Duplicate a chair, drag it near a doorway and watch the placement check. Move it clear, choose **Apply edit**, then return in Walk mode to sit on it. Save a snapshot before changing the theme.

## Direct a film

Choose **Atmosphere & director**. Try the same viewpoint in Golden Hour and Rainy Midnight. Add a shot for each mood, choose **Fade** for the second arrival, then play the tour. Escape restores the previous framing. Export a PNG for a clean still. Tours play in the browser and do not encode video.

| [Compose the atmosphere](evidence/midnight.png) | [Arrange the shots](evidence/director.png) |
|:---:|:---:|
| [![Rainy Midnight](evidence/midnight.png)](evidence/midnight.png) | [![Director timeline](evidence/director.png)](evidence/director.png) |

## Host the app

```sh
npm run build
npm run preview
```

Upload the **contents of dist/** to an HTTP or HTTPS static host. Preserve the assets directory and third-party notices. Subfolder deployments need a trailing slash. Saves live in browser storage. Export design and director JSON separately before changing hosts.

<details>
<summary><b>Developer map · Find the code behind each mode</b></summary>

| System | Start here |
|---|---|
| Floor generation | [Layout v2](src/world/layout.json) → [Structure](src/world/structure.ts) → [Building](src/world/building.ts) |
| Movement | [Walk](src/app/play.ts) · [Collision](src/navigation/capsule.ts) · [Routing](src/navigation/route.ts) |
| Room editing | [Editor](src/editor/) · [Asset manifest](public/assets/manifest.json) |
| Photography | [Climate](src/environment/climate.ts) · [Director](src/camera/director.ts) |
| Rendering | [Main loop](src/app/main.ts) · [Lighting](src/app/render.ts) · [Plant visibility](src/app/instances.ts) |

</details>

<details>
<summary><b>Performance lab · Compare the approved and optimized builds</b></summary>

Moving camera, 1920 × 1080 Medium, Intel UHD Graphics, headless Edge. Two runs per build, 240 measured frames per view. **The 60 FPS goal remains open.**

| View | Approved FPS | Optimized FPS |
|---|---:|---:|
| Exterior | 23.8 | 31.2 |
| Atrium | 16.0 | 22.4 |
| Entrance | 20.5 | 26.8 |

[Compare the original atrium](evidence/before-atrium.png) · [Inspect the optimized frame](evidence/after-atrium.png) · [Read the measurements](PERFORMANCE.md)

Run `npm test` for unit tests. After building, run `npm run profile` and `npm run motion` separately with Edge installed. See the [full test sequence](GUIDE.md#build-and-tests) for browser workflows.

</details>

[Back to top](#the-atrium-house) · [User guide](GUIDE.md) · [Development log](LOG.md) · [Asset notices](public/THIRD-PARTY.txt)

