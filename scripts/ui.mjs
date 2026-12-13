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
    assert.equal(await page.locator("article").count(), 15);
    await click("For two");
    assert.equal(await page.locator("article").count(), 8);
    await click("All games");
    console.log("hub", width);
  }
  await page.setViewportSize({ width: 320, height: 700 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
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
  await click("Start a three-round cup ↗");
  await click("Start game →");
  for (const n of ["1", "2"]) {
    await click("I’m ready →");
    await fits("playing");
    await click(n);
    await click("Lock answer →");
  }
  await page.getByText("Alice scored!").waitFor();
  await fits("results");
  await page.locator(".result button").click();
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
  const pick = () =>
    page.locator(".phase-body select").first().selectOption({ index: 1 });
  for (const game of [
    "imposter",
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
  ]) {
    await page.getByLabel("Switch game").selectOption(game);
    if (["spyfall", "imposter"].includes(game)) {
      await page.getByLabel("Clue / question circuits").selectOption("1");
      if (await page.getByText("Save settings").count())
        await click("Save settings");
    }
    await click("Start game →");
    if (["spyfall", "imposter", "mafia"].includes(game)) {
      for (let i = 0; i < 5; i++) {
        await ready();
        await fits(game);
        if (game === "mafia") {
          if (await page.locator(".phase-body select").count()) {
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
        if (await page.locator(".phase-body select").count()) {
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
            .fill(game === "memory" ? "1234567" : String(100 + i));
        await click("Lock answer →");
      }
      if (["caption", "category"].includes(game))
        for (let i = 0; i < 5; i++) {
          await ready();
          await page.locator(".choices button:enabled").first().click();
          await click("Lock vote →");
        }
    }
    await page.locator(".result button").click();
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
