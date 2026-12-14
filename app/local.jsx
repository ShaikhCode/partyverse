import { remember } from "./session";
import { useEffect, useState } from "react";
import { GAMES } from "../lib/catalog.mjs";
import { makeRoom, applyAction } from "../lib/engine.mjs";
import { Narrator } from "./guide";
import { Lobby, GamePanel } from "./game";
import { Scores } from "./arcade";
import { color } from "./visuals";

function setup(id, names) {
  let state = makeRoom("LOCAL", "s0", names[0], id);
  state.room.local = true;
  state.room.mode = "party";
  for (let i = 1; i < names.length; i++)
    state = applyAction(state.room, state.secret, "s" + i, "join", {
      name: names[i],
    });
  return state;
}
export default function Local({ id, exit, chime }) {
  const [names, setNames] = useState("");
  const [saved, save] = useState(() => remember("pv.group") || "");
  const [persist, keep] = useState(false);
  const [state, setState] = useState(null);
  const [error, report] = useState("");
  const [ready, reveal] = useState(false);
  const [nightIndex, move] = useState(0);
  const [now, tick] = useState(Date.now());
  const room = state?.room;
  const phase = room?.phase;
  const shared = ["discussion", "study", "finished", "lobby"].includes(phase);
  const live = room?.order.filter((x) => room.players[x].alive);
  const uid = !room
    ? null
    : shared
      ? room.host
      : phase === "night"
        ? live[nightIndex]
        : phase === "answer"
          ? room.question.to
          : room.turn || live.find((x) => !room.voted.includes(x));
  function beginTurn() {
    if (room.duration) {
      const now = Date.now();
      tick(now);
      setState({
        ...state,
        room: { ...room, deadline: now + room.duration * 1000 },
      });
    }
    reveal(true);
  }
  function act(action, data = {}) {
    try {
      report("");
      const controls = ["pause", "continue", "more"];
      const hostAction = [
        ...controls,
        "advance",
        "restart",
        "skip",
        "cancel",
      ].includes(action);
      const actor = hostAction ? room.host : uid;
      const time = Date.now();
      const current = { ...room, expiresAt: time + 21600000 };
      let next = state;
      if (action !== "pass") {
        next = applyAction(
          current,
          state.secret,
          actor,
          action,
          {
            ...data,
            seq: room.phaseSeq,
            ...(["start", "restart", "rematch"].includes(action)
              ? { reveal: room.game === "imposter" }
              : {}),
          },
          time,
        );
      }
      if (phase === "night" && ["pass", "night"].includes(action)) {
        if (nightIndex + 1 === live.length) {
          next = applyAction(
            next.room,
            next.secret,
            room.host,
            "skip",
            { seq: room.phaseSeq },
            time,
          );
          move(0);
        } else move(nightIndex + 1);
      } else if (!controls.includes(action)) move(0);
      if (!controls.includes(action)) reveal(false);
      setState(next);
      tick(time);
      chime();
      return true;
    } catch (e) {
      report(e.message);
      return false;
    }
  }
  useEffect(() => {
    if (!room?.deadline || (!shared && !ready)) return;
    const timer = setInterval(() => tick(Date.now()), 250);
    const end = setTimeout(
      () => {
        // Each private handoff gets its own time budget.
        if (phase === "night") act("pass");
        else if (["vote", "play", "judge"].includes(phase)) {
          const action = phase === "vote" ? "vote" : "submit";
          const time = Date.now();
          try {
            const next = applyAction(
              { ...room, expiresAt: time + 21600000, deadline: 0 },
              state.secret,
              uid,
              action,
              { seq: room.phaseSeq, pass: true },
              time,
            );
            setState(next);
            reveal(false);
            tick(time);
            chime();
          } catch (e) {
            report(e.message);
          }
        } else act("skip");
      },
      Math.max(0, room.deadline - Date.now()),
    );
    return () => {
      clearInterval(timer);
      clearTimeout(end);
    };
  }, [state, ready, uid]);
  useEffect(() => {
    if (room) window.scrollTo(0, 0);
  }, [room?.phaseSeq, uid]);
  const g = GAMES[room?.game || id];
  return (
    <main
      className="shell local"
      style={{ "--lime": g.tint || color(room?.game || id) }}
    >
      <div className="room-bar">
        <div>
          <p className="eyebrow">PASS & PLAY / ONE DEVICE</p>
          <h1>{g.name}</h1>
        </div>
        <button className="text-button" onClick={exit}>
          End session
        </button>
      </div>
      {room?.game === "mafia" && <Narrator room={room} />}
      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}
      {!room ? (
        <form
          className="panel panel-content"
          onSubmit={(e) => {
            e.preventDefault();
            const seats = names
              .split(/[,\n]/)
              .map((s) => s.trim())
              .filter(Boolean);
            if (seats.length < g.min || seats.length > 12)
              return report("Enter " + g.min + " to 12 names.");
            try {
              setState(setup(id, seats));
              if (persist) remember("pv.group", seats.join(", "));
              report("");
            } catch (err) {
              report(err.message);
            }
          }}
        >
          <h2>Who’s playing?</h2>
          {saved && (
            <div className="rack">
              <button
                type="button"
                className="button ghost small"
                onClick={() => setNames(saved)}
              >
                Use saved group
              </button>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  remember("pv.group", null);
                  save("");
                }}
              >
                Forget group
              </button>
            </div>
          )}
          <label className="field">
            Enter {g.min}–12 names, separated by commas or new lines
            <textarea
              rows={4}
              required
              value={names}
              onChange={(e) => setNames(e.target.value)}
              placeholder="Ari, Jo, Sam…"
            />
          </label>
          <p>
            Play offline with people you trust. This session stays in memory
            until you exit or reload.
          </p>
          <label className="rule-row">
            Remember these names here
            <input
              type="checkbox"
              checked={persist}
              onChange={(e) => keep(e.target.checked)}
            />
          </label>
          <button className="button primary full">Open lobby →</button>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              const group = setup(
                id,
                [
                  "Chai Ninja",
                  "Disco Dosa",
                  "Sleepy Yak",
                  "DJ Mango",
                  "Auto Pilot",
                ].slice(0, g.min),
              );
              setState(
                applyAction(group.room, group.secret, "s0", "start", {
                  seq: 0,
                  reveal: id === "imposter",
                }),
              );
              report("");
            }}
          >
            Practice · play every seat
          </button>
        </form>
      ) : (
        <>
          {phase === "lobby" ? (
            <Lobby key={room.game} local game={g} {...{ act, room, uid }} />
          ) : room.paused ? (
            <button
              className="button primary full"
              onClick={() => act("continue")}
            >
              Resume game
            </button>
          ) : !shared && !ready ? (
            <section className="panel handoff">
              <p className="eyebrow">PASS THE DEVICE TO</p>
              <h2>{room.players[uid].name}</h2>
              <p>Keep the screen private. Hand it over before revealing.</p>
              <button className="button primary" onClick={beginTurn}>
                I’m ready →
              </button>
            </section>
          ) : (
            <>
              {!shared && (
                <p className="eyebrow">{room.players[uid].name} · YOUR TURN</p>
              )}
              <GamePanel
                local
                key={(room.step ?? room.phaseSeq) + uid}
                room={room}
                uid={uid}
                game={g}
                priv={shared ? null : state.privateViews[uid]}
                act={act}
                remaining={
                  room.deadline
                    ? Math.max(0, Math.ceil((room.deadline - now) / 1000))
                    : 0
                }
              />
            </>
          )}
          {["lobby", "finished"].includes(phase) ? (
            <Scores room={room} />
          ) : (
            <>
              <details className="table-tools">
                <summary>Host controls</summary>
                <div className="rack">
                  {!room.paused && (shared || ready) && (
                    <>
                      <button
                        className="button ghost small"
                        onClick={() => act("pause")}
                      >
                        Pause
                      </button>
                      {room.deadline > 0 && (room.extra || 0) < 3 && (
                        <button
                          className="button ghost small"
                          onClick={() => act("more")}
                        >
                          +15 sec
                        </button>
                      )}
                    </>
                  )}
                  {!room.paused && (
                    <button
                      className="button ghost small"
                      onClick={() => {
                        if (
                          confirm(
                            "End this entire phase and skip missing choices?",
                          )
                        )
                          act("skip");
                      }}
                    >
                      Advance phase
                    </button>
                  )}
                  <button
                    className="button ghost small"
                    onClick={() => {
                      if (confirm("Discard this round and deal again?"))
                        act("restart");
                    }}
                  >
                    Restart round
                  </button>
                </div>
              </details>
              <button
                className="text-button danger"
                onClick={() => {
                  if (confirm("Cancel this round for everyone?")) act("cancel");
                }}
              >
                Cancel round
              </button>
            </>
          )}
        </>
      )}
    </main>
  );
}
