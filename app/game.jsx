import { Tuning, Report, SetupSummary } from "./table";
import { Guide, MatchReport } from "./guide";
import { useRef, useState, useEffect } from "react";
import { LOCATIONS, PHASES } from "../lib/catalog.mjs";
import { arcade } from "../lib/arcade.mjs";
import { Controls, Breakdown, Task } from "./arcade";
import { Sticker, color } from "./visuals";
const letters = [
  "#c7ee87",
  "#f3ad9c",
  "#b3d0f2",
  "#e6c7f8",
  "#e8d290",
  "#a7e5d9",
];
const initials = (name) =>
  Array.from(name || "?")
    .slice(0, 2)
    .join("")
    .toUpperCase();
export function Avatar({ name, index = 0 }) {
  return (
    <span
      className="avatar"
      style={{ background: letters[index % letters.length] }}
    >
      <svg
        width="29"
        height="29"
        viewBox="0 0 28 28"
        aria-hidden="true"
        fill="#191828"
      >
        <title>{initials(name)}</title>
        <ellipse cx="9" cy="10" rx="2" ry={2 + (index % 3)} />
        <ellipse cx="19" cy="10" rx="2" ry={2 + ((index + 1) % 3)} />
        <path
          d={
            [
              "M7 16q7 12 14 0",
              "M8 19l12-2",
              "M10 18q4 4 8 0",
              "M7 18q4 4 7 0t7 0",
            ][index % 4]
          }
          fill="none"
          stroke="#191828"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
function timeText(n) {
  return `${Math.floor(n / 60)
    .toString()
    .padStart(2, "0")}:${(n % 60).toString().padStart(2, "0")}`;
}
export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Lobby({ local = false, room, uid, game, busy = false, act }) {
  const host = room.host === uid;
  const seats = room.order.filter((id) => !room.players[id].watch).length;
  const [dirty, setDirty] = useState(false);
  return (
    <section className="panel lobby">
      <div
        className="lobby-banner"
        style={{ background: game.tint || color(room.game) }}
      >
        <div>
          <small>LOBBY</small>
          <h2>
            {seats} / {room.options?.capacity || game.max} players
          </h2>
        </div>
        <Sticker id={room.game} />
      </div>
      <div className="panel-content">
        <p className="muted">
          {seats >= game.min
            ? "Ready to start."
            : `Waiting for ${game.min - seats} more player${game.min - seats === 1 ? "" : "s"}.`}
        </p>
        <div
          className="seat-progress"
          aria-label={`${seats} of ${game.min} required players`}
        >
          {Array.from({ length: game.min }, (_, i) => (
            <span className={i < seats ? "filled" : ""} key={i} />
          ))}
        </div>
        {seats >= game.min && <SetupSummary room={room} seats={seats} />}
        {dirty && (
          <p role="status">
            Apply or discard your changes in House rules before starting.
          </p>
        )}
        {host ? (
          <button
            className="button primary full"
            disabled={busy || seats < game.min || dirty}
            onClick={() => act("start")}
          >
            Start game →
          </button>
        ) : (
          <div className="waiting">Waiting for the host to start…</div>
        )}
        <p className="fine-print">
          {local
            ? "Pass the device only when prompted."
            : "Private choices are delivered to each seat."}
        </p>
        <Guide id={room.game} game={game} />
        {room.options?.anonymous === false && !arcade[room.game] && (
          <p role="status">
            Named ballot · choices will be shown after voting.
          </p>
        )}
        {host && (
          <Tuning
            onDirty={setDirty}
            key={room.game}
            {...{ room, act, local, busy }}
          />
        )}
        {host && (
          <details className="tools setup-tools">
            <summary>Switch game & more</summary>
            <Controls {...{ room, act, busy, local }} />
          </details>
        )}
        {!arcade[room.game] &&
          room.game !== "mafia" &&
          !(room.game === "imposter" && room.options?.freeClues) && (
            <label className="rule-row">
              Clue / question circuits
              <select
                disabled={!host || busy}
                value={room.settings.rounds}
                onChange={(e) =>
                  act("settings", {
                    rounds: Number(e.target.value),
                    discussion: room.settings.discussion,
                  })
                }
              >
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "circuit" : "circuits"}
                  </option>
                ))}
              </select>
            </label>
          )}
      </div>
    </section>
  );
}
function SecretCard({ priv, room, shown, setShown }) {
  useEffect(() => {
    const hide = () => {
      setShown(false);
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);
  if (!priv || !priv.role)
    return (
      <div className="secret-card">
        <p>Loading your private role…</p>
      </div>
    );
  const outsider = ["Imposter", "Spy", "Mafia"].includes(priv.role);
  return (
    <section
      className={`secret-card ${shown ? (outsider ? "outsider" : "opened") : ""}`}
    >
      <div className="secret-head">
        <p className="eyebrow">◉ YOUR EYES ONLY</p>
        {shown && (
          <button className="text-button" onClick={() => setShown(false)}>
            Hide role
          </button>
        )}
      </div>
      {shown ? (
        <>
          <h2>{priv.role}</h2>
          {priv.word && <p className="secret-word">{priv.word}</p>}
          {priv.location && <p className="secret-word">{priv.location}</p>}
          {priv.category && <p>Category: {priv.category}</p>}
          {priv.role === "Imposter" && (
            <p>Blend in. You don't know the word.</p>
          )}
          {priv.role === "Spy" && <p>Ask questions. Work out the location.</p>}
          {priv.role === "Mafia" && (
            <p>
              Teammates:{" "}
              {priv.teammates
                .map((id) => room.players[id]?.name || "Unknown")
                .join(", ") || "You work alone."}
            </p>
          )}
          {priv.role === "Bodyguard" && (
            <p>
              Guard someone else. You take their place if an attack gets
              through.
            </p>
          )}
          {priv.role === "Tracker" && (
            <p>Track another player to learn if they acted tonight.</p>
          )}
          {priv.role === "Insider" && (
            <p>Show you know it without naming it.</p>
          )}
          {priv.role === "Doctor" && <p>Protect one player every night.</p>}
          {priv.role === "Detective" && <p>Investigate a player each night.</p>}
          {priv.role === "Citizen" && (
            <p>Watch the group. Vote out the mafia.</p>
          )}
          {priv.intel?.length > 0 && (
            <div className="intel">
              {priv.intel.map((x, i) => (
                <p key={i}>
                  Night {x.cycle}: {x.name} —{" "}
                  {"active" in x
                    ? x.active
                      ? "ACTED"
                      : "NO ACTION"
                    : x.mafia
                      ? "MAFIA"
                      : "NOT MAFIA"}
                </p>
              ))}
            </div>
          )}
        </>
      ) : (
        <button className="secret-reveal" onClick={() => setShown(true)}>
          <span>✳</span> Tap to reveal your role
        </button>
      )}
    </section>
  );
}
export function GamePanel({
  local = false,
  room,
  priv,
  uid,
  game,
  busy = false,
  remaining,
  act,
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!priv?.role) setShown(false);
  }, [priv?.role]);
  const [text, setText] = useState(""),
    [choice, setChoice] = useState(""),
    [guess, setGuess] = useState("");
  const host = local || room.host === uid,
    me = room.players[uid],
    live = me?.alive,
    phase = room.phase,
    turn = room.turn === uid,
    expired = remaining === 0 && Boolean(room.deadline);
  const speaking = ["lastWords", "defence"].includes(phase);
  const canAct =
    !busy &&
    !expired &&
    (live || (turn && speaking) || (local && phase === "discussion"));
  const alive = room.order.filter((id) => room.players[id].alive);
  const selected = choice && alive.includes(choice);
  const feedRef = useRef(null);
  useEffect(() => {
    const el = feedRef.current;
    if (el && el.scrollHeight - el.clientHeight - el.scrollTop < 150)
      el.scrollTop = el.scrollHeight;
  }, [room.feed.at(-1)?.text]);
  const submit = async (action, extra = {}) => {
    if (await act(action, { text, ...extra })) {
      if (action === "night") setShown(false);
      setText("");
      setChoice("");
      setGuess("");
    }
  };
  function selectPlayer(ids, label = "Choose a player") {
    return (
      <fieldset className="pick">
        <legend>{label}</legend>
        <div className="people">
          {ids.map((id) => (
            <button
              className="person"
              type="button"
              key={id}
              disabled={!canAct}
              aria-pressed={choice === id}
              onClick={() => setChoice(id)}
            >
              <Avatar
                name={room.players[id].name}
                index={room.order.indexOf(id)}
              />
              <span>
                {room.players[id].name}
                {uid === id ? " (you)" : ""}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
    );
  }
  function textForm(
    action,
    placeholder,
    max,
    label,
    extra = {},
    disabled = false,
  ) {
    return (
      <form
        className="action-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit(action, extra);
        }}
      >
        <Field label={label}>
          <textarea
            rows={2}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={max}
            required
            placeholder={placeholder}
            disabled={!canAct}
          />
        </Field>
        <button
          className="button primary full"
          disabled={!canAct || !text.trim() || disabled}
        >
          Submit →
        </button>
      </form>
    );
  }
  if (phase === "finished") {
    const winner = local
      ? room.result.winners.length > 0
      : room.result?.winners.includes(uid);
    return (
      <section className="panel result">
        <div
          className={`result-banner ${local || me.watch ? "shared" : winner ? "won" : "lost"}`}
        >
          <p className="eyebrow">ROUND {room.round} / CASE CLOSED</p>
          <div className="result-symbol">
            {local ? "✦" : winner ? "✳" : "×"}
          </div>
          <h2>
            {room.result.cancelled
              ? "Cancelled"
              : room.result.team === "draw"
                ? "Draw"
                : local || me.watch
                  ? {
                      town: "Town wins",
                      mafia: "Mafia win",
                      outsider:
                        room.game === "imposter"
                          ? "Imposters win"
                          : "Outsider wins",
                      insiders: "Insiders win",
                    }[room.result.team] || "Round complete"
                  : winner
                    ? "You win."
                    : "Outplayed."}
          </h2>
          <p>{room.result?.reason}</p>
        </div>
        <div className="panel-content">
          {host ? (
            <>
              <button
                className="button primary full"
                disabled={busy}
                onClick={() => act("rematch")}
              >
                Rematch →
              </button>
              <button
                className="button ghost full"
                disabled={busy}
                onClick={() => act("reset")}
              >
                Back to lobby
              </button>
            </>
          ) : (
            <p className="waiting">
              Waiting for the host to open the next round.
            </p>
          )}
          {(room.result?.word || room.result?.location) && (
            <div className="answer-reveal">
              <span>THE SECRET</span>
              <b>{room.result.word || room.result.location}</b>
            </div>
          )}
          <Report room={room} />
          <Breakdown room={room} />
          <MatchReport result={room.result} />
          {room.ballots?.map((x) => (
            <p key={x.from}>
              {x.from} → {x.to}
            </p>
          ))}
          <div className="reveal-list">
            {room.order.map((id, i) => (
              <div className="player" key={id}>
                <Avatar name={room.players[id].name} index={i} />
                <div className="player-name">
                  <b>{room.players[id].name}</b>
                  <span>{room.result?.roles[id]}</span>
                </div>
                <span>
                  {room.players[id].score}{" "}
                  {room.players[id].score === 1 ? "pt" : "pts"}
                </span>
                {room.result?.winners.includes(id) && (
                  <span className="check">+{room.options?.points || 1}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }
  return (
    <>
      {!me.watch &&
        !arcade[room.game] &&
        live &&
        (!local || phase !== "discussion") && (
          <SecretCard
            room={room}
            priv={priv}
            shown={shown}
            setShown={setShown}
          />
        )}
      <section className="panel phase-panel">
        <div className="phase-top">
          <div>
            <p className="eyebrow">
              {arcade[room.game]
                ? game.tag
                : room.game === "mafia"
                  ? `DAY / NIGHT ${room.cycle}`
                  : room.game === "imposter"
                    ? `${room.remainingImposters} IMPOSTER${room.remainingImposters === 1 ? "" : "S"} LEFT${phase === "clue" ? " · " + Math.min(room.cycle, room.settings.rounds) + "/" + room.settings.rounds : ""}`
                    : `CIRCUIT ${Math.min(room.cycle, room.settings.rounds)} OF ${room.settings.rounds}`}
            </p>
            <h2 aria-live="polite">
              {phase === "vote" && room.options?.anonymous === false
                ? "Named ballot"
                : phase === "discussion" && room.game === "mafia"
                  ? "Morning discussion"
                  : PHASES[phase]}
            </h2>
          </div>
          {!!room.deadline && (
            <div
              className={`timer ${remaining <= 10 ? "urgent" : ""}`}
              style={{
                "--arc":
                  Math.min(360, (360 * remaining) / (room.duration || 60)) +
                  "deg",
              }}
              aria-label={`${remaining} seconds remaining`}
            >
              {timeText(remaining)}
              <small>TIME LEFT</small>
            </div>
          )}
        </div>
        {["play", "vote", "judge", "reveal"].includes(phase) && (
          <progress
            className="completion"
            aria-label="Submitted"
            value={room.voted.length}
            max={alive.length}
          />
        )}
        <p className="notice" role="status">
          {room.notice}
        </p>
        <div className="phase-body">
          {me.watch ? (
            <p>Watching this round · {room.task?.title || room.notice}</p>
          ) : arcade[room.game] ? (
            <Task {...{ room, uid, priv, act, expired }} disabled={!canAct} />
          ) : speaking && turn ? (
            <>
              {room.mode === "online" &&
                textForm(
                  "speech",
                  "Have your say…",
                  240,
                  phase === "defence" ? "Your defence" : "Your final words",
                )}
              <button
                className="button ghost full"
                disabled={!canAct}
                onClick={() => act("speech", { pass: true })}
              >
                {room.mode === "online" ? "Pass" : "Finished speaking →"}
              </button>
            </>
          ) : !live && !(local && phase === "discussion") ? (
            <div className="waiting">
              You're a spectator. Watch the remaining players.
            </div>
          ) : phase === "reveal" ? (
            room.voted.includes(uid) ? (
              <p className="waiting">
                Card checked · {room.voted.length}/{alive.length} ready
              </p>
            ) : (
              <button
                className="button primary full"
                disabled={!canAct || !shown}
                onClick={() => {
                  setShown(false);
                  act("ack");
                }}
              >
                {local ? "Hide & pass →" : "Hide & ready →"}
              </button>
            )
          ) : phase === "clue" ? (
            turn ? (
              <>
                {room.mode === "party" && (
                  <button
                    className="button primary full"
                    disabled={!canAct}
                    onClick={() => act("clue", { spoken: true })}
                  >
                    I gave my clue aloud →
                  </button>
                )}
                {textForm(
                  "clue",
                  "One clue. No secret word.",
                  100,
                  "Your clue",
                )}
              </>
            ) : (
              <p className="waiting">
                Waiting for <b>{room.players[room.turn]?.name}</b> to give a
                clue.
              </p>
            )
          ) : phase === "question" ? (
            turn ? (
              <>
                {selectPlayer(
                  alive.filter((id) => id !== uid),
                  "Ask someone",
                )}
                {textForm(
                  "question",
                  "Ask a clever question…",
                  180,
                  "Your question",
                  { target: choice },
                  !selected,
                )}
              </>
            ) : (
              <p className="waiting">
                {room.players[room.turn]?.name} is choosing a question.
              </p>
            )
          ) : phase === "answer" ? (
            room.question?.to === uid ? (
              <>
                <div className="question-box">{room.question.text}</div>
                {textForm(
                  "answer",
                  "Answer without revealing the location…",
                  180,
                  "Your answer",
                )}
              </>
            ) : (
              <p className="waiting">
                {room.players[room.question?.to]?.name} is answering:{" "}
                {room.question?.text}
              </p>
            )
          ) : phase === "discussion" ? (
            <>
              {local || room.mode === "party" ? (
                <p>Discuss together in person.</p>
              ) : (
                textForm("chat", "Who seems suspicious?", 240, "Send a message")
              )}
              {room.game === "mafia" &&
                room.options?.trial &&
                (room.nominee ? (
                  <p className="notice">
                    {room.players[room.nominee].name} will speak before the
                    vote.
                  </p>
                ) : (
                  <details className="tools">
                    <summary>Nominate for defence</summary>
                    {selectPlayer(
                      alive.filter((x) => local || x !== uid),
                      "Who should speak?",
                    )}
                    <button
                      disabled={!canAct || !selected}
                      className="button ghost full"
                      onClick={() => act("nominate", { target: choice })}
                    >
                      Confirm nomination
                    </button>
                  </details>
                ))}
              {host && (
                <button
                  className="button ghost full"
                  disabled={busy}
                  onClick={() => act("advance")}
                >
                  {room.nominee
                    ? "Hear the defence →"
                    : "End discussion / open voting →"}
                </button>
              )}
            </>
          ) : phase === "vote" ? (
            room.voted.includes(uid) && (!room.options?.changes || local) ? (
              <p className="waiting">
                ✓ Your ballot is locked. Waiting for the crew.
              </p>
            ) : (
              <>
                {selectPlayer(
                  alive.filter(
                    (id) =>
                      id !== uid && (!room.runoff || room.runoff.includes(id)),
                  ),
                  "Who is suspicious?",
                )}
                <button
                  className="button primary full"
                  disabled={!canAct || !selected}
                  onClick={() => submit("vote", { target: choice })}
                >
                  {room.voted.includes(uid)
                    ? "Update vote"
                    : room.options?.anonymous === false
                      ? "Cast named vote"
                      : "Lock secret vote →"}
                </button>
                <button
                  className="text-button"
                  disabled={!canAct}
                  onClick={() => submit("vote", { pass: true })}
                >
                  Abstain
                </button>
                <p className="fine-print">
                  {room.options?.anonymous === false
                    ? "Names and votes will be revealed."
                    : "Only the tally is public."}{" "}
                  {room.options?.ballot || "Plurality"} ·{" "}
                  {room.options?.tie === "Revote"
                    ? "One runoff"
                    : "Standard ties"}
                </p>
              </>
            )
          ) : phase === "guess" ? (
            turn ? (
              textForm(
                "guess",
                "Enter the secret word…",
                80,
                "Your final guess",
              )
            ) : (
              <p className="waiting">
                The imposter has one last chance to guess the word.
              </p>
            )
          ) : phase === "night" ? (
            !priv ? (
              <p className="waiting">Loading your role…</p>
            ) : priv.nightSeq !== room.phaseSeq ? (
              <p className="waiting">Syncing…</p>
            ) : priv.nightActed ? (
              <p className="waiting">✓ Your night action is locked.</p>
            ) : !shown ? (
              <p className="waiting">
                Reveal your card to see your night task.
              </p>
            ) : priv.role === "Citizen" ? (
              room.mode === "party" ? (
                <button
                  className="button primary full"
                  disabled={!canAct}
                  onClick={() =>
                    submit(local ? "pass" : "night", { pass: true })
                  }
                >
                  {local ? "Done · pass device" : "Ready for morning"}
                </button>
              ) : (
                <p>The city is asleep. Wait for morning.</p>
              )
            ) : (
              <>
                {priv.plans?.map(({ from, to }) => (
                  <p className="notice" key={from}>
                    {room.players[from].name} chose {room.players[to].name}
                  </p>
                ))}
                {selectPlayer(
                  alive.filter(
                    (id) =>
                      priv.role === "Doctor" ||
                      (id !== uid &&
                        (priv.role !== "Mafia" ||
                          !priv.teammates.includes(id))),
                  ),
                  priv.role === "Mafia"
                    ? "Choose a victim"
                    : priv.role === "Doctor"
                      ? "Choose someone to protect"
                      : priv.role === "Bodyguard"
                        ? "Choose someone to guard"
                        : priv.role === "Tracker"
                          ? "Choose someone to track"
                          : "Choose someone to investigate",
                )}
                <button
                  className="button primary full"
                  disabled={!canAct || !selected}
                  onClick={() => submit("night", { target: choice })}
                >
                  Lock night action →
                </button>
              </>
            )
          ) : null}
          {live &&
            (!local || phase !== "discussion") &&
            room.game === "spyfall" &&
            shown &&
            priv?.role === "Spy" &&
            ["question", "answer", "discussion"].includes(phase) && (
              <details className="spy-guess">
                <summary>Risk a location guess</summary>
                <p>One guess. Get it wrong and the insiders win.</p>
                <select
                  aria-label="Location guess"
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  disabled={!canAct}
                >
                  <option value="">Select location</option>
                  {LOCATIONS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button
                  className="button ghost full"
                  disabled={!canAct || !guess}
                  onClick={() => {
                    if (window.confirm("Lock your final location guess?"))
                      submit("guess", { text: guess });
                  }}
                >
                  Lock location guess
                </button>
              </details>
            )}
          {room.game === "spyfall" && live && (
            <details className="spy-guess">
              <summary>Possible locations</summary>
              <p className="location-list">{LOCATIONS.join(" · ")}</p>
            </details>
          )}
          {phase === "vote" && (
            <p className="fine-print">
              {room.voted.length} / {alive.length} ballots submitted.
            </p>
          )}
          {expired && (
            <button
              className="button primary full"
              disabled={busy}
              onClick={() => act("advance")}
            >
              Time's up / continue →
            </button>
          )}
        </div>
      </section>
      <Guide id={room.game} game={game} />
      {!arcade[room.game] && phase !== "reveal" && (
        <section className="panel activity">
          <div className="panel-heading">
            <p className="eyebrow">ROOM ACTIVITY</p>
            <span>{room.feed.length} events</span>
          </div>
          <div className="feed" ref={feedRef} aria-live="polite">
            {room.feed.length ? (
              room.feed.map((x, i) => (
                <div
                  key={`${i}-${x.text}`}
                  className={`feed-entry ${x.type === "system" ? "system" : ""}`}
                >
                  <b>{x.name || "SYSTEM"}</b>
                  <span>{x.text}</span>
                </div>
              ))
            ) : (
              <p className="muted">
                Clues, questions and discussion will appear here.
              </p>
            )}
          </div>
        </section>
      )}
    </>
  );
}
