import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { cpus, release, totalmem } from "node:os";
import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
const s = await preview({
  preview: { host: "127.0.0.1", port: 4197, strictPort: true },
});
const b = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
let gzipBytes = 0;
const bytes = readdirSync("dist", { recursive: true }).reduce((n, file) => {
  const st = statSync("dist/" + file);
  if (st.isFile()) gzipBytes += gzipSync(readFileSync("dist/" + file)).length;
  return n + (st.isFile() ? st.size : 0);
}, 0);
const report = {
  edge: b.version(),
  cpu: cpus()[0].model,
  logical: cpus().length,
  ramGiB: Math.round(totalmem() / 2 ** 30),
  os: process.platform + " " + release(),
  bytes,
  gzipBytes,
  profiles: [],
};
try {
  for (const touch of [false, true]) {
    const viewport = touch
      ? { width: 390, height: 844 }
      : { width: 1920, height: 1080 };
    const p = await b.newPage({
      viewport,
      hasTouch: touch,
      isMobile: touch,
      deviceScaleFactor: touch ? 2 : 1,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.setDefaultTimeout(120000);
    await p.goto(s.resolvedUrls.local[0]);
    await p.waitForSelector(
      'body[data-kit="20"] canvas[data-plants="areca"][data-frame]',
    );
    const data = await p.evaluate(() => {
      const canvas = document.querySelector("canvas"),
        gl = canvas.getContext("webgl2"),
        ext = gl.getExtension("WEBGL_debug_renderer_info");
      return {
        gpu: ext
          ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
          : gl.getParameter(gl.RENDERER),
        tier: canvas.dataset.tier,
        buffer: [canvas.width, canvas.height],
        readyMs: Math.round(performance.now()),
        assets: performance
          .getEntriesByType("resource")
          .filter((r) => r.name.includes(".glb"))
          .map((r) => [
            r.name.split("/").pop(),
            Math.round(r.startTime),
            Math.round(r.responseEnd),
            r.transferSize,
          ]),
      };
    });
    const results = [];
    for (const id of ["exterior", "atrium", "walk"]) {
      const result = await p.evaluate(async (id) => {
        const c = document.querySelector("canvas"),
          frame = () => new Promise(requestAnimationFrame);
        document.getElementById(id).click();
        const times = [];
        let last = performance.now(),
          prev = c.dataset.frame;
        for (let i = 0; i < 15; i++) {
          if (id !== "walk") {
            document.querySelector("#plus").click();
            document.querySelector("#minus").click();
          }
          do {
            await frame();
          } while (c.dataset.frame === prev);
          prev = c.dataset.frame;
          const now = performance.now();
          if (i >= 3) times.push(now - last);
          last = now;
        }
        const [calls, triangles, geometries, textures] = c.dataset.cost
          .split(",")
          .map(Number);
        const sorted = times.slice().sort((a, b) => a - b);
        return {
          id,
          calls,
          triangles,
          geometries,
          textures,
          ms: times.map(Math.round),
          meanMs: Math.round(times.reduce((a, b) => a + b) / times.length),
          p95Ms: Math.round(sorted[Math.ceil(0.95 * times.length) - 1]),
        };
      }, id);
      results.push(result);
      console.log(
        data.tier,
        result.id,
        result.meanMs,
        result.calls,
        result.triangles,
      );
    }
    report.profiles.push({ touch, viewport, ...data, results });
    assert.deepEqual(errors, []);
    await p.close();
  }
  writeFileSync("evidence/profile.json", JSON.stringify(report, null, 2));
  assert.ok(bytes < 4000000);
  assert.ok(gzipBytes < 1500000);
  for (const p of report.profiles)
    for (const r of p.results)
      assert.ok(r.calls <= 600 && r.triangles <= 600000);
} finally {
  await b.close();
  s.httpServer.closeAllConnections();
  s.httpServer.close();
}
