import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1024, height: 640 },
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.setDefaultTimeout(60000);
  await page.goto(pathToFileURL("Atrium House.html").href);
  await page.waitForSelector('canvas[data-plants="areca"]');
  await page.waitForSelector('body[data-kit="20"]');
  await page.locator("#walk").click();
  await page.waitForSelector('canvas[data-target="foyer.entry"]');
  await page.keyboard.down("w");
  await page.waitForFunction(
    () =>
      Number(document.querySelector("canvas").dataset.feet.split(",")[2]) <
      23.45,
  );
  await page.waitForTimeout(350);
  await page.keyboard.up("w");
  const z = Number(
    (await page.locator("canvas").getAttribute("data-feet")).split(",")[2],
  );
  assert.ok(z > 23, "phase through closed leaf");
  await page.keyboard.down("s");
  await page.waitForFunction(
    () =>
      Number(document.querySelector("canvas").dataset.feet.split(",")[2]) >
      24.2,
  );
  await page.keyboard.up("s");
  await page.keyboard.press("e");
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("atrium.slice.v2"))?.flags["foyer.entry"],
  );
  await page.keyboard.down("w");
  await page.waitForFunction(
    () => document.getElementById("place").textContent === "Grand Foyer",
  );
  await page.keyboard.up("w");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#walk");
  assert.deepEqual(errors, []);
  console.log("Offline physical key workflow passed. Closed leaf stop Z =", z);
} finally {
  await browser.close();
}
