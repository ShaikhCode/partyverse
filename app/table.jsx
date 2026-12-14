import { useEffect, useState } from "react";
import {
  defaults,
  choices,
  presets,
  packs,
  timers,
} from "../lib/party-rules.mjs";
import { GAMES } from "../lib/catalog.mjs";
import { arcade } from "../lib/arcade.mjs";
import { remember } from "./session";
import { mafiaCount, mafiaLimit } from "../lib/mafia.mjs";
import { imposterCount } from "../lib/word-categories.mjs";

const labels = {
  category: "Word category",
  clue: "Each clue",
  play: "Each answer",
  vote: "Vote",
  reveal: "Read cards",
  discussion: "Discussion",
  question: "Ask",
  answer: "Reply",
  study: "Memorize",
  judge: "Judging",
  defence: "Defence",
  lastWords: "Final words",
  night: "Night",
  guess: "Final guess",
  capacity: "Seat limit",
  idle: "Idle minutes",
  mafia: "Mafia players",
  imposters: "Imposters",
  points: "Points per win",
  difficulty: "Difficulty",
  matching: "Accept guesses",
  ballot: "Winning vote",
  tie: "Tied ballot",
  language: "Prompt language",
  manual: "Unlimited time",
  anonymous: "Keep ballots private",
  changes: "Allow edits until everyone votes",
  randomFirst: "Shuffle turn order",
  hintMode: "Give imposters a category hint",
  freeClues: "Free discussion instead of turns",
  bodyguard: "Bodyguard",
  tracker: "Tracker",
  trial: "Nominations, defence & final words",
};
export function SetupSummary({ room, seats }) {
  const o = room.options || {};
  if (room.game === "imposter") {
    const count = imposterCount(seats, o.imposters);
    return (
      <p className="lineup">
        {count} {count === 1 ? "imposter" : "imposters"} ·{" "}
        {o.hintMode ? "Category hints" : "No hints"} ·{" "}
        {room.packSize ? "Custom words" : o.category || "Mixed"} ·{" "}
        {o.freeClues
          ? "Free discussion"
          : room.settings.rounds +
            " clue " +
            (room.settings.rounds === 1 ? "round" : "rounds")}
      </p>
    );
  }
  if (room.game !== "mafia") return null;
  const n = mafiaCount(seats, o.mafia);
  const citizens = seats - n - 2 - Number(!!o.bodyguard) - Number(!!o.tracker);
  return (
    <p className="lineup">
      {n} Mafia · Doctor · Detective{o.bodyguard ? " · Bodyguard" : ""}
      {o.tracker ? " · Tracker" : ""}
      {citizens > 0
        ? " · " + citizens + " Citizen" + (citizens > 1 ? "s" : "")
        : ""}
    </p>
  );
}
export function Tuning({ room, local, busy, act, onDirty }) {
  const [draft, setDraft] = useState(null);
  const [saved, save] = useState(false);
  const baseline = {
    ...defaults,
    manual: local,
    ...room.options,
    discussion: room.settings.discussion,
  };
  const value = draft || baseline;
  const game = room.game;
  const social = !arcade[game],
    mafia = game === "mafia",
    imp = game === "imposter";
  const seats = room.order.filter((id) => !room.players[id].watch).length;
  const fields = [
    ...(imp
      ? [
          "imposters",
          ...(!room.packSize ? ["category", "difficulty"] : []),
          "hintMode",
          "freeClues",
          "matching",
        ]
      : []),
    ...(mafia ? ["mafia", "bodyguard", "tracker", "trial"] : []),
    ...(social
      ? [
          ...(!mafia && !(imp && value.freeClues) ? ["randomFirst"] : []),
          "ballot",
          "tie",
          "anonymous",
          ...(!local ? ["changes"] : []),
        ]
      : []),
    ...(["math", "memory"].includes(game) ? ["difficulty"] : []),
    ...(packs.Hindi[game] ? ["language"] : []),
    "points",
    ...(!local ? ["capacity", "idle"] : []),
    "manual",
  ];
  const clocks = social
    ? [
        ...(!local ? ["reveal"] : []),
        ...(mafia
          ? ["night", ...(value.trial ? ["defence", "lastWords"] : [])]
          : game === "spyfall"
            ? ["question", "answer"]
            : imp && value.freeClues
              ? []
              : ["clue"]),
        "discussion",
        "vote",
        ...(imp ? ["guess"] : []),
      ]
    : [
        ...(game === "memory" ? ["study"] : []),
        "play",
        ...(["bluff", "wrong", "caption", "category"].includes(game)
          ? ["judge"]
          : []),
      ];
  const keyName = "pv.rules." + game + (local ? ".local" : ".connected");
  function set(next) {
    save(false);
    setDraft(next);
    onDirty(!!next);
  }
  return (
    <details className="tools tuning">
      <summary>House rules{draft ? " · Unsaved" : ""}</summary>
      <div className="filters">
        {Object.keys(presets).map((key) => (
          <button
            key={key}
            onClick={() =>
              set({
                ...defaults,
                ...presets[key],
                manual: local && key === "Quick Play",
              })
            }
          >
            {key}
          </button>
        ))}
      </div>
      {fields.map((key) => (
        <label key={key} className="rule-row">
          {labels[key]}
          {choices[key] ? (
            <select
              value={value[key]}
              onChange={(e) =>
                set({
                  ...value,
                  [key]:
                    typeof defaults[key] === "number"
                      ? Number(e.target.value)
                      : e.target.value,
                })
              }
            >
              {choices[key]
                .filter(
                  (x) =>
                    key !== "difficulty" ||
                    imp ||
                    ["Normal", "Hard"].includes(x),
                )
                .map((option) => (
                  <option
                    key={option}
                    value={option}
                    disabled={
                      (key === "capacity" &&
                        option <
                          Math.max(room.order.length, GAMES[game].min)) ||
                      (key === "mafia" &&
                        option > mafiaLimit(Math.max(5, seats))) ||
                      (key === "imposters" &&
                        option > Math.floor(Math.max(3, seats) / 3))
                    }
                  >
                    {option || "Auto"}
                  </option>
                ))}
            </select>
          ) : (
            <input
              type="checkbox"
              checked={value[key]}
              onChange={(e) => set({ ...value, [key]: e.target.checked })}
            />
          )}
        </label>
      ))}
      {mafia && (
        <p className="fine-print">
          Bodyguard takes another player’s place if attacked. Doctor protection
          resolves first. Tracker learns whether a player acted. The first
          nomination grants a defence before an open choice of suspects.
        </p>
      )}
      {imp && (
        <p className="fine-print">
          A chosen deck is visible in the lobby. Use Mixed for a surprise.
          Normalized ignores case, spacing and punctuation. Synonyms also
          accepts curated alternatives.
        </p>
      )}
      {local && (
        <p className="fine-print">
          Private timers start after handoff. Take as long as you need to read
          your first card.
        </p>
      )}
      {(!value.manual || game === "memory") && (
        <>
          <p className="eyebrow">SECONDS · 5 TO 600</p>
          <div className="clocks">
            {clocks
              .filter((k) => !value.manual || k === "study")
              .map((k) => (
                <label className="field" key={k}>
                  {labels[k]}
                  <input
                    type="number"
                    inputMode="numeric"
                    min="5"
                    max="600"
                    value={value[k] ?? timers[k]}
                    onChange={(e) =>
                      set({
                        ...value,
                        [k]:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                  />
                </label>
              ))}
          </div>
        </>
      )}
      <button
        className="text-button"
        disabled={busy}
        onClick={() => {
          try {
            set({
              ...defaults,
              manual: local,
              ...JSON.parse(remember(keyName) || "{}"),
            });
          } catch {
            set({ ...defaults, manual: local });
          }
        }}
      >
        Load saved or default
      </button>
      {draft && (
        <div className="rack">
          <button className="button ghost" onClick={() => set(null)}>
            Discard
          </button>
          <button
            className="button primary"
            disabled={busy}
            onClick={async () => {
              if (await act("options", draft)) {
                remember(keyName, JSON.stringify(draft));
                set(null);
                save(true);
              }
            }}
          >
            Apply & save
          </button>
        </div>
      )}
      {saved && !draft && <p role="status">Rules applied</p>}
    </details>
  );
}
export function TableTools({ room, act, busy, uid }) {
  const host = room.host === uid;
  const active = !["lobby", "finished"].includes(room.phase);
  const me = room.players[uid];
  function button(action, label, confirmText, data = {}) {
    return (
      <button
        className="button ghost small"
        disabled={busy}
        onClick={() => {
          if (!confirmText || confirm(confirmText)) act(action, data);
        }}
      >
        {label}
      </button>
    );
  }
  return (
    <>
      {room.phase === "lobby" && (
        <div className="rack">
          {!me.watch &&
            button("seat", me.ready ? "✓ Ready · undo" : "I’m ready", null, {
              ready: !me.ready,
            })}
          {button("seat", me.watch ? "Take a seat" : "Spectate", null, {
            watch: !me.watch,
          })}
          {host && button("lock", room.locked ? "Unlock room" : "Lock room")}
        </div>
      )}
      {room.paused && (
        <p role="status" className="notice">
          Paused by the host
        </p>
      )}
      {host && (
        <details
          className="table-tools"
          open={!!room.paused || !!(active && !room.deadline)}
        >
          <summary>
            Host controls · {room.locked ? "Locked" : "Invite only"}
          </summary>
          <div className="rack">
            {active && (
              <>
                {room.paused
                  ? button("continue", "Resume game")
                  : button("pause", "Pause")}
                {!!room.deadline &&
                  (room.extra || 0) < 3 &&
                  button("more", "+15 sec")}
                {!room.paused &&
                  button(
                    "skip",
                    room.phase === "discussion"
                      ? room.nominee
                        ? "Open defence"
                        : "Open vote"
                      : "Advance phase",
                    "Resolve this phase now? Missing choices will be skipped.",
                  )}
                {button(
                  "restart",
                  "Restart round",
                  "Discard this round and deal again?",
                )}
                {button(
                  "cancel",
                  "End round",
                  "End this round without points?",
                )}
              </>
            )}
            {!room.bonus &&
              room.expiresAt < room.createdAt + 21600000 &&
              button("longer", "+15 min idle time")}
            {button(
              "close",
              "Close room",
              "End this session for everyone? Scores and seats will be lost.",
            )}
          </div>
          <p className="fine-print">
            Access ends at {new Date(room.expiresAt).toLocaleTimeString()}{" "}
            unless extended by activity.
          </p>
        </details>
      )}
    </>
  );
}
export function Report({ room }) {
  const [report, set] = useState("");
  const best = Math.max(...room.order.map((id) => room.players[id].best || 0));
  const award =
    best >= 2
      ? "Hot streak · " +
        room.order
          .filter((id) => room.players[id].best === best)
          .map((id) => room.players[id].name)
          .join(", ") +
        " · " +
        best +
        " in a row"
      : "";
  const lines = room.order
    .map((id) => room.players[id])
    .sort((a, b) => b.score - a.score)
    .map((p) => p.name + " · " + p.score + " pts");
  return (
    <>
      <button
        className="text-button"
        onClick={async () => {
          const text = [
            "PartyVerse · " + GAMES[room.game].name,
            "Session standings",
            ...lines,
            ...(award ? [award] : []),
          ].join("\n");
          try {
            if (navigator.share) await navigator.share({ text });
            else {
              await navigator.clipboard.writeText(text);
              set("Copied standings");
            }
          } catch (e) {
            if (e.name !== "AbortError") set(text);
          }
        }}
      >
        Share standings ↗
      </button>
      {award && <p className="notice">{award}</p>}
      <p role="status" style={{ whiteSpace: "pre-wrap" }}>
        {report}
      </p>
    </>
  );
}
export function DeviceMenu({ notify }) {
  const [mounted, mount] = useState(false);
  const [buzz, set] = useState(false);
  const [full, show] = useState(false);
  useEffect(() => {
    mount(true);
    set(remember("pv.buzz") === "yes");
    const changed = () => show(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  return (
    <details className="device">
      <summary aria-label="Device settings">•••</summary>
      <div>
        {mounted &&
          typeof navigator !== "undefined" &&
          "vibrate" in navigator && (
            <button
              className="button ghost"
              aria-pressed={buzz}
              onClick={() => {
                set(!buzz);
                remember("pv.buzz", buzz ? "no" : "yes");
                if (!buzz) navigator.vibrate(25);
              }}
            >
              Vibration {buzz ? "on" : "off"}
            </button>
          )}
        {mounted &&
          typeof document !== "undefined" &&
          document.fullscreenEnabled && (
            <button
              className="button ghost"
              onClick={async () => {
                try {
                  if (document.fullscreenElement)
                    await document.exitFullscreen();
                  else await document.documentElement.requestFullscreen();
                } catch {
                  notify("Fullscreen unavailable");
                }
              }}
            >
              {full ? "Exit fullscreen" : "Fullscreen"}
            </button>
          )}
        <p>Practice any game from Pass & Play. Choose a tile’s ⓘ for rules.</p>
      </div>
    </details>
  );
}
