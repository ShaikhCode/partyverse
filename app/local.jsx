import { remember } from "./session";
import { useEffect, useState } from "react";
import { GAMES } from "../lib/catalog.mjs";
import { makeRoom, applyAction } from "../lib/engine.mjs";
import { Lobby, GamePanel } from "./game";
import { Scores } from "./arcade";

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
  function act(action, data = {}) {
    try {
      report("");
      const actor = ["cancel", "advance"].includes(action) ? room.host : uid;
      let next = state;
      if (action !== "pass") {
        const time =
          action === "advance"
            ? Math.max(Date.now(), room.deadline)
            : Date.now();
        const current = {
          ...room,
          expiresAt: time + 21600000,
          deadline: !shared && room.deadline ? time + 60000 : room.deadline,
        };
        next = applyAction(
          current,
          state.secret,
          actor,
          action,
          { ...data, seq: room.phaseSeq },
          time,
        );
      }
      if (phase === "night" && action !== "cancel") {
        if (nightIndex + 1 === live.length) {
          next = applyAction(
            {
              ...next.room,
              deadline: Date.now(),
              expiresAt: Date.now() + 21600000,
            },
            next.secret,
            room.host,
            "advance",
            { seq: room.phaseSeq },
          );
          move(0);
        } else move(nightIndex + 1);
      } else move(0);
      reveal(false);
      setState(next);
      tick(Date.now());
      chime();
      return true;
    } catch (e) {
      report(e.message);
      return false;
    }
  }
  useEffect(() => {
    if (phase !== "study") return;
    const timer = setInterval(() => tick(Date.now()), 200);
    const end = setTimeout(
      () => act("advance"),
      Math.max(0, room.deadline - Date.now()),
    );
    return () => {
      clearInterval(timer);
      clearTimeout(end);
    };
  }, [phase, room?.deadline]);
  useEffect(() => {
    if (room) window.scrollTo(0, 0);
  }, [room?.phaseSeq, uid]);
  const g = GAMES[room?.game || id];
  return (
    <main className="shell local" style={{ "--lime": g.tint }}>
      <div className="room-bar">
        <div>
          <p className="eyebrow">PASS & PLAY / ONE DEVICE</p>
          <h1>{g.name}</h1>
        </div>
        <button className="text-button" onClick={exit}>
          End session
        </button>
      </div>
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
          ) : !shared && !ready ? (
            <section className="panel handoff">
              <p className="eyebrow">PASS THE DEVICE TO</p>
              <h2>{room.players[uid].name}</h2>
              <p>Keep the screen private. Hand it over before revealing.</p>
              <button className="button primary" onClick={() => reveal(true)}>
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
                key={room.phaseSeq + uid}
                room={room}
                uid={uid}
                game={g}
                priv={shared ? null : state.privateViews[uid]}
                act={act}
                remaining={
                  phase === "study"
                    ? Math.max(0, Math.ceil((room.deadline - now) / 1000))
                    : 60
                }
              />
              {phase === "night" && state.secret.roles[uid] === "Citizen" && (
                <button
                  className="button primary full"
                  onClick={() => act("pass")}
                >
                  Done · pass device
                </button>
              )}
            </>
          )}
          {["lobby", "finished"].includes(phase) ? (
            <Scores room={room} />
          ) : (
            <button
              className="text-button danger"
              onClick={() => {
                if (confirm("Cancel this round for everyone?")) act("cancel");
              }}
            >
              Cancel round
            </button>
          )}
        </>
      )}
    </main>
  );
}
