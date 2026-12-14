// Run against a production build configured for the local demo emulators.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import next from "next";
import { chromium } from "playwright-core";
import { PHASES } from "../lib/catalog.mjs";
import { revealsWord } from "../lib/imposter.mjs";

for (const key of ["FIREBASE_AUTH_EMULATOR_HOST", "FIRESTORE_EMULATOR_HOST"])
  assert.match(process.env[key] || "", /^(127\.0\.0\.1|localhost):\d+$/, key);
const app = next({ dev: false, hostname: "127.0.0.1" });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
const failures = [];
const seats = [];
let observer;
let browser;

const button = (seat, name) =>
  seat.page.getByRole("button", { name, exact: true });
const everySeat = (fn) => Promise.all(seats.map(fn));
const phase = (name) =>
  everySeat(({ page }) =>
    page
      .locator(".phase-top")
      .getByText(PHASES[name] || name, { exact: true })
      .waitFor(),
  );
const choose = (seat, other) =>
  seat.page
    .locator(".phase-body .person")
    .filter({ hasText: other.name })
    .click();
async function act(seat, action, control) {
  const [response] = await Promise.all([
    seat.page.waitForResponse(
      (res) =>
        res.url() === origin + "/api/game" &&
        res.request().method() === "POST" &&
        res.request().postDataJSON().action === action,
    ),
    typeof control === "string" ? button(seat, control).click() : control(),
  ]);
  if (!response.ok())
    assert.fail(
      seat.name +
        " " +
        action +
        " " +
        response.status() +
        " " +
        (await response.text()),
    );
}
async function capture(seat, label) {
  const { page } = seat;
  const excess = await page.evaluate(
    () => document.documentElement.scrollWidth - innerWidth,
  );
  assert.equal(excess, 0, label + " horizontal overflow");
  if (process.env.PV_SHOTS)
    await page.screenshot({
      path: process.env.PV_SHOTS + "/" + label + ".png",
      fullPage: true,
      animations: "disabled",
    });
}
async function createSeat(name, width) {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    serviceWorkers: "block",
    viewport: { width, height: 860 },
  });
  await context.route("**/*", (route) =>
    ["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)
      ? route.continue()
      : route.abort(),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => failures.push(name + " " + e.message));
  page.on("dialog", (dialog) => dialog.accept());
  return { name, page, context };
}
async function openCard(seat) {
  await seat.page.bringToFront();
  const card = seat.page.locator(".secret-card");
  await card.locator(".secret-reveal").click();
  await card.locator("h2").waitFor();
  return card;
}
async function cards(game, host) {
  await act(host, "start", "Start game →");
  await phase("reveal");
  await observer.page.getByText(/Watching this round/).waitFor();
  assert.equal(
    await observer.page
      .locator(".secret-card,.phase-body .person,.secret-word")
      .count(),
    0,
  );
  if (game === "imposter") {
    await host.page.locator(".secret-reveal").waitFor();
    await capture(host, "imposter-hidden");
    const panel = host.page.locator("details.table-tools");
    if (!(await panel.evaluate((e) => e.open)))
      await panel.locator("summary").click();
    await act(host, "pause", "Pause");
    const guest = seats.at(-1);
    await guest.context.setOffline(true);
    await guest.page.locator(".room-subbar .offline").waitFor();
    await guest.context.setOffline(false);
    await guest.page.reload();
    await guest.page.getByText(/Waiting for the host to resume/).waitFor();
    await act(host, "continue", "Resume game");
    await phase("reveal");
    console.log(
      "Offline indicator, reload, seat restoration and host pause passed",
    );
  }
  for (const seat of seats) {
    const { page } = seat;
    assert.equal(await page.locator(".secret-card h2,.secret-word").count(), 0);
    const card = await openCard(seat);
    seat.role = await card.locator("h2").textContent();
    seat.word = (await card.locator(".secret-word").allTextContents())[0];
    if (seat.role === "Insider") assert.ok(seat.word);
    else assert.equal(seat.word, undefined);
    if (seat.role === "Imposter")
      assert.doesNotMatch(await card.innerText(), /Category/);
    if (seat === host) {
      await page.evaluate(() => window.dispatchEvent(new Event("blur")));
      await card.locator(".secret-reveal").waitFor();
      assert.equal(await card.locator("h2,.secret-word").count(), 0);
      await openCard(seat);
    }
    if (["Imposter", "Doctor"].includes(seat.role) || seat === host)
      await capture(seat, game + "-card-" + seat.role.toLowerCase());
    await act(seat, "ack", "Hide & ready →");
    await card.locator("h2").waitFor({ state: "hidden" });
  }
}
async function vote(game, suspect) {
  await phase("vote");
  const voters = seats.filter((s) => s !== suspect);
  await Promise.all(voters.map((s) => choose(s, suspect)));
  await capture(voters[0], game + "-vote");
  // Overlap writes to the same room from independent signed-in users.
  for (const pair of [voters.slice(0, 2), voters.slice(2)])
    await Promise.all(pair.map((s) => act(s, "vote", "Lock secret vote →")));
  await suspect.page.getByText("4 / 5 ballots submitted.").waitFor();
  assert.equal(await suspect.page.locator(".reveal-list").count(), 0);
  assert.doesNotMatch(
    await suspect.page.locator(".feed").innerText(),
    /Ballot:/,
  );
  await act(suspect, "vote", "Abstain");
}
async function result(won) {
  await everySeat(async (s) => {
    const heading = s.page.locator(".result-banner h2");
    await heading.waitFor();
    assert.equal(
      await heading.textContent(),
      won(s) ? "You win." : "Outplayed.",
    );
    assert.equal(
      await s.page.locator(".reveal-list .player").count(),
      seats.length + 1,
    );
  });
}
async function imposter(host) {
  await act(host, "settings", () =>
    host.page.getByLabel("Clue / question circuits").selectOption("1"),
  );
  await cards("imposter", host);
  const suspect = seats.find((s) => s.role === "Imposter");
  assert.ok(suspect);
  const insiders = seats.filter((s) => s.role === "Insider");
  assert.equal(insiders.length, 4);
  const word = insiders[0].word;
  assert.ok(insiders.every((s) => s.word === word));
  await phase("clue");
  const clues = [
    "First impressions",
    "Brings back memories",
    "Surprisingly popular",
    "Feels nostalgic",
    "Unexpectedly fun",
    "Intriguing",
    "All my friends know it",
  ].filter((text) => !revealsWord(word, text, "Synonyms"));
  const acted = new Set();
  for (let i = 0; i < seats.length; i++) {
    const turns = await everySeat(({ page }) =>
      page.getByLabel("Your clue").isVisible(),
    );
    assert.equal(turns.filter(Boolean).length, 1);
    const actor = seats[turns.indexOf(true)];
    assert.ok(!acted.has(actor));
    acted.add(actor);
    await actor.page.getByLabel("Your clue").fill(clues[i]);
    if (!i) await capture(actor, "imposter-clue");
    await act(actor, "clue", "Submit →");
    await everySeat(({ page }) =>
      page.locator(".feed").getByText(clues[i], { exact: true }).waitFor(),
    );
  }
  await phase("discussion");
  await capture(host, "imposter-discussion");
  await act(host, "advance", "End discussion / open voting →");
  await vote("imposter", suspect);
  await phase("guess");
  await capture(suspect, "imposter-guess");
  await suspect.page.getByLabel("Your final guess").fill(word);
  await act(suspect, "guess", "Submit →");
  await result((s) => s === suspect);
  assert.equal(
    await suspect.page.locator(".answer-reveal b").textContent(),
    word,
  );
  await capture(suspect, "imposter-result");
  console.log(
    "Imposter passed with five private cards, structured clues, secret vote, final guess and scores",
  );
}
async function mafia(host) {
  await act(host, "reset", "Back to lobby");
  await host.page.locator(".setup-tools > summary").click();
  await act(host, "game", () =>
    host.page.getByLabel("Switch game").selectOption("mafia"),
  );
  await host.page
    .locator(".room-bar h1")
    .filter({ hasText: "Mafia" })
    .waitFor();
  await host.page.locator(".tuning summary").click();
  await host.page.getByLabel(/Nominations, defence/).check();
  await act(host, "options", "Apply & save");
  await cards("mafia", host);
  await phase("night");
  const role = (name) => seats.find((s) => s.role === name);
  const mafia = role("Mafia"),
    citizen = role("Citizen"),
    doctor = role("Doctor"),
    detective = role("Detective");
  for (const [s, target] of [
    [mafia, citizen],
    [doctor, citizen],
    [detective, mafia],
  ]) {
    assert.equal(await s.page.locator(".phase-body .person").count(), 0);
    await openCard(s);
    await choose(s, target);
    if (s === doctor) await capture(doctor, "mafia-night");
    await act(s, "night", "Lock night action →");
  }
  await phase("Morning discussion");
  await citizen.page
    .getByText("Everyone survived the night.", { exact: true })
    .first()
    .waitFor();
  await capture(citizen, "mafia-morning");
  const card = await openCard(detective);
  await card
    .locator(".intel")
    .getByText(/— MAFIA/)
    .waitFor();
  await capture(detective, "mafia-investigation");
  const publicCard = await openCard(citizen);
  assert.equal(await publicCard.locator(".intel").count(), 0);
  await button(citizen, "Hide role").click();
  await citizen.page.getByText("Nominate for defence", { exact: true }).click();
  await choose(citizen, mafia);
  await act(citizen, "nominate", "Confirm nomination");
  await act(host, "advance", "Hear the defence →");
  await phase("defence");
  await mafia.page.getByLabel("Your defence").fill("I have an alibi.");
  await capture(mafia, "mafia-defence");
  await act(mafia, "speech", "Submit →");
  await vote("mafia", mafia);
  await phase("lastWords");
  await capture(mafia, "mafia-last-words");
  await mafia.page.getByLabel("Your final words").fill("You caught me!");
  await act(mafia, "speech", "Submit →");
  await result((s) => s !== mafia);
  await host.page.getByText("Match timeline", { exact: true }).click();
  await capture(host, "mafia-result");
  await act(host, "rematch", "Rematch →");
  await phase("reveal");
  console.log(
    "Mafia passed with protection, investigation, nomination, defence, verdict, final words, town victory and rematch",
  );
  await act(host, "away", "← Hub");
  await seats[0].page.locator(".table-tools summary").waitFor();
  await button(host, "Resume →").click();
  await phase("reveal");
  assert.equal(await host.page.locator(".table-tools summary").count(), 0);
  await observer.page.getByText(/Watching this round/).waitFor();
  console.log(
    "Spectator isolation, host departure, automatic takeover and returning former host passed",
  );
}
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    headless: true,
  });
  seats.push(
    ...(await Promise.all(
      [
        ["Avni", 390],
        ["Rohan", 1280],
        ["Kabir", 320],
        ["Maya", 768],
        ["Zoya", 375],
      ].map(([name, width]) => createSeat(name, width)),
    )),
  );
  const [owner, host] = seats;
  await owner.page.goto(origin, { waitUntil: "networkidle" });
  await button(owner, "Play Imposter").click();
  await owner.page.locator("[autocomplete=nickname]").fill(owner.name);
  await act(owner, "create", "Create private room ↗");
  await owner.page.locator(".lobby").waitFor();
  const invite = owner.page.url();
  assert.ok(new URL(invite).searchParams.get("room"));
  for (const s of seats.slice(1)) {
    await s.page.goto(invite);
    await s.page.locator("[autocomplete=nickname]").fill(s.name);
    await act(s, "join", "Join room ↗");
  }
  await everySeat(({ page }) =>
    page
      .locator(".lobby-banner")
      .getByText(/5\s*\/\s*12 players/)
      .waitFor(),
  );
  await capture(seats[0], "connected-lobby");
  observer = await createSeat("Neel", 375);
  await observer.page.goto(invite);
  await observer.page.locator("[autocomplete=nickname]").fill(observer.name);
  await act(observer, "join", "Join room ↗");
  await act(observer, "seat", "Spectate");
  await button(observer, "Take a seat").waitFor();
  await owner.page
    .locator(".roster")
    .getByText("Spectator", { exact: false })
    .waitFor();
  await owner.page.locator(".host-tools summary").click();
  await act(owner, "transfer", () =>
    owner.page
      .getByLabel("Transfer host to")
      .selectOption({ label: host.name }),
  );
  await button(host, "Start game →").waitFor();
  await button(owner, "Start game →").waitFor({ state: "hidden" });
  console.log(
    "Five independent sessions, invite link and host transfer passed",
  );
  await imposter(host);
  await mafia(host);
  assert.deepEqual(failures, []);
} catch (error) {
  console.error("Session errors", failures);
  for (const { name, page } of seats)
    console.error(
      name,
      await page
        .locator(".room-bar h1,.phase-top h2,[role=alert],.empty-state")
        .allInnerTexts()
        .catch(() => []),
    );
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server.closeAllConnections();
  server.close();
  await app.close();
}
