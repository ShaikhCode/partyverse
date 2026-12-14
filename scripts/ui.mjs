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
  page.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  page.on("requestfailed", (r) =>
    console.log("Request failed", r.url(), r.failure()?.errorText),
  );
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
  assert.equal((await page.request.get(url + "/api/cleanup")).status(), 401);
  console.log("HTTP validation passed");
  await page.goto(url, { waitUntil: "networkidle" });
  const jsBytes = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((x) => x.name.includes(".js"))
      .reduce((n, x) => n + x.decodedBodySize, 0),
  );
  console.log(
    "Initial JavaScript including offline warmup (decoded bytes)",
    jsBytes,
  );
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
  const openTools = async () => {
    const tools = page.locator(".setup-tools");
    if (!(await tools.evaluate((el) => el.open)))
      await tools.locator(":scope > summary").click();
  };
  await openTools();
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
  await openTools();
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
    await openTools();
    await page.getByLabel("Switch game").selectOption(game);
    if (["spyfall", "near", "imposter"].includes(game)) {
      await page.getByLabel("Clue / question circuits").selectOption("1");
    }
    await click("Start game →");
    if (["spyfall", "near", "imposter", "mafia"].includes(game)) {
      let suspect;
      async function revealCards() {
        for (
          let i = 0;
          i < 5 && (await page.locator(".handoff").count());
          i++
        ) {
          const name = await page.locator(".handoff h2").innerText();
          await ready();
          assert.equal(await page.locator(".secret-word").count(), 0);
          await page.locator(".secret-reveal").click();
          if (
            (await page.locator(".secret-card h2").innerText()) === "Imposter"
          )
            suspect = name;
          if (process.env.PV_SHOTS && i === 0)
            await page.screenshot({
              path: process.env.PV_SHOTS + "/" + game + "-local-card.png",
            });
          await click("Hide & pass →");
        }
      }
      if (game === "imposter") await revealCards();
      for (let i = 0; i < 5; i++) {
        const name = await page.locator(".handoff h2").innerText();
        await ready();
        await fits(game);
        if (game === "mafia") {
          assert.equal(await page.locator(".phase-body .person").count(), 0);
          await page.locator(".secret-reveal").click();
          if ((await page.locator(".secret-card h2").innerText()) === "Mafia")
            suspect = name;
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
      if (game === "mafia") await revealCards();
      await click("End discussion / open voting →");
      for (let i = 0; i < 6 && (await page.locator(".handoff").count()); i++) {
        const name = await page.locator(".handoff h2").innerText();
        await ready();
        if (!(await page.locator(".phase-body .person").count())) {
          await page.locator("textarea").fill("zzz impossible guess zzz");
          await click("Submit →");
        } else if (name === suspect) await click("Abstain");
        else {
          if (suspect)
            await page
              .locator(".phase-body .person")
              .filter({ hasText: suspect })
              .click();
          else await pick();
          await click("Lock secret vote →");
        }
      }
      if (game === "mafia" || game === "imposter") {
        assert.ok(suspect);
        assert.equal(
          await page.locator(".result-banner h2").innerText(),
          game === "mafia" ? "Town wins" : "Insiders win",
        );
      }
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
  await openTools();
  await page.getByLabel("Switch game").selectOption("imposter");
  await page.locator(".guide summary").click();
  await click("Monsoon");
  await click("Next situation →");
  await click("Fit in with a clue");
  await click("Next situation →");
  await click("Discuss and vote again");
  await click("Finish practice");
  await page.locator(".guide summary").click();
  await page.locator(".tuning summary").click();
  await page.getByLabel("Free discussion instead of turns").check();
  await page.getByLabel("Unlimited time").uncheck();
  await page.getByLabel("Discussion", { exact: true }).fill("27");
  await page.getByLabel("Word category").selectOption("Bollywood");
  await fits("house rules");
  await click("Apply & save");
  await click("Start game →");
  if (process.env.PV_SHOTS)
    await page.screenshot({ path: process.env.PV_SHOTS + "/handoff.png" });
  for (let i = 0; i < 5; i++) {
    await ready();
    await page.locator(".secret-reveal").click();
    await click("Hide & pass →");
  }
  await page.getByText("Open discussion", { exact: true }).waitFor();
  await page.locator(".table-tools summary").click();
  await click("+15 sec");
  assert.match(await page.locator(".timer").innerText(), /00:4[012]/);
  await click("Pause");
  await click("Resume game");
  await click("Advance phase");
  await page.locator(".handoff").waitFor();
  await click("Restart round");
  await ready();
  await page.getByText("Private cards", { exact: true }).waitFor();
  await click("Cancel round");
  console.log(
    "Tutorial, Bollywood deck, free discussion, timer extension, pause, skip and restart passed",
  );
  assert.deepEqual(errors, []);
  console.log("offline handoff, scoring, cup, switching passed");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.closeAllConnections();
  server.close();
  await app.close();
}
