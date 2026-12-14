/**
 * @typedef {"Mafia" | "Citizen" | "Doctor" | "Detective" | "Bodyguard" | "Tracker"} MafiaRole
 * @typedef {Record<string, MafiaRole>} Roles
 * @typedef {{name: string, cycle: number} & ({mafia: boolean} | {active: boolean})} Observation
 * @typedef {{name: string, alive: boolean}} Seat
 * @typedef {{roles: Roles, night: Record<string,string|null>, votes: Record<string,string|null>, intel: Record<string,Observation[]>, report: ReturnType<typeof newReport>}} Match
 */

export const MAX_DAYS = 30;

// Do not let the Mafia reach parity on the opening night.
export function mafiaLimit(size) {
  return Math.min(3, Math.floor((size - 1) / 3));
}

export function mafiaCount(size, requested = 0) {
  return requested || (size >= 11 ? 3 : size >= 8 ? 2 : 1);
}

/**
 * Start with shuffled seats. On a rematch, usually redraw repeated special
 * roles. Keep every assignment possible so old roles cannot prove innocence.
 * @param {string[]} seats
 * @param {{mafia?: number, bodyguard?: boolean, tracker?: boolean}} options
 * @param {Roles} previous
 * @param {(n: number) => number} rng
 * @returns {Roles}
 */
export function assignMafia(seats, options = {}, previous = {}, rng) {
  const pool = [...seats];
  const count = mafiaCount(pool.length, options.mafia);
  /** @type {MafiaRole[]} */
  const special = [...Array(count).fill("Mafia"), "Doctor", "Detective"];
  if (options.bodyguard) special.push("Bodyguard");
  if (options.tracker) special.push("Tracker");
  /** @type {Roles} */
  const roles = {};
  for (const role of special) {
    let index = 0;
    if (previous[pool[0]] === role && rng(4) !== 3) {
      const alternative = pool.findIndex((id) => previous[id] !== role);
      if (alternative > 0) index = alternative;
    }
    roles[pool.splice(index, 1)[0]] = role;
  }
  for (const id of pool) roles[id] = "Citizen";
  return roles;
}

export function newReport() {
  return {
    /** @type {string[]} */
    timeline: [],
    stats: {
      nights: 0,
      saves: 0,
      investigations: 0,
      tracks: 0,
      votes: 0,
      abstentions: 0,
      nightDeaths: 0,
      votedOut: 0,
    },
  };
}

/** @param {MafiaRole} role */
export function wakesAtNight(role) {
  return ["Mafia", "Doctor", "Detective", "Bodyguard", "Tracker"].includes(
    role,
  );
}

/** @param {Roles} roles */
export function validateNight(roles, actor, target, fail) {
  const role = roles[actor];
  if (!wakesAtNight(role)) fail("Your role sleeps tonight.");
  if (role === "Mafia" && roles[target] === "Mafia")
    fail("Mafia cannot target their teammates.");
  if (role !== "Doctor" && actor === target)
    fail(
      role === "Detective"
        ? "Investigate someone else."
        : "Choose another player.",
    );
}

/**
 * Only living teammates see each other's commitments. They are never
 * published in the room document or copied into the post-game recap.
 * @param {Match} s
 */
export function mafiaPlans(r, s, id) {
  if (r.phase !== "night" || s.roles[id] !== "Mafia" || !r.players[id].alive)
    return [];
  return r.order
    .filter(
      (from) =>
        from !== id &&
        r.players[from].alive &&
        s.roles[from] === "Mafia" &&
        Object.hasOwn(s.night, from),
    )
    .map((from) => ({ from, to: s.night[from] }));
}

/**
 * Resolve from a single snapshot, independent of submission order. A doctor
 * can either save the original victim or protect an intercepting bodyguard.
 * A dead investigator never receives new intelligence.
 * @param {Record<string,Seat>} players
 * @param {number} cycle
 * @param {Match} s
 * @param {(votes: string[]) => string|null} plurality
 */
export function dawn(players, cycle, s, plurality) {
  const { roles, night, intel } = s;
  const { stats, timeline } = s.report;
  const live = Object.keys(roles).filter((id) => players[id].alive);
  const find = (role) => live.find((id) => roles[id] === role);
  const mafia = live.filter((id) => roles[id] === "Mafia");
  const victim = plurality(mafia.map((id) => night[id]).filter(Boolean));
  const doctor = find("Doctor");
  const protectedId = doctor && night[doctor];
  const guard = find("Bodyguard");
  let death = victim;
  let effect = victim ? "" : "No attack.";
  if (victim && victim === protectedId) {
    death = null;
    effect = "The Doctor prevented an elimination.";
  } else if (victim && guard && night[guard] === victim) {
    death = guard === protectedId ? null : guard;
    effect = death
      ? "The Bodyguard intercepted the attack."
      : "The Doctor saved the intercepting Bodyguard.";
  }
  stats.nights++;
  if (victim && death !== victim) stats.saves++;
  if (death) {
    players[death].alive = false;
    stats.nightDeaths++;
  }
  for (const role of ["Detective", "Tracker"]) {
    const actor = find(role);
    if (!actor || !night[actor]) continue;
    const target = night[actor];
    const detective = role === "Detective";
    stats[detective ? "investigations" : "tracks"]++;
    if (death === actor) continue;
    const result = detective
      ? { mafia: roles[target] === "Mafia" }
      : { active: Boolean(night[target]) };
    (intel[actor] ??= []).push({
      name: players[target].name,
      cycle,
      ...result,
    });
  }
  const notice = death
    ? `${players[death].name} was eliminated overnight.`
    : "Everyone survived the night.";
  timeline.push(`Night ${cycle} · ${notice} ${effect}`.trim());
  return notice;
}

/** @param {Match} s */
export function recordBallot(r, s, totals) {
  const { timeline, stats } = s.report;
  const counts = r.order
    .filter((id) => totals.has(id))
    .map((id) => `${r.players[id].name} ${totals.get(id)}`);
  const passes = Object.values(s.votes).filter((id) => id === null).length;
  stats.abstentions += passes;
  stats.votes += Object.keys(s.votes).length - passes;
  if (passes) counts.push(`${passes} abstained`);
  const type = r.runoff ? "Runoff" : "Vote";
  timeline.push(
    `Day ${r.cycle} · ${type} · ${counts.join(", ") || "No ballots"}`,
  );
}
