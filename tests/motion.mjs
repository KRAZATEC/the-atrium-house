import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { PNG } from "../node_modules/playwright-core/lib/utilsBundle.js";
const baseline = process.argv.includes("--baseline");
const prefix = baseline ? "before" : "after";
const samples = Number(process.env.FRAMES || 120);
const server = await preview({
  build: { outDir: process.env.MOTION_DIST || "dist" },
  preview: { host: "127.0.0.1", port: 4206, strictPort: true },
});
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector(
    'body[data-kit="20"] canvas[data-tier="medium"][data-plants="areca"]',
  );
  const script = await page.locator("script[src]").first().getAttribute("src");
  console.log(script);
  const platform = await page.evaluate(() => {
    const c = document.querySelector("canvas"),
      gl = c.getContext("webgl2"),
      ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      size: [c.width, c.height],
      gpu: ext
        ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER),
      msaa: gl.getContextAttributes().antialias,
    };
  });
  assert.deepEqual(platform.size, [1920, 1080]);
  assert.ok(platform.msaa);
  const report = { script, ...platform, edge: browser.version(), results: [] };
  console.log(platform);
  for (const view of ["exterior", "atrium", "walk"]) {
    await page.locator("#" + view).click();
    await page.waitForTimeout(1200);
    const diff = {};
    if (view !== "walk") {
      // Freeze the water texture phase only for matched reference images.
      await page.evaluate(async () => {
        const original = performance.now.bind(performance);
        performance.now = () => 1000;
        document.querySelector("#plus").click();
        document.querySelector("#minus").click();
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        performance.now = original;
      });
      const path = "evidence/" + prefix + "-" + view + ".png";
      const snap = await page.screenshot({ path });
      const ref = "evidence/before-" + view + ".png";
      if (!baseline && existsSync(ref)) {
        const a = PNG.sync.read(readFileSync(ref)).data,
          b = PNG.sync.read(snap).data;
        let sum = 0,
          bad = 0;
        for (let i = 0; i < b.length; i += 4) {
          let max = 0;
          for (let j = 0; j < 3; j++) {
            const d = Math.abs(a[i + j] - b[i + j]);
            sum += d;
            max = Math.max(d, max);
          }
          if (max > 8) bad++;
        }
        diff.meanAbsoluteRGB = sum / (a.length * 0.75);
        diff.pixelsOver8 = bad;
      }
    }
    const data = await page.evaluate(
      async ({ view, samples }) => {
        const c = document.querySelector("canvas");
        const frame = () => new Promise(requestAnimationFrame);
        const key = (code, down = true) =>
          window.dispatchEvent(
            new KeyboardEvent(down ? "keydown" : "keyup", {
              code,
              key: code,
              bubbles: true,
            }),
          );
        const walk = view === "walk",
          intervals = [],
          busy = [],
          poses = new Set();
        let last = 0,
          prev = c.dataset.frame,
          n = 0;
        for (let i = 0; i < samples + 24; i++) {
          if (walk) {
            if (i % 12 === 0) {
              key("ArrowRight", false);
              key("ArrowLeft", false);
              key(i % 24 === 0 ? "ArrowRight" : "ArrowLeft");
            }
          } else {
            c.focus();
            c.dispatchEvent(
              new KeyboardEvent("keydown", {
                key: i % 12 < 6 ? "ArrowRight" : "ArrowLeft",
                bubbles: true,
              }),
            );
          }
          do {
            await frame();
          } while (prev === c.dataset.frame);
          const now = performance.now();
          if (i >= 24) {
            intervals.push(now - last);
            poses.add(walk ? c.dataset.yaw : c.dataset.camera);
          }
          last = now;
          prev = c.dataset.frame;
        }
        key("ArrowRight", false);
        key("ArrowLeft", false);
        const sorted = [...intervals].sort((a, b) => a - b),
          avg = intervals.reduce((a, b) => a + b) / samples;
        return {
          view,
          poses: poses.size,
          fps: Math.round(10000 / avg) / 10,
          meanMs: +avg.toFixed(2),
          p95Ms: +sorted[Math.ceil(samples * 0.95) - 1].toFixed(2),
          samples,
          intervals: intervals.map((x) => +x.toFixed(2)),
        };
      },
      { view, samples },
    );
    assert.ok(data.poses >= 3);
    report.results.push({ ...data, ...diff });
    console.log(view, data.fps, data.p95Ms, diff);
  }
  assert.deepEqual(errors, []);
  writeFileSync(
    "evidence/" + prefix + "-motion.json",
    JSON.stringify(report, null, 2),
  );
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
