import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4187, strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1120, height: 700 },
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text());
      errors.push(m.text());
    }
  });
  page.setDefaultTimeout(90000);
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector('canvas[data-plants="areca"]');
  await page.locator("#walk").click();
  await page.waitForSelector("canvas[data-feet]");
  const metrics = await page.evaluate(async () => {
    const times = [];
    for (let i = 0; i < 16; i++)
      times.push(await new Promise(requestAnimationFrame));
    const deltas = times
      .slice(2)
      .map((n, i) => n - times[i + 1])
      .sort((a, b) => a - b);
    return {
      pointerLocked:
        document.pointerLockElement === document.querySelector("canvas"),
      medianMs: deltas[7],
      worstMs: deltas.at(-1),
      samples: deltas.length,
      renderer: document.querySelector("#stats").textContent,
    };
  });
  console.log(metrics);
  await writeFile(
    "evidence/timing.json",
    JSON.stringify(
      {
        ...metrics,
        browser: browser.version(),
        viewport: "1120x700",
        view: "Entrance, medium, headless Edge / software WebGL",
      },
      null,
      2,
    ),
  );
  // Drive the production frame callbacks at fixed deltas. Coalesce queued paints
  // during long motion sequences, then present each checkpoint in WebGL.
  await page.evaluate(async () => {
    let now = await new Promise(requestAnimationFrame),
      id = 200000;
    const queue = new Map();
    window.requestAnimationFrame = (fn) => {
      queue.set(++id, fn);
      return id;
    };
    window.cancelAnimationFrame = (n) => queue.delete(n);
    await new Promise((r) => setTimeout(r, 300));
    const canvas = document.querySelector("canvas");
    const key = (code, on) =>
      window.dispatchEvent(
        new KeyboardEvent(on ? "keydown" : "keyup", {
          code,
          key: code === "Escape" ? "Escape" : "",
          bubbles: true,
        }),
      );
    const step = (dt = 0.1, paint = false) => {
      const jobs = [...queue.entries()];
      if (!jobs.length) throw Error("No walk callback");
      now += dt * 1000;
      for (const [n, fn] of paint ? jobs : jobs.slice(-1)) {
        queue.delete(n);
        fn(now);
      }
    };
    const run = (duration, code) => {
      if (code) key(code, true);
      while (duration > 1e-7) {
        const dt = Math.min(0.1, duration);
        step(dt);
        duration -= dt;
      }
      if (code) key(code, false);
    };
    const look = (yaw, pitch = 0) => {
      const delta = yaw - Number(canvas.dataset.yaw);
      const event = new MouseEvent("mousemove", {
        movementX: Math.round(-delta / 0.0024),
        movementY: Math.round(-pitch / 0.0024),
      });
      canvas.dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
      document.dispatchEvent(event);
      window.dispatchEvent(new MouseEvent("mouseup"));
      step();
    };
    const coords = () => canvas.dataset.feet.split(",").map(Number);
    const go = (x, z) => {
      const [a, , b] = coords();
      look(Math.atan2(a - x, b - z));
      run(Math.hypot(x - a, z - b) / 2.65, "KeyW");
      const [u, , v] = coords();
      if (Math.hypot(x - u, z - v) > 0.045)
        throw Error("Blocked at " + coords() + " heading to " + [x, z]);
    };
    const press = (code, dt = 0.6) => {
      key(code, true);
      key(code, false);
      run(dt);
    };
    const use = (name, code = "KeyE") => {
      if (canvas.dataset.target !== name)
        throw Error(
          "Expected " +
            name +
            " got " +
            canvas.dataset.target +
            " at " +
            coords() +
            " yaw " +
            canvas.dataset.yaw,
        );
      press(code);
    };
    const flags = () => JSON.parse(localStorage.getItem("atrium.slice.v2"));
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    Object.assign(window, {
      step,
      run,
      look,
      go,
      press,
      coords,
      use,
      flags,
      check,
    });
    step(0.1, true);
    step(0.1, true);
  });
  async function play(fn, name) {
    const result = await page.evaluate(fn);
    console.log(name, result);
    if (name) {
      await page.evaluate(() => {
        window.step(0.08, true);
        window.step(0.08, true);
      });
      await page.waitForTimeout(200);
      await page.screenshot({ path: "evidence/" + name + ".png" });
    }
  }
  await play(() => {
    press("KeyE", 0.15);
    press("KeyQ");
    run(1, "KeyW");
    check(coords()[2] > 23, "closed entrance");
    go(17, 25);
    look(0);
    use("foyer.entry");
    go(17, 20);
    return coords();
  }, "foyer");
  await play(() => {
    go(17, 16.99);
    look(-0.29);
    return coords();
  }, "gallery");
  await play(() => {
    go(13.54, 16.99);
    go(13.54, 6.62);
    look(Math.PI / 2);
    use("living.gallery");
    go(10.16, 6.62);
    use("lounge.light");
    go(10.16, 5.65);
    go(7.89, 5.65);
    look(0.58);
    return coords();
  }, "living");
  await play(() => {
    look(2.02);
    use("lounge.sofa", "KeyM");
    press("KeyZ");
    check(flags().finish === "Linen", "undo");
    press("KeyM");
    use("lounge.sofa");
    press("KeyT");
    check(flags().flags["lounge.screen"], "film");
    return flags();
  }, "seated");
  await play(() => {
    press("KeyT");
    use("lounge.sofa");
    go(10.16, 5.65);
    go(10.16, 6.62);
    go(13.6, 6.62);
    look(1.57);
    use("living.gallery");
    go(13.6, 5.95);
    go(23.2, 5.95);
    go(23.2, 6.62);
    go(27.4, 6.62);
    look(-0.86);
    return coords();
  }, "kitchen");
  await play(() => {
    go(27.4, 3.15);
    go(34, 3.15);
    go(34, 3.99);
    look(0);
    use("kitchen.fridge");
    return flags();
  }, "refrigerator");
  await play(() => {
    use("kitchen.fridge");
    go(34, 3.15);
    go(27.4, 3.15);
    go(27.4, 6.62);
    go(23.66, 6.62);
    go(23.66, 11.5);
    press("KeyC", 4);
    check(coords()[1] > 0 && coords()[1] < 3.3, "mid-flight");
    return coords();
  }, "helix");
  await play(() => {
    run(7);
    check(coords()[1] === 3.3, "upper landing");
    look(1.57);
    return coords();
  }, "upper");
  await play(() => {
    press("KeyC", 11);
    check(coords()[1] === 0, "return");
    press("KeyN");
    look(1.57);
    return coords();
  }, "night-gallery");
  await play(() => {
    go(23.75, 15.4);
    go(23.32, 16.92);
    go(17, 16.92);
    go(17, 20.8);
    look(Math.PI);
    use("foyer.entry");
    press("KeyP");
    return flags();
  }, "return");
  const before = await page.evaluate(() => flags());
  assert.equal(before.flags["foyer.entry"], false);
  assert.equal(before.flags["living.gallery"], false);
  assert.equal(before.flags["lounge.light"], true);
  assert.equal(before.flags["lounge.screen"], false);
  assert.equal(before.flags["kitchen.fridge"], false);
  assert.equal(before.finish, "Lagoon");
  await page.reload();
  await page.waitForSelector('canvas[data-plants="areca"]');
  assert.deepEqual(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem("atrium.slice.v2")),
    ),
    before,
  );
  await page.locator("#walk").click();
  await page.waitForSelector('canvas[data-target="foyer.entry"]');
  await page.keyboard.press("Escape");
  await page.waitForSelector("#walk");
  assert.deepEqual(errors, []);
  console.log("Slice workflow passed");
} finally {
  await browser.close();
  server.httpServer.closeAllConnections();
  server.httpServer.close();
}
