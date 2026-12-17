import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
const server = await preview({
  base: "/house/",
  preview: { host: "127.0.0.1", port: 4193, strictPort: true },
});
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1220, height: 760 },
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector('body[data-kit="20"]');
  const click = (id) => page.locator("#" + id).click();
  const db = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("atrium.director.v1")));
  const shot = async (n) => {
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
    await page.screenshot({ path: "evidence/" + n + ".png" });
  };
  const dl = async (id) => {
    const wait = page.waitForEvent("download");
    await click(id);
    return (await wait).path();
  };
  await click("livingMode");
  await page
    .getByRole("button", { name: "Rainy Midnight", exact: true })
    .click();
  assert.equal((await db()).settings.rain, 1);
  await shot("midnight");
  await page.evaluate(() => {
    document.querySelector('[data-device="lounge.light"]').click();
    document.querySelector("#save6").click();
  });
  assert.equal((await db()).scenes[0].switches["lounge.light"], false);
  assert.equal(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem("atrium.slice.v2")).flags[
          "lounge.light"
        ],
    ),
    false,
  );
  await page.getByRole("button", { name: "Golden Hour", exact: true }).click();
  await click("camera6");
  await page.locator("#duration6").fill("2");
  await click("append6");
  await shot("director");
  const png = await readFile(await dl("png6"));
  await writeFile("evidence/photo.png", png);
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.ok(png.length > 20000);
  await click("mood6");
  await page.getByRole("button", { name: "Cinema", exact: true }).click();
  await click("camera6");
  await page.locator("#place6").selectOption("3");
  await click("append6");
  assert.equal((await db()).shots.length, 2);
  await click("play6");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#play6");
  assert.equal((await db()).settings.name, "Cinema");
  await click("play6");
  await page.waitForSelector("#play6");
  assert.equal(await page.locator("#place6").inputValue(), "3");
  const path = await dl("out6");
  await page
    .locator("#file6")
    .setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from("{}"),
    });
  await page.waitForFunction(() =>
    document.querySelector("#notice6").textContent.includes("Invalid"),
  );
  const original = await db();
  const invalid = structuredClone(original);
  invalid.shots[0].feet = [18.5, 0, 11.5];
  await page.evaluate(
    () => (document.querySelector("#notice6").textContent = ""),
  );
  await page
    .locator("#file6")
    .setInputFiles({
      name: "void.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(invalid)),
    });
  await page.waitForFunction(() =>
    document.querySelector("#notice6").textContent.includes("Invalid"),
  );
  assert.deepEqual(await db(), original);
  await page.locator("#file6").setInputFiles(path);
  await page.waitForFunction(() =>
    document.querySelector("#notice6").textContent.includes("Imported"),
  );
  await click("back6");
  await click("walk");
  await page.waitForSelector("canvas[data-feet]");
  await page.keyboard.press("k");
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("atrium.director.v1")).marks.length === 1,
  );
  await page.keyboard.press("e");
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("atrium.slice.v2"))?.flags["foyer.entry"],
  );
  await page.keyboard.down("w");
  await page.waitForFunction(() =>
    JSON.parse(localStorage.getItem("atrium.director.v1")).visited.includes(
      "foyer",
    ),
  );
  await page.keyboard.up("w");
  await page.reload();
  await page.waitForSelector('body[data-kit="20"]');
  assert.equal((await db()).shots.length, 2);
  assert.deepEqual(errors, []);
  console.log(
    "Director, PNG, scene registry, transition, interrupt, import and bookmark passed",
    png.length,
  );
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
