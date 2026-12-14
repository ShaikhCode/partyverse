import {
  chooseOutsiders,
  drawWord,
  guessOutcome,
  revealsWord,
} from "./imposter.mjs";
import { imposterCount } from "./word-categories.mjs";
import { normalizeWord } from "./words.mjs";
import {
  options,
  timing,
  refreshExpiry,
  timers as durations,
} from "./party-rules.mjs";
import {
  MAX_DAYS,
  assignMafia,
  dawn,
  mafiaLimit,
  mafiaPlans,
  newReport,
  recordBallot,
  validateNight,
  wakesAtNight,
} from "./mafia.mjs";
import {
  arcade,
  challenge,
  evaluate,
  packGames,
  normalizeAnswer,
} from "./arcade.mjs";
function randomInt(n) {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError("Invalid range");
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= 2 ** 32 - (2 ** 32 % n));
  return buffer[0] % n;
}
import { GAMES, LOCATIONS } from "./catalog.mjs";
const nearPairs = [
  "chai|coffee",
  "dosa|uttapam",
  "cricket|baseball",
  "auto|taxi",
  "train|metro",
  "candle|torch",
  "sandal|slipper",
  "peacock|parrot",
  "moon|sun",
  "rain|snow",
  "lake|pond",
  "guitar|sitar",
  "castle|palace",
  "mango|peach",
  "popcorn|chips",
  "airport|station",
];
function freshPick(s, key, list, rng) {
  s.history ??= {};
  const unused = list.filter((x) => !s.history[key]?.includes(x));
  if (!unused.length) s.history[key] = [];
  const item = pick(unused.length ? unused : list, rng);
  s.history[key] = [...(s.history[key] || []), item].slice(-100);
  return item;
}
export class GameError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
const fail = (m, s) => {
  throw new GameError(m, s);
};
const pick = (a, rng) => a[rng(a.length)];
const shuffle = (a, rng) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const clean = (v, max, label) => {
  if (typeof v !== "string") fail(`${label} is required.`);
  const s = v
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  if (!s || Array.from(s).length > max)
    fail(`${label} must be 1–${max} characters.`);
  return s;
};
/** @typedef {import("./state").Room} Room */
/** @param {Room} r */
const alive = (r) => r.order.filter((id) => r.players[id]?.alive);
/** @param {Room} r @param {import("./state").Phase} p @param {number} seconds @param {number} now */
const phase = (r, p, seconds, now) => {
  seconds = timing(r, p, seconds);
  r.paused = null;
  r.extra = 0;
  r.duration = seconds;
  if (p !== "vote") r.runoff = null;
  r.phase = p;
  r.deadline = seconds ? now + seconds * 1000 : 0;
  r.phaseSeq++;
  r.step = r.phaseSeq;
  r.voted = [];
};
const host = (r, u) => {
  if (r.host !== u) fail("Only the host can do that.", 403);
};
const member = (r, u) => {
  if (!Object.hasOwn(r.players, u)) fail("You are not in this room.", 403);
};
const living = (r, u) => {
  member(r, u);
  if (!r.players[u].alive) fail("You are spectating this round.", 403);
};
const target = (r, id) => {
  if (
    typeof id !== "string" ||
    !Object.hasOwn(r.players, id) ||
    !r.players[id].alive
  )
    fail("Choose an active player.");
  return id;
};
const count = (arr) => {
  const m = new Map();
  for (const id of arr) if (id) m.set(id, (m.get(id) || 0) + 1);
  return m;
};
function majority(arr) {
  const a = [...count(arr)].sort((x, y) => y[1] - x[1]);
  return a.length && (!a[1] || a[0][1] > a[1][1]) ? a[0][0] : null;
}
const rolesPublic = (s) =>
  Object.fromEntries(Object.entries(s.roles).map(([id, role]) => [id, role]));
