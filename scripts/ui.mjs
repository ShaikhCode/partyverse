import assert from "node:assert/strict";
import { createServer } from "node:http";
import next from "next";
import { chromium } from "playwright-core";
const app = next({ dev: false, hostname: "127.0.0.1" });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const url = "http://127.0.0.1:" + server.address().port;
  const endpoint = url + "/api/game";
  assert.equal(
    (
      await page.request.post(endpoint, { data: { action: "start", data: {} } })
    ).status(),
    401,
  );
  assert.equal(
    (await page.request.post(endpoint, { data: "plain text" })).status(),
    415,
  );
  assert.equal(
    (
      await page.request.post(endpoint, { data: { text: "x".repeat(5000) } })
    ).status(),
    413,
  );
  assert.equal(
    (
      await page.request.post(endpoint, {
        headers: { Authorization: "Bearer test" },
        data: { action: "unknown", data: {} },
      })
    ).status(),
    400,
  );
  console.log("HTTP validation passed");
  await page.goto(url, { waitUntil: "networkidle" });
  async function fits(label) {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    assert.equal(overflow, 0, label + " horizontal overflow " + overflow);
  }
  for (const width of [320, 375, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 810 });
    await fits("hub " + width);
    if (process.env.PV_SHOTS)
      await page.screenshot({
        path: process.env.PV_SHOTS + "/hub" + width + ".png",
      });
    assert.equal(await page.locator("article").count(), 21);
    await click("Play Imposter");
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert.ok(
      await dialog.evaluate(
        (el) =>
          el.contains(document.activeElement) &&
          el.scrollWidth <= el.clientWidth + 1,
      ),
    );
    await page.keyboard.press("Shift+Tab");
    assert.ok(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    );
    if (process.env.PV_SHOTS && width === 375)
      await page.screenshot({ path: process.env.PV_SHOTS + "/sheet.png" });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(
      await page.evaluate(() =>
        document.activeElement.getAttribute("aria-label"),
      ),
      "Play Imposter",
    );
    await click("For two");
    assert.equal(await page.locator("article").count(), 8);
    await click("All games");
    console.log("hub", width);
  }
  await page.setViewportSize({ width: 320, height: 700 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const unavailable = await browser.newPage({ serviceWorkers: "block" });
  await unavailable.goto(url, { waitUntil: "networkidle" });
  let release;
  const paused = new Promise((resolve) => {
    release = resolve;
  });
  await unavailable.route("**/_next/static/**", async (route) => {
    await paused;
    await route.abort();
  });
  await unavailable.route("**/api/game", (route) => route.abort());
  await unavailable.getByRole("button", { name: "Join room" }).click();
  await unavailable.locator(".code-input").fill("ABC234");
  await unavailable.locator("[autocomplete=nickname]").fill("Demo");
  await unavailable
    .locator("form button[type=submit],form .full")
    .last()
    .click();
  try {
    await unavailable
      .getByText("Connecting…", { exact: true })
      .waitFor({ timeout: 3500 });
  } finally {
    release();
  }
  await unavailable.getByRole("alert").waitFor({ timeout: 5000 });
  await unavailable.close();
  console.log("online loading and offline failure passed");
  await page.context().setOffline(true);
  await page.reload({ waitUntil: "networkidle" });
  await click("Group picks");
  await page
    .locator("article")
    .filter({ hasText: "Low Key" })
    .locator(".card-button")
    .click();
  await click("Pass & Play · one device →");
  await page.locator("textarea").fill("Alice, Bob");
  await click("Open lobby →");
  await fits("lobby");
  if (process.env.PV_SHOTS)
    await page.screenshot({ path: process.env.PV_SHOTS + "/lobby.png" });
  await click("Start a three-round cup ↗");
  await click("Start game →");
  for (const n of ["1", "2"]) {
    await click("I’m ready →");
    await fits("playing");
    if (process.env.PV_SHOTS)
      await page.screenshot({ path: process.env.PV_SHOTS + "/play.png" });
    await click(n);
    await click("Lock answer →");
  }
  await page.getByText("Alice scored!").waitFor();
  await fits("results");
  if (process.env.PV_SHOTS)
    await page.screenshot({ path: process.env.PV_SHOTS + "/result.png" });
  await click("Back to lobby");
  await page.getByLabel("Switch game").selectOption("math");
  await page.getByText("Quick Sum", { exact: true }).first().waitFor();
  page.on("dialog", (d) => d.accept());
  await click("End session");
  await click("All games");
  await page.locator(".card-button").first().click();
  await click("Pass & Play · one device →");
  await page.locator("textarea").fill("Anna, Ben, Cath, Dee, Eve");
  await click("Open lobby →");
  const ready = () => click("I’m ready →");
  const pick = () => page.locator(".phase-body .person").first().click();
  for (const game of [
    "imposter",
    "near",
    "spyfall",
    "mafia",
    "trivia",
    "closest",
    "math",
    "scramble",
    "memory",
    "odd",
    "likely",
    "minority",
    "caption",
    "category",
    "consensus",
    "pairs",
    "crowd",
    "wrong",
    "bluff",
    "either",
  ]) {
    await page.getByLabel("Switch game").selectOption(game);
    if (["spyfall", "near", "imposter"].includes(game)) {
      await page.getByLabel("Clue / question circuits").selectOption("1");
      if (await page.getByText("Save settings").count())
        await click("Save settings");
    }
    await click("Start game →");
    if (["spyfall", "near", "imposter", "mafia"].includes(game)) {
      for (let i = 0; i < 5; i++) {
        await ready();
        await fits(game);
        if (game === "imposter") {
          await page.locator(".secret-reveal").click();
          await click("Hide role");
        }
        if (process.env.PV_SHOTS && game === "imposter")
          await page.screenshot({ path: process.env.PV_SHOTS + "/role.png" });
        if (game === "mafia") {
          if (await page.locator(".phase-body .person").count()) {
            await pick();
            await click("Lock night action →");
          } else await click("Done · pass device");
        } else {
          if (game === "spyfall") await pick();
          await page.locator("textarea").fill("Interesting");
          await click("Submit →");
          if (game === "spyfall") {
            await ready();
            await page.locator("textarea").fill("Yes");
            await click("Submit →");
          }
        }
      }
      await click("End discussion / open voting →");
      const firstName = await page.locator(".handoff h2").textContent();
      for (let i = 0; i < 6 && (await page.locator(".handoff").count()); i++) {
        await ready();
        if (await page.locator(".phase-body .person").count()) {
          await pick();
          await click("Lock secret vote →");
        } else {
          await page.locator("textarea").fill("guess");
          await click("Submit →");
        }
        if (game === "mafia" && (await page.locator(".handoff").count())) {
          const next = await page.locator(".handoff h2").textContent();
          if (next === firstName || i >= 3) break;
        }
      }
      if (await page.getByText("Cancel round").count())
        await click("Cancel round");
    } else {
      if (game === "memory")
        await page.locator(".handoff").waitFor({ timeout: 9000 });
      for (let i = 0; i < 5; i++) {
        await ready();
        await fits(game);
        const buttons = page.locator(".choices button:enabled");
        if (await buttons.count()) await buttons.first().click();
        else
          await page
            .locator(".task input")
            .fill(game === "memory" ? "1234567" : String(50 + i));
        await click("Lock answer →");
      }
      if (["caption", "wrong", "bluff", "category"].includes(game))
        for (let i = 0; i < 5; i++) {
          await ready();
          await page.locator(".choices button:enabled").first().click();
          await click("Lock vote →");
        }
    }
    await click("Rematch →");
    await click("Cancel round");
    await click("Back to lobby");
    console.log(game, "passed");
  }
  assert.deepEqual(errors, []);
  console.log("offline handoff, scoring, cup, switching passed");
} finally {
  await browser?.close();
  server.closeAllConnections();
  server.close();
  await app.close();
}
