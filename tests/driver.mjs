export async function drive(page) {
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

  return play;
}