export function makeRoom(code, uid, name, game, now = Date.now()) {
  if (typeof game !== "string" || !Object.hasOwn(GAMES, game))
    fail("Choose a game.");
  name = clean(name, 20, "Nickname");
  return {
    room: /** @type {Room} */ ({
      code,
      game,
      host: uid,
      hostSeen: now,
      mode: "online",
      cup: null,
      packSize: 0,
      players: { [uid]: { name, alive: true, score: 0, seen: now } },
      order: [uid],
      phase: "lobby",
      phaseSeq: 0,
      round: 0,
      cycle: 0,
      deadline: 0,
      createdAt: now,
      expiresAt: now + 1800000,
      updatedAt: now,
      turn: null,
      question: null,
      feed: [],
      voted: [],
      result: null,
      notice: "The room is open.",
      settings: { rounds: 2, discussion: 90 },
    }),
    secret: emptySecret(),
    privateViews: {},
  };
}
function emptySecret() {
  return {
    pack: [],
    answers: {},
    entries: [],
    roles: {},
    word: null,
    category: null,
    location: null,
    votes: {},
    night: {},
    intel: {},
    lastWord: null,
    lastLocation: null,
  };
}
function addFeed(r, entry) {
  r.feed = [...r.feed.slice(-39), entry];
}
// Check only a word already visible to this sender. Otherwise rejection
// would tell a player when they had guessed another role's secret.
function checkClue(r, s, uid, text) {
  const role = s.roles[uid];
  const word =
    role === "Outlier"
      ? s.other
      : role === "Insider"
        ? s.word || s.location
        : null;
  const matching =
    r.game === "imposter" ? (r.options?.matching ?? "Synonyms") : "Normalized";
  if (word && revealsWord(word, text, matching))
    fail("Do not reveal the secret word.");
  return text;
}
function nextTurn(r, now) {
  const ids = r.clueOrder || alive(r);
  const current = ids.indexOf(r.turn);
  if (current === ids.length - 1 || current < 0) {
    r.cycle++;
    if (r.cycle > r.settings.rounds) {
      r.turn = null;
      r.question = null;
      r.notice = "Compare the clues and make your case.";
      phase(r, "discussion", r.settings.discussion, now);
      return;
    }
  }
  r.turn = ids[(current + 1) % ids.length];
  r.question = null;
  phase(
    r,
    r.game === "spyfall" ? "question" : "clue",
    durations[r.game === "spyfall" ? "question" : "clue"],
    now,
  );
}
function award(r, winners) {
  for (const id of r.order) {
    const p = r.players[id];
    if (p.watch) continue;
    if (winners.includes(id)) {
      p.score += r.options?.points || 1;
      p.streak = (p.streak || 0) + 1;
      p.best = Math.max(p.best || 0, p.streak);
    } else p.streak = 0;
  }
  if (r.cup && r.cup.left > 0) {
    for (const id of winners)
      r.cup.scores[id] = (r.cup.scores[id] || 0) + (r.options?.points || 1);
    r.cup.left--;
  }
}
function finish(r, s, team, reason, now) {
  const winners = r.order.filter((id) => {
    const role = s.roles[id];
    if (!role) return false;
    return r.game === "mafia"
      ? team === "mafia"
        ? role === "Mafia"
        : team === "town" && role !== "Mafia"
      : team === "outsider"
        ? role === "Imposter" || role === "Spy" || role === "Outlier"
        : role === "Insider";
  });
  award(r, winners);
  r.result = {
    tally: r.tally || [],
    team,
    reason,
    winners,
    roles: rolesPublic(s),
    ...(r.game === "mafia" ? s.report : {}),
    word: r.game === "near" ? s.word + " · Odd word: " + s.other : s.word,
    location: s.location,
  };
  r.turn = null;
  r.question = null;
  phase(r, "finished", 0, now);
  r.notice = reason;
}
function mafiaCheck(r, s, now) {
  const ids = alive(r),
    m = ids.filter((id) => s.roles[id] === "Mafia").length;
  if (!m) {
    finish(r, s, "town", "The town eliminated every mafia member.", now);
    return true;
  }
  if (m >= ids.length - m) {
    finish(r, s, "mafia", "The mafia control the city.", now);
    return true;
  }
  return false;
}
function startNight(r, s, now) {
  s.night = {};
  r.nominee = null;
  r.turn = null;
  phase(r, "night", durations.night, now);
  r.notice = "Night roles, make your move.";
}
function resolveNight(r, s, now) {
  r.notice = dawn(r.players, r.cycle, s, majority);
  addFeed(r, { type: "system", text: r.notice });
  if (mafiaCheck(r, s, now)) return;
  if (r.local) {
    // Everyone checks the morning report. A handoff just to investigators
    // would expose them, even on nights when they learned nothing.
    s.opening = {
      phase: "discussion",
      turn: null,
      notice: r.notice,
      duration: r.settings.discussion,
    };
    r.notice += " Survivors, check your cards in private before discussion.";
    phase(r, "reveal", 0, now);
    return;
  }
  phase(r, "discussion", r.settings.discussion, now);
}
function endDay(r, s, now) {
  if (mafiaCheck(r, s, now)) return;
  if (r.cycle >= MAX_DAYS) {
    finish(r, s, "draw", "Stalemate after 30 days. No points awarded.", now);
    return;
  }
  r.cycle++;
  startNight(r, s, now);
}
function resolveVote(r, s, now) {
  let id = majority(Object.values(s.votes));
  const totals = count(Object.values(s.votes));
  if (r.game === "mafia") recordBallot(r, s, totals);
  const best = Math.max(0, ...totals.values());
  if (!id && best && !r.runoff && r.options?.tie === "Revote") {
    r.runoff = [...totals]
      .filter(([, n]) => n === best)
      .map(([key]) => key)
      .sort();
    s.votes = {};
    phase(r, "vote", 45, now);
    r.notice = "Tie! Vote again between the leaders.";
    return;
  }
  if (r.options?.ballot === "Majority" && best * 2 <= alive(r).length)
    id = null;
  if (r.options?.anonymous === false)
    r.ballots = Object.entries(s.votes).map(([from, to]) => ({
      from: r.players[from].name,
      to: to ? r.players[to].name : "Pass",
    }));
  if (r.ballots && r.options?.anonymous === false)
    addFeed(r, {
      type: "system",
      text: r.ballots.map((x) => x.from + " → " + x.to).join(" · "),
    });
  const tally = [...count(Object.values(s.votes))].map(([uid, votes]) => ({
    name: r.players[uid]?.name || "Player",
    votes,
  }));
  tally.sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name));
  r.tally = tally;
  addFeed(r, {
    type: "system",
    text: tally.length
      ? `Ballot: ${tally.map((x) => `${x.name} ${x.votes}`).join(" · ")}`
      : "No votes cast.",
  });
  s.votes = {};
  if (r.game === "mafia") {
    if (id) {
      s.report.stats.votedOut++;
      r.players[id].alive = false;
      r.notice = `${r.players[id].name} was voted out.`;
    } else r.notice = "No deciding vote. Nobody was eliminated.";
    addFeed(r, { type: "system", text: r.notice });
    s.report.timeline.push(`Day ${r.cycle} · ${r.notice}`);
    if (id && r.options?.trial) {
      r.turn = id;
      r.notice += " One last statement before the city moves on.";
      phase(r, "lastWords", 20, now);
    } else endDay(r, s, now);
    return;
  }
  if (id && ["Outlier", "Imposter", "Spy"].includes(s.roles[id])) {
    if (r.game === "imposter") {
      r.turn = id;
      phase(r, "guess", durations.guess, now);
      r.notice = `${r.players[id].name} was caught! One last chance to guess the word.`;
      addFeed(r, { type: "system", text: r.notice });
    } else
      finish(
        r,
        s,
        "insiders",
        r.game === "near"
          ? "The odd word holder was identified."
          : "The spy was identified.",
        now,
      );
  } else
    finish(
      r,
      s,
      "outsider",
      id
        ? "The group accused an innocent player."
        : r.options?.ballot === "Majority"
          ? "No majority. The group failed to identify the outsider."
          : "No deciding vote. The group failed to identify the outsider.",
      now,
    );
}
function resolveGuess(r, s, now, guess) {
  r.players[r.turn].alive = false;
  r.turn = null;
  r.remainingImposters = alive(r).filter(
    (id) => s.roles[id] === "Imposter",
  ).length;
  const { team, reason } = guessOutcome(
    s.word,
    guess,
    r.options || {},
    r.remainingImposters,
  );
  if (team) return finish(r, s, team, reason, now);
  // Only the fact that the attempt failed is shared. Repeating the text
  // here would turn a failed guess into a private hint for a teammate.
  r.notice = reason;
  addFeed(r, { type: "system", text: reason });
  phase(r, "discussion", r.settings.discussion, now);
}
function startGame(r, s, now, rng) {
  const ids = shuffle(
    r.order.filter((id) => !r.players[id].watch),
    rng,
  );
  for (const id of r.order) r.players[id].alive = !r.players[id].watch;
  r.ballots = null;
  for (const id of r.order) r.players[id].ready = false;
  r.runoff = null;
  if (ids.length < GAMES[r.game].min)
    fail(`At least ${GAMES[r.game].min} players are required.`);
  r.tally = [];
  r.task = null;
  r.round++;
  r.cycle = 1;
  r.feed = [];
  r.result = null;
  r.question = null;
  r.notice = "Roles are ready.";
  for (const id of ids) r.players[id].alive = true;
  const lastWord = s.lastWord,
    lastLocation = s.lastLocation;
  Object.assign(s, emptySecret(), {
    lastWord,
    lastLocation,
    pack: s.pack || [],
  });
  if (Object.hasOwn(arcade, r.game)) {
    s.history ??= {};
    const used = s.history[r.game] || [];
    const { reset, source, task, answer, hint } = challenge(
      r.game,
      s.pack,
      s.previous,
      rng,
      shuffle,
      r.options,
      used,
    );
    s.history[r.game] = [...(reset ? [] : used), source].slice(-32);
    s.previous = source;
    s.solution = answer;
    s.hint = hint;
    r.task = task;
    r.notice = arcade[r.game].description;
    phase(
      r,
      r.game === "memory" ? "study" : "play",
      r.game === "memory" ? 6 : 60,
      now,
    );
    return;
  }
  if (r.game === "mafia") {
    const max = mafiaLimit(ids.length);
    if (r.options?.mafia > max)
      fail(`Choose at most ${max} Mafia for ${ids.length} active players.`);
    s.roles = assignMafia(ids, r.options, s.previousMafia, rng);
    s.previousMafia = { ...s.roles };
    s.report = newReport();
    startNight(r, s, now);
  } else {
    const count =
      r.game === "imposter"
        ? imposterCount(ids.length, r.options?.imposters)
        : 1;
    if (count * 3 > ids.length)
      fail(
        `Choose fewer imposters or invite at least ${count * 3} active players.`,
      );
    s.outsiders ??= {};
    const selected = chooseOutsiders(
      ids,
      s.outsiders[r.game] || {},
      count,
      rng,
    );
    s.outsiders[r.game] = selected;
    const outsider =
      r.game === "near"
        ? "Outlier"
        : r.game === "imposter"
          ? "Imposter"
          : "Spy";
    for (const id of ids)
      s.roles[id] = Object.hasOwn(selected, id) ? outsider : "Insider";
    if (r.game === "near") {
      const pair = freshPick(s, "near", nearPairs, rng);
      [s.word, s.other] = shuffle(pair.split("|"), rng);
      r.notice = "Give a clue. You might have the odd word.";
    } else if (r.game === "imposter") {
      r.imposterCount = count;
      r.remainingImposters = count;
      s.history ??= {};
      const draw = drawWord(
        r.options || {},
        s.pack,
        s.history.imposter || [],
        s.lastWord,
        rng,
      );
      s.history.imposter = draw.history;
      s.word = draw.word;
      s.category = s.pack.length ? s.packCategory || "Custom" : draw.category;
      s.lastWord = s.word;
      if (r.options?.freeClues) {
        r.clueOrder = [];
        r.turn = null;
        r.notice = "Give clues in any order. Discuss before voting.";
        phase(r, "discussion", r.settings.discussion, now);
        return;
      }
      r.notice = "Give one short clue without saying the word.";
    } else {
      s.location = freshPick(s, "spyfall", LOCATIONS, rng);
      s.lastLocation = s.location;
    }
    // Never derive a public order from the private role shuffle.
    r.clueOrder =
      r.options?.randomFirst === false ? alive(r) : shuffle(alive(r), rng);
    r.turn = r.clueOrder[0];
    phase(
      r,
      r.game === "spyfall" ? "question" : "clue",
      durations[r.game === "spyfall" ? "question" : "clue"],
      now,
    );
  }
}
function conclude(r, s, winners, now, tally = []) {
  award(r, winners);
  if (r.game === "crowd") {
    const values = Object.values(s.answers).map(Number);
    s.hint =
      values.length < 2
        ? "Need at least two answers."
        : "Target " +
          (
            (2 * values.reduce((a, b) => a + b, 0)) /
            (3 * values.length)
          ).toFixed(2) +
          ".";
  }
  const responses =
    r.game === "likely"
      ? []
      : Object.entries(s.answers).map(([id, value]) => ({
          name: r.players[id].name,
          value,
        }));
  r.result = {
    winners,
    roles: {},
    responses,
    tally: tally.sort(
      (a, b) => b.votes - a.votes || a.name.localeCompare(b.name),
    ),
    word: s.solution,
    reason: [
      s.hint,
      winners.length
        ? winners.map((id) => r.players[id].name).join(", ") + " scored!"
        : "No points this round.",
    ]
      .filter(Boolean)
      .join(" · "),
  };
  phase(r, "finished", 0, now);
}
function resolveArcade(r, s, now, rng) {
  if (r.game === "bluff") {
    if (r.phase === "judge") {
      const won = new Set();
      for (const [uid, index] of Object.entries(s.votes))
        won.add(s.entries[Number(index)] ?? uid);
      conclude(r, s, [...won], now);
      return;
    }
    const ids = evaluate("category", s.answers).filter(
      (id) => normalizeAnswer(s.answers[id]) !== normalizeAnswer(s.solution),
    );
    if (ids.length < 2) {
      s.hint = "Need two different bluffs.";
      conclude(r, s, [], now);
      return;
    }
    s.entries = shuffle([...ids, null], rng);
    r.task = {
      title: r.task.title,
      kind: "judge",
      options: s.entries.map((id) =>
        id === null ? s.solution : s.answers[id],
      ),
    };
    r.notice = "Spot the real definition. You can’t vote for your own bluff.";
    phase(r, "judge", 45, now);
    return;
  }
  if (r.phase === "judge" || r.game === "likely") {
    const counts = [
      ...count(Object.values(r.phase === "judge" ? s.votes : s.answers)),
    ];
    const best = Math.max(1, ...counts.map(([, n]) => n));
    const owner = (x) => (r.phase === "judge" ? s.entries[Number(x)] : x);
    const tally = counts.map(([x, votes]) => ({
      name: r.players[owner(x)].name,
      votes,
    }));
    conclude(
      r,
      s,
      counts.filter(([, n]) => n === best).map(([x]) => owner(x)),
      now,
      tally,
    );
    return;
  }
  if (r.game === "wrong" || r.game === "caption" || r.game === "category") {
    const ids =
      r.game === "category"
        ? evaluate("category", s.answers)
        : Object.keys(s.answers);
    if (ids.length < 2) {
      conclude(r, s, ids, now);
      return;
    }
    s.entries = shuffle(ids, rng);
    r.task = {
      title: "Pick your favorite",
      kind: "judge",
      options: s.entries.map((id) => s.answers[id]),
    };
    phase(r, "judge", 45, now);
    return;
  }
  conclude(r, s, evaluate(r.game, s.answers, s.solution), now);
}
function submit(r, s, uid, data, now, rng) {
  living(r, uid);
  if (
    !["play", "judge"].includes(r.phase) ||
    (r.deadline && now >= r.deadline) ||
    r.voted.includes(uid)
  )
    fail("Submission closed.");
  if (data.pass === true) {
    r.voted.push(uid);
    if (r.voted.length === alive(r).length) resolveArcade(r, s, now, rng);
    return;
  }
  const value = clean(data.text, 96, "Answer");
  if (r.phase === "judge") {
    if (!s.entries.some((id, i) => String(i) === value && id !== uid))
      fail("Choose another entry.");
    s.votes[uid] = value;
  } else {
    if (r.game === "likely") {
      target(r, value);
      if (value === uid) fail("Choose someone else.");
    }
    if (r.task.options.length && !r.task.options.includes(value))
      fail("Choose a listed option.");
    if (r.task.kind === "number" && !/^-?\d{1,12}(\.\d{1,6})?$/.test(value))
      fail("Enter a number.");
    if (r.game === "crowd" && !/^(100|[1-9]?\d)$/.test(value))
      fail("Choose a whole number from 0 to 100.");
    if (
      r.task.kind === "digits" &&
      !(r.options?.difficulty === "Hard" ? /^\d{9}$/ : /^\d{7}$/).test(value)
    )
      fail("Enter all the digits.");
    s.answers[uid] = value;
  }
  r.voted.push(uid);
  if (r.voted.length === alive(r).length) resolveArcade(r, s, now, rng);
}
// Prepare the opening turn once. Its clock starts when the table is ready.
function deal(r, s, now, rng, reveal) {
  startGame(r, s, now, rng);
  s.opening = null;
  if (!reveal || Object.hasOwn(arcade, r.game)) return;
  s.opening = {
    phase: r.phase,
    turn: r.turn,
    notice: r.notice,
    duration: r.duration,
  };
  r.turn = null;
  r.notice = "Check your card in private. Hide it when you’re ready.";
  phase(r, "reveal", 45, now);
}
function advance(r, s, now, rng) {
  switch (r.phase) {
    case "reveal": {
      const opening = s.opening;
      r.turn = opening.turn;
      r.notice = opening.notice;
      phase(r, opening.phase, opening.duration, now);
      s.opening = null;
      break;
    }
    case "study":
      r.task.title = "Recall the digits";
      phase(r, "play", 40, now);
      break;
    case "play":
    case "judge":
      resolveArcade(r, s, now, rng);
      break;
    case "clue":
      addFeed(r, {
        type: "system",
        text: `${r.players[r.turn].name} skipped a clue.`,
      });
      nextTurn(r, now);
      break;
    case "question":
    case "answer":
      addFeed(r, { type: "system", text: "Question turn skipped." });
      nextTurn(r, now);
      break;
    case "lastWords":
      endDay(r, s, now);
      break;
    case "defence":
    case "discussion":
      if (r.game === "mafia" && r.phase === "discussion" && r.nominee) {
        r.turn = r.nominee;
        r.notice = `${r.players[r.turn].name} has the floor. Listen to their defence before voting.`;
        phase(r, "defence", 30, now);
        break;
      }
      r.turn = null;
      s.votes = {};
      r.notice =
        r.options?.anonymous === false
          ? "Named ballot · choices revealed after voting."
          : "Cast your secret ballot.";
      phase(r, "vote", durations.vote, now);
      break;
    case "vote":
      resolveVote(r, s, now);
      break;
    case "night":
      resolveNight(r, s, now);
      break;
    case "guess":
      resolveGuess(r, s, now, null);
      break;
    default:
      fail("This phase cannot advance.");
  }
}
/** @param {Room} r */
export function privateViews(r, s) {
  return Object.fromEntries(
    r.order.map((id) => {
      const role = s.roles[id] || null;
      return [
        id,
        {
          ownEntry: r.phase === "judge" ? s.entries.indexOf(id) : -1,
          judgeSeq: r.phase === "judge" ? r.phaseSeq : null,
          round: r.round,
          role: r.game === "near" && role ? "Your word" : role,
          word:
            role === "Outlier" ? s.other : role === "Insider" ? s.word : null,
          category:
            r.game === "imposter" &&
            (role === "Insider" || (role === "Imposter" && r.options?.hintMode))
              ? s.category
              : null,
          location: role === "Insider" ? s.location : null,
          teammates:
            role === "Mafia" && r.players[id].alive
              ? r.order.filter((x) => x !== id && s.roles[x] === "Mafia")
              : [],
          plans: mafiaPlans(r, s, id),
          intel: r.players[id].alive ? s.intel[id] || [] : [],
          nightActed: r.phase === "night" && Object.hasOwn(s.night, id),
          nightSeq: r.phase === "night" ? r.phaseSeq : null,
        },
      ];
    }),
  );
}
/** @param {Room} room */
export function applyAction(
  room,
  secret,
  uid,
  action,
  data = {},
  now = Date.now(),
  rng = randomInt,
) {
  const r = structuredClone(room),
    s = structuredClone(secret);
  if (now >= r.expiresAt) fail("This room has expired.", 410);
  // Older rooms in progress predate the private match report.
  if (r.game === "mafia" && r.phase !== "lobby") s.report ??= newReport();
  if (action === "resume") member(r, uid);
  if (action === "join" || action === "resume") {
    if (Object.hasOwn(r.players, uid)) {
      if (now - (r.players[uid].seen || 0) > 55000 || !r.players[uid].seen) {
        r.players[uid].seen = now;
        if (r.host === uid) r.hostSeen = now;
        r.updatedAt = now;
      }
      return { room: r, secret: s, privateViews: privateViews(r, s) };
    }
    if (r.banned?.includes(uid)) fail("Removed from this room.", 403);
    if (r.phase !== "lobby")
      fail("A game is in progress. Wait for the next lobby.", 409);
    if (r.locked) fail("The host locked the room.", 403);
    if (r.order.length >= (r.options?.capacity || GAMES[r.game].max))
      fail("Room is full.", 409);
    const name = clean(data.name, 20, "Nickname");
    if (
      r.order.some(
        (id) => normalizeAnswer(r.players[id].name) === normalizeAnswer(name),
      )
    )
      fail("That nickname is taken.");
    r.players[uid] = { name, alive: true, score: 0, seen: now };
    r.order.push(uid);
    r.notice = `${name} joined.`;
  } else {
    member(r, uid);
    if (!["pulse", "away"].includes(action) && data.seq !== r.phaseSeq)
      fail("The game has moved on. Try again.", 409);
    if (
      r.paused &&
      ![
        "continue",
        "cancel",
        "close",
        "transfer",
        "away",
        "pulse",
        "claim",
        "longer",
        "restart",
      ].includes(action)
    )
      fail("Game paused.");
    if (action === "chat" && now - (r.players[uid].lastChat ?? -Infinity) < 900)
      fail("Slow down and try again.", 429);
    if (action === "chat") {
      r.players[uid].lastChat = now;
    }
    if (action !== "night") {
      if (action === "pulse" && now - (r.players[uid].seen || 0) < 55000)
        fail("Already active.", 429);
      r.players[uid].seen = action === "away" ? 0 : now;
      if (r.host === uid) r.hostSeen = action === "away" ? 0 : now;
    }
    switch (action) {
      case "options":
      case "lock":
        host(r, uid);
        if (r.phase !== "lobby") fail("Settings are locked.");
        if (action === "options") {
          r.options = options(data, r.order.length, GAMES[r.game].min, fail);
          r.settings.discussion = r.options.discussion;
        } else r.locked = !r.locked;
        r.phaseSeq++;
        break;
      case "seat":
        if (r.phase !== "lobby") fail("Return to the lobby first.");
        r.players[uid].watch = data.watch === true;
        r.players[uid].ready = data.ready === true && !r.players[uid].watch;
        break;
      case "close":
        host(r, uid);
        r.expiresAt = now;
        r.deadline = 0;
        r.phaseSeq++;
        break;
      case "longer":
        host(r, uid);
        if (r.bonus || r.expiresAt >= r.createdAt + 21600000)
          fail("No more room extensions.");
        r.bonus = 900000;
        r.expiresAt = Math.min(r.expiresAt + r.bonus, r.createdAt + 21600000);
        break;
      case "pause":
      case "continue":
      case "more":
      case "skip":
      case "restart":
        host(r, uid);
        if (["lobby", "finished"].includes(r.phase)) fail("No active round.");
        if (action === "restart") {
          deal(r, s, now, rng, data.reveal === true);
          break;
        }
        if (action === "skip") {
          advance(r, s, now, rng);
          break;
        }
        if (action === "continue") {
          if (!r.paused) fail("Round is already running.");
          r.deadline = r.paused.left ? now + r.paused.left : 0;
          r.paused = null;
        } else {
          if (r.deadline && now >= r.deadline) fail("Time expired.");
          if (action === "more") {
            if (!r.deadline || r.extra >= 3) fail("No more time extensions.");
            r.deadline += 15000;
            r.extra = (r.extra || 0) + 1;
          } else {
            r.paused = { left: r.deadline ? r.deadline - now : 0 };
            r.deadline = 0;
          }
        }
        r.phaseSeq++;
        break;
      case "rematch":
        host(r, uid);
        if (r.phase !== "finished") fail("Finish the round first.");
        deal(r, s, now, rng, data.reveal === true);
        break;
      case "pulse":
      case "away":
        break;
      case "claim":
        if (uid === r.host || now - (r.hostSeen ?? r.updatedAt) < 150000)
          fail("Host is still active.");
        r.host = uid;
        r.hostSeen = now;
        break;
      case "submit":
        submit(r, s, uid, data, now, rng);
        break;
      case "game":
      case "pack":
      case "cup":
      case "mode":
        host(r, uid);
        if (r.phase !== "lobby") fail("Return to the lobby first.");
        if (action === "game") {
          if (typeof data.game !== "string" || !Object.hasOwn(GAMES, data.game))
            fail("Choose a game.");
          r.game = data.game;
          if (
            r.options &&
            ["math", "memory"].includes(r.game) &&
            !["Normal", "Hard"].includes(r.options.difficulty)
          )
            r.options.difficulty = "Normal";
          if (r.options)
            r.options.capacity = Math.max(
              r.options.capacity,
              GAMES[r.game].min,
            );
          for (const id of r.order) r.players[id].ready = false;
          s.pack = [];
          s.packCategory = null;
          s.previous = null;
          r.packSize = 0;
        } else if (action === "mode") {
          if (!["party", "online"].includes(data.mode)) fail("Invalid mode.");
          r.mode = data.mode;
        } else if (action === "cup") {
          if (r.cup?.left) fail("Cup in progress.");
          r.cup = { scores: {}, left: 3 };
        } else {
          if (
            !packGames.includes(r.game) ||
            !Array.isArray(data.items) ||
            data.items.length > 15
          )
            fail("Invalid pack.");
          s.pack = data.items.map((v) => clean(v, 48, "Prompt"));
          if (r.game === "imposter") {
            s.packCategory =
              s.pack.length && data.category != null && data.category !== ""
                ? clean(data.category, 32, "Category")
                : null;
            if (
              s.pack.length &&
              (s.pack.length < 3 ||
                s.pack.some((w) => !/[\p{L}\p{N}]/u.test(w)))
            )
              fail("Enter at least three words containing letters or digits.");
            const words = new Set(s.pack.map(normalizeWord));
            if (words.size !== s.pack.length) fail("Remove duplicate prompts.");
            if (s.packCategory && words.has(normalizeWord(s.packCategory)))
              fail("Choose a category different from the answers.");
          }
          if (
            r.game === "scramble" &&
            s.pack.some((v) => !/^([a-z])(?!\1+$)[a-z]{2,17}$/i.test(v))
          )
            fail("Use 3–18 letters with at least two different letters.");
          if (new Set(s.pack.map(normalizeAnswer)).size !== s.pack.length)
            fail("Remove duplicate prompts.");
          r.packSize = s.pack.length;
        }
        r.phaseSeq++;
        break;
      case "cancel":
        host(r, uid);
        if (["finished", "lobby"].includes(r.phase))
          fail("No round in progress.");
        r.result = {
          roles: rolesPublic(s),
          winners: [],
          reason: "Round cancelled. No points awarded.",
          cancelled: true,
        };
        phase(r, "finished", 0, now);
        break;
      case "settings":
        host(r, uid);
        if (r.phase !== "lobby") fail("Settings are locked.");
        if (
          ![1, 2, 3].includes(data.rounds) ||
          !Number.isInteger(data.discussion) ||
          data.discussion < 5 ||
          data.discussion > 600
        )
          fail("Invalid settings.");
        if (r.options) r.options.discussion = data.discussion;
        r.settings = { rounds: data.rounds, discussion: data.discussion };
        r.phaseSeq++;
        break;
      case "start":
        host(r, uid);
        if (r.phase !== "lobby") fail("Return to the lobby first.");
        deal(r, s, now, rng, data.reveal === true);
        break;
      case "ack":
        living(r, uid);
        if (r.phase !== "reveal" || r.voted.includes(uid))
          fail("Card check closed.");
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        r.voted.push(uid);
        if (r.voted.length === alive(r).length) advance(r, s, now, rng);
        break;
      case "reset":
        host(r, uid);
        if (r.phase !== "finished") fail("Finish the round first.");
        for (const id of r.order) r.players[id].alive = true;
        if (r.game === "mafia") {
          s.report = null;
          r.nominee = null;
        }
        Object.assign(s, emptySecret(), {
          lastWord: s.lastWord,
          lastLocation: s.lastLocation,
          pack: s.pack || [],
        });
        s.solution = null;
        s.hint = null;
        r.clueOrder = null;
        r.ballots = null;
        r.imposterCount = null;
        r.remainingImposters = null;
        r.task = null;
        r.tally = [];
        r.result = null;
        r.feed = [];
        r.turn = null;
        r.question = null;
        r.notice = "Ready for another round.";
        phase(r, "lobby", 0, now);
        break;
      case "transfer":
        host(r, uid);
        if (!r.order.includes(data.target) || data.target === uid)
          fail("Select another player.");
        r.host = data.target;
        r.hostSeen = now;
        break;
      case "kick":
        host(r, uid);
        if (!["lobby", "finished"].includes(r.phase))
          fail("You can remove players between rounds.");
        if (!r.order.includes(data.target) || data.target === uid)
          fail("Select another player.");
        if (data.block === true)
          r.banned = [...(r.banned || []).slice(-31), data.target];
        delete r.players[data.target];
        delete s.roles[data.target];
        delete s.intel[data.target];
        r.order = r.order.filter((id) => id !== data.target);
        break;
      case "leave":
        if (!["lobby", "finished"].includes(r.phase))
          fail(
            "You can exit to the hub and reconnect, or leave permanently between rounds.",
          );
        delete r.players[uid];
        delete s.roles[uid];
        delete s.intel[uid];
        r.order = r.order.filter((id) => id !== uid);
        if (r.host === uid) {
          r.host = r.order[0] || null;
          r.hostSeen = now;
        }
        if (!r.order.length) r.expiresAt = now;
        break;
      case "advance":
        if (!r.deadline && !(r.phase === "discussion" && uid === r.host))
          fail("No active timer.");
        if (now < r.deadline && (r.phase !== "discussion" || uid !== r.host))
          fail("The timer is still running.");
        advance(r, s, now, rng);
        break;
      case "clue":
        living(r, uid);
        if (r.phase !== "clue" || r.turn !== uid)
          fail("It is not your clue turn.");
        if (r.deadline && now >= r.deadline)
          fail("Time expired. Advance the phase.");
        {
          const text =
            r.mode === "party" && data.spoken === true
              ? "Gave a clue aloud"
              : checkClue(r, s, uid, clean(data.text, 100, "Clue"));
          addFeed(r, { type: "clue", name: r.players[uid].name, text });
          nextTurn(r, now);
        }
        break;
      case "question":
        living(r, uid);
        if (r.phase !== "question" || r.turn !== uid)
          fail("It is not your question turn.");
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        {
          const id = target(r, data.target);
          if (id === uid) fail("Ask someone else.");
          const text = checkClue(r, s, uid, clean(data.text, 180, "Question"));
          r.question = { from: uid, to: id, text };
          addFeed(r, {
            type: "question",
            name: r.players[uid].name,
            text: `→ ${r.players[id].name}: ${text}`,
          });
          phase(r, "answer", durations.answer, now);
        }
        break;
      case "answer":
        living(r, uid);
        if (r.phase !== "answer" || r.question?.to !== uid)
          fail("It is not your answer turn.");
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        addFeed(r, {
          type: "answer",
          name: r.players[uid].name,
          text: checkClue(r, s, uid, clean(data.text, 180, "Answer")),
        });
        nextTurn(r, now);
        break;
      case "chat":
        living(r, uid);
        if (r.phase !== "discussion") fail("Chat opens during discussion.");
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        addFeed(r, {
          type: "chat",
          name: r.players[uid].name,
          text: checkClue(r, s, uid, clean(data.text, 240, "Message")),
        });
        break;
      case "vote":
        living(r, uid);
        if (r.phase !== "vote") fail("Voting is not open.");
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        if (Object.hasOwn(s.votes, uid) && !r.options?.changes)
          fail("Your ballot is already locked.");
        {
          const id = data.pass === true ? null : target(r, data.target);
          if (id && r.runoff && !r.runoff.includes(id))
            fail("Choose a finalist.");
          if (id === uid) fail("You cannot vote for yourself.");
          s.votes[uid] = id;
          if (!r.voted.includes(uid)) r.voted.push(uid);
          if (r.voted.length === alive(r).length) resolveVote(r, s, now);
        }
        break;
      case "guess":
        living(r, uid);
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        if (
          r.game === "imposter" &&
          r.phase === "guess" &&
          r.turn === uid &&
          s.roles[uid] === "Imposter"
        ) {
          resolveGuess(r, s, now, clean(data.text, 80, "Guess"));
        } else if (
          r.game === "spyfall" &&
          ["question", "answer", "discussion"].includes(r.phase) &&
          s.roles[uid] === "Spy"
        ) {
          const guess = clean(data.text, 80, "Location");
          if (!LOCATIONS.includes(guess)) fail("Choose a listed location.");
          const correct = guess === s.location;
          finish(
            r,
            s,
            correct ? "outsider" : "insiders",
            correct
              ? "The spy guessed the location!"
              : "The spy guessed the wrong location.",
            now,
          );
        } else fail("You cannot guess right now.");
        break;
      case "nominate": {
        if (r.game !== "mafia" || r.phase !== "discussion" || !r.options?.trial)
          fail("Nominations are closed.");
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        if (r.local) host(r, uid);
        else living(r, uid);
        if (r.nominee) fail("Someone has already been nominated today.");
        const id = target(r, data.target);
        if (!r.local && id === uid) fail("Nominate another player.");
        const by = r.local ? "The table" : r.players[uid].name;
        const reason = data.text
          ? " " + clean(data.text, 180, "Accusation")
          : "";
        const text = `${by} nominated ${r.players[id].name}.${reason}`;
        r.nominee = id;
        addFeed(r, { type: "system", text });
        s.report.timeline.push(`Day ${r.cycle} · ${text}`);
        break;
      }
      case "speech": {
        if (
          r.game !== "mafia" ||
          !["defence", "lastWords"].includes(r.phase) ||
          uid !== r.turn
        )
          fail("It is not your turn to speak.");
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        const label = r.phase === "defence" ? "Defence" : "Last words";
        const message =
          data.pass === true ? "" : " · " + clean(data.text, 240, "Statement");
        const text = `${label} · ${r.players[uid].name}${message}`;
        addFeed(r, { type: "system", text });
        s.report.timeline.push(`Day ${r.cycle} · ${text}`);
        advance(r, s, now, rng);
        break;
      }
      case "night":
        living(r, uid);
        if (r.phase !== "night") fail("Night actions are closed.");
        if (r.deadline && now >= r.deadline) fail("Time expired.");
        {
          if (Object.hasOwn(s.night, uid)) fail("Your action is locked.");
          // Everyone taps in a shared room, so sitting idle cannot identify a Citizen.
          const shared = !r.local && r.mode === "party";
          if (shared && s.roles[uid] === "Citizen") {
            if (data.pass !== true || data.target != null)
              fail("Your role sleeps tonight.");
            s.night[uid] = null;
          } else {
            const id = target(r, data.target);
            validateNight(s.roles, uid, id, fail);
            s.night[uid] = id;
          }
          if (
            !r.local &&
            alive(r)
              .filter((x) => shared || wakesAtNight(s.roles[x]))
              .every((x) => Object.hasOwn(s.night, x))
          )
            resolveNight(r, s, now);
        }
        break;
      default:
        fail("Unknown action.");
    }
  }
  if (action !== "night" || room.phaseSeq !== r.phaseSeq)
    refreshExpiry(r, now, action);
  r.updatedAt = now;
  return { room: r, secret: s, privateViews: privateViews(r, s) };
}
