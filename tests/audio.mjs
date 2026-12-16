import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 4191, strictPort: true },
});
await server.listen();
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
try {
  const page = await browser.newPage();
  await page.route("**/audio-fixture", (r) =>
    r.fulfill({ contentType: "text/html", body: "<title>Audio test</title>" }),
  );
  await page.goto(server.resolvedUrls.local[0] + "audio-fixture");
  const samples = await page.evaluate(async () => {
    const { Soundscape } = await import("/src/assets/sound.ts");
    async function measure(distance, volume, mute) {
      const ac = new OfflineAudioContext(2, 48000, 48000);
      // Isolate the positional channel. Room tone is disabled only in this measurement.
      window.AudioContext = class {
        constructor() {
          return ac;
        }
      };
      ac.resume = async () => {};
      const sound = new Soundscape({
        state: { volume, flags: { "audio.muted": mute } },
      });
      sound.start();
      sound.bed.gain.value = 0;
      for (let j = 0; j < 10; j++)
        sound.source("test", { x: 0, y: 0, z: -distance }, 220, true);
      if (sound.count !== 1) throw Error("duplicate sources");
      const b = await ac.startRendering();
      const data = b.getChannelData(0).slice(24000);
      return Math.sqrt(data.reduce((s, n) => s + n * n, 0) / data.length);
    }
    return Promise.all(
      [
        [1, 1, false],
        [9, 1, false],
        [1, 0.5, false],
        [1, 1, true],
      ].map((a) => measure(...a)),
    );
  });
  const [near, far, half, muted] = samples;
  console.log({ near, far, half, muted });
  assert.ok(
    near > 0.001 &&
      far > 0 &&
      far < near * 0.25 &&
      Math.abs(half / near - 0.5) < 0.01 &&
      muted < 1e-6,
  );
} finally {
  await browser.close();
  await server.close();
}
