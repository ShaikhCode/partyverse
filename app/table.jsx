import { useEffect, useState } from "react";
import { defaults, choices, presets, packs } from "../lib/party-rules.mjs";
import { GAMES } from "../lib/catalog.mjs";
import { arcade } from "../lib/arcade.mjs";
import { remember } from "./session";
const labels = {
  category: "Word category",
  clue: "Turn seconds",
  play: "Answer seconds",
  vote: "Ballot seconds",
  capacity: "Seat limit",
  mafia: "Mafia players",
  points: "Points per win",
  difficulty: "Difficulty",
  ballot: "Winning vote",
  tie: "Tied ballot",
  language: "Prompt language",
  manual: "No timer · host advances",
  anonymous: "Keep ballots private",
  changes: "Allow vote changes until everyone votes",
  randomFirst: "Random first player",
};
export function Tuning({ room, local, busy, act }) {
  const [draft, set] = useState(null);
  const value = draft || room.options || defaults;
  const game = room.game;
  const social = !arcade[game];
  const fields = [
    ...(game === "imposter" && !room.packSize ? ["category"] : []),
    "points",
    ...(!local ? ["capacity", "manual"] : []),
    ...(social
      ? [
          "ballot",
          "tie",
          "anonymous",
          ...(!local ? ["changes"] : []),
          ...(game === "mafia" ? ["mafia"] : ["randomFirst"]),
        ]
      : []),
    ...(!local && !value.manual
      ? [
          social ? "clue" : "play",
          ...(social || ["bluff", "wrong", "caption", "category"].includes(game)
            ? ["vote"]
            : []),
        ]
      : []),
    ...(["math", "memory"].includes(game) ? ["difficulty"] : []),
    ...(packs.Hindi[game] ? ["language"] : []),
  ];
  const [saved, save] = useState(false);
  return (
    <details className="tools tuning">
      <summary>House rules</summary>
      {!local && (
        <div className="filters">
          {Object.keys(presets).map((key) => (
            <button
              key={key}
              onClick={() => set({ ...defaults, ...presets[key] })}
            >
              {key}
            </button>
          ))}
          <button onClick={() => set({ ...value })}>Custom</button>
        </div>
      )}
      {fields
        .filter((k) => !(game === "mafia" && k === "clue"))
        .map((key) =>
          choices[key] ? (
            <label className="rule-row" key={key}>
              {labels[key]}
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
                {choices[key].map((option) => (
                  <option
                    disabled={
                      key === "capacity" &&
                      option < Math.max(room.order.length, GAMES[game].min)
                    }
                    key={option}
                    value={option}
                  >
                    {option || "Auto"}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label key={key} className="rule-row">
              {labels[key]}
              <input
                type="checkbox"
                checked={value[key]}
                onChange={(e) => set({ ...value, [key]: e.target.checked })}
              />
            </label>
          ),
        )}
      <button
        className="text-button"
        disabled={busy}
        onClick={() => {
          try {
            const stored = JSON.parse(remember("pv.rules") || "null");
            if (stored) set({ ...defaults, ...stored });
            else set({ ...defaults });
          } catch {
            set({ ...defaults });
          }
        }}
      >
        Load saved or default
      </button>
      {draft && (
        <button
          className="button primary full"
          disabled={busy}
          onClick={async () => {
            if (await act("options", draft)) {
              remember("pv.rules", JSON.stringify(draft));
              set(null);
              save(true);
            }
          }}
        >
          Apply & save
        </button>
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
                    room.phase === "discussion" ? "Open vote" : "Advance phase",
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
