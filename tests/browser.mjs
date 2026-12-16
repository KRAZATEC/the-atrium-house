import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { preview } from "vite";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4185, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.CHANNEL || "msedge",
    headless: true,
    args: ["--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 1360, height: 850 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.error(m.text());
    }
  });
  page.setDefaultTimeout(60000);
  const canvas = page.locator("canvas");
  await mkdir("evidence", { recursive: true });
  const ready = async () => {
    await page.waitForSelector('canvas[data-plants="areca"][data-frame]');
  };
  await page.goto(server.resolvedUrls.local[0]);
  await ready();
  const get = (k) => canvas.getAttribute("data-" + k);
  async function click(id) {
    const last = await get("frame");
    await page.locator("#" + id).click();
    await page.waitForFunction(
      (old) => document.querySelector("canvas").dataset.frame !== old,
      last,
    );
  }
  async function snap(name) {
    await page.mouse.move(4, 4);
    await page.waitForTimeout(200);
    await page.screenshot({ path: "evidence/" + name + ".png" });
    console.log(
      name,
      await get("visible"),
      await page.locator("#stats").innerText(),
    );
  }
  await snap("exterior");
  const position = await get("camera"),
    initial = await get("offsets");
  await page.mouse.move(500, 400);
  await page.mouse.down();
  await page.mouse.move(620, 410, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(
    (old) => document.querySelector("canvas").dataset.camera !== old,
    position,
  );
  await click("fit");
  await click("night");
  await snap("night");
  await page.reload();
  await ready();
  assert.equal(
    await page.locator("#night").getAttribute("aria-pressed"),
    "true",
  );
  await click("day");
  await click("atrium");
  await snap("atrium");
  await click("doll");
  await click("ground");
  assert.equal(await get("visible"), "ground");
  await snap("dollhouse");
  await click("upper");
  await click("top");
  await click("debug");
  await snap("inspect");
  await click("debug");
  await click("lower");
  assert.equal(await get("visible"), "lower");
  await click("roof");
  assert.equal(await get("visible"), "roof");
  await click("explode");
  assert.notEqual(await get("offsets"), initial);
  await snap("exploded");
  await click("showRoof");
  assert.equal(await get("visible"), "lower,ground,upper");
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    (v) => document.querySelector("canvas").dataset.offsets === v,
    initial,
  );
  await click("settings");
  await click("high");
  await click("settings");
  await click("low");
  await click("plus");
  await click("minus");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(550);
  await snap("mobile");
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  assert.deepEqual(errors, []);
  await page.route("**/areca.glb", (route) =>
    route.fulfill({ status: 200, body: "invalid" }),
  );
  await page.reload();
  await page.waitForSelector('canvas[data-plants="shrubs"]');
  assert.deepEqual(errors, []);
  await page.unroute("**/areca.glb");
  await page.goto(pathToFileURL("Atrium House.html").href);
  await ready();
  await click("ground");
  assert.equal(await get("visible"), "ground");
  assert.deepEqual(errors, []);
  console.log("Browser checks passed", browser.version());
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
