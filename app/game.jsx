import { useRef, useState, useEffect } from "react";
import { LOCATIONS, PHASES } from "../lib/catalog.mjs";
import { arcade } from "../lib/arcade.mjs";
import { Controls, Poster, Breakdown, Task } from "./arcade";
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
      {initials(name)}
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
export function Lobby({ local = false, room, uid, game, busy, act, copy }) {
  const host = room.host === uid;
  const [rounds, setRounds] = useState(room.settings.rounds),
    [discussion, setDiscussion] = useState(room.settings.discussion);
  useEffect(() => {
    setRounds(room.settings.rounds);
    setDiscussion(room.settings.discussion);
  }, [room.settings.rounds, room.settings.discussion]);
  return (
    <section className="panel lobby">
      <div className={`lobby-art ${game.color}`}>
        <Poster id={room.game} />
        <div>
          <p className="eyebrow">ROOM IS OPEN</p>
          <h2>
            Gather your
            <br />
            usual suspects.
          </h2>
        </div>
      </div>
      <div className="panel-content">
        <p className="muted">
          {room.order.length >= game.min
            ? "The crew is ready. Start whenever everyone is here."
            : `Waiting for ${game.min - room.order.length} more player${game.min - room.order.length === 1 ? "" : "s"}.`}
        </p>
        <div
          className="seat-progress"
          aria-label={`${room.order.length} of ${game.min} required players`}
        >
          {Array.from({ length: game.min }, (_, i) => (
            <span className={i < room.order.length ? "filled" : ""} key={i} />
          ))}
        </div>
        <details className="tools">
          <summary>How to play · {game.name}</summary>
          <ol className="rules">
            {game.rules.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </details>
        {host && <Controls {...{ room, act, busy, local }} />}
        {!local && (
          <button
            className="button ghost full"
            onClick={() =>
              copy(
                `${location.origin}/?room=${room.code}`,
                "Invite link copied",
              )
            }
          >
            Copy invite link ↗
          </button>
        )}
        {!arcade[room.game] && (
          <div className="settings">
            <p className="eyebrow">ROUND SETTINGS</p>
            <div className="settings-row">
              {room.game !== "mafia" && (
                <Field label="Clue / question circuits">
                  <select
                    disabled={!host || busy}
                    value={rounds}
                    onChange={(e) => setRounds(+e.target.value)}
                  >
                    <option value={1}>1 circuit</option>
                    <option value={2}>2 circuits</option>
                    <option value={3}>3 circuits</option>
                  </select>
                </Field>
              )}
              <Field label="Discussion time">
                <select
                  disabled={!host || busy}
                  value={discussion}
                  onChange={(e) => setDiscussion(+e.target.value)}
                >
                  <option value={60}>60 seconds</option>
                  <option value={90}>90 seconds</option>
                  <option value={120}>120 seconds</option>
                </select>
              </Field>
            </div>
            {host &&
              (rounds !== room.settings.rounds ||
                discussion !== room.settings.discussion) && (
                <button
                  className="button ghost small"
                  disabled={busy}
                  onClick={() => act("settings", { rounds, discussion })}
                >
                  Save settings
                </button>
              )}
          </div>
        )}
        {host ? (
          <button
            className="button primary full"
            disabled={
              busy ||
              room.order.length < game.min ||
              rounds !== room.settings.rounds ||
              discussion !== room.settings.discussion
            }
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
      </div>
    </section>
  );
}
function SecretCard({ priv, room, uid }) {
  const [shown, setShown] = useState(false);
  if (!priv || !priv.role)
    return (
      <div className="secret-card">
        <p>Loading your private role…</p>
      </div>
    );
  const outsider = ["Imposter", "Spy", "Mafia"].includes(priv.role);
  return (
    <section className={`secret-card ${shown && outsider ? "outsider" : ""}`}>
      <div className="secret-head">
        <p className="eyebrow">◉ YOUR EYES ONLY</p>
        <button className="text-button" onClick={() => setShown(!shown)}>
          {shown ? "Hide role" : "Reveal role"}
        </button>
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
          {priv.role === "Doctor" && <p>Protect one player every night.</p>}
          {priv.role === "Detective" && <p>Investigate a player each night.</p>}
          {priv.role === "Citizen" && (
            <p>Watch the group. Vote out the mafia.</p>
          )}
          {priv.intel?.length > 0 && (
            <div className="intel">
              {priv.intel.map((x, i) => (
                <p key={i}>
                  Night {x.cycle}: {x.name} — {x.mafia ? "MAFIA" : "NOT MAFIA"}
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
  busy,
  remaining,
  act,
}) {
  const [text, setText] = useState(""),
    [choice, setChoice] = useState(""),
    [guess, setGuess] = useState("");
  const host = local || room.host === uid,
    me = room.players[uid],
    live = me?.alive,
    phase = room.phase,
    turn = room.turn === uid,
    expired = remaining === 0 && Boolean(room.deadline);
  const canAct = !busy && !expired && live;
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
      setText("");
      setChoice("");
      setGuess("");
    }
  };
  function selectPlayer(ids, label = "Choose a player") {
    return (
      <Field label={label}>
        <select
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
          disabled={!canAct}
        >
          <option value="">Select player</option>
          {ids.map((id) => (
            <option key={id} value={id}>
              {room.players[id].name}
              {id === uid ? " (you)" : ""}
            </option>
          ))}
        </select>
      </Field>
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
    const winner = room.result?.winners.includes(uid);
    return (
      <section className="panel result">
        <div className={`result-banner ${winner ? "won" : "lost"}`}>
          <p className="eyebrow">ROUND {room.round} / CASE CLOSED</p>
          <div className="result-symbol">{winner ? "✳" : "×"}</div>
          <h2>
            {room.result.cancelled
              ? "Cancelled"
              : local
                ? "Round complete"
                : winner
                  ? "You win."
                  : "Outplayed."}
          </h2>
          <p>{room.result?.reason}</p>
        </div>
        <div className="panel-content">
          <p className="eyebrow">THE REVEAL</p>
          {(room.result?.word || room.result?.location) && (
            <div className="answer-reveal">
              <span>THE SECRET</span>
              <b>{room.result.word || room.result.location}</b>
            </div>
          )}
          <Breakdown room={room} />
          <div className="reveal-list">
            {room.order.map((id, i) => (
              <div className="player" key={id}>
                <Avatar name={room.players[id].name} index={i} />
                <div className="player-name">
                  <b>{room.players[id].name}</b>
                  <span>{room.result?.roles[id]}</span>
                </div>
                <span>{room.players[id].score} pts</span>
                {room.result?.winners.includes(id) && (
                  <span className="check">+1</span>
                )}
              </div>
            ))}
          </div>
          {host ? (
            <button
              className="button primary full"
              disabled={busy}
              onClick={() => act("reset")}
            >
              Back to lobby / play again →
            </button>
          ) : (
            <p className="waiting">
              Waiting for the host to open the next round.
            </p>
          )}
        </div>
      </section>
    );
  }
  return (
    <>
      {!arcade[room.game] && (!local || phase !== "discussion") && (
        <SecretCard key={`${room.round}`} room={room} priv={priv} uid={uid} />
      )}
      <section className="panel phase-panel">
        <div className="phase-top">
          <div>
            <p className="eyebrow">
              {arcade[room.game]
                ? game.tag
                : room.game === "mafia"
                  ? `DAY / NIGHT ${room.cycle}`
                  : `CIRCUIT ${Math.min(room.cycle, room.settings.rounds)} OF ${room.settings.rounds}`}
            </p>
            <h2 aria-live="polite">{PHASES[phase]}</h2>
          </div>
          {(!local || phase === "study") && (
            <div
              className={`timer ${remaining <= 10 ? "urgent" : ""}`}
              aria-label={`${remaining} seconds remaining`}
            >
              {timeText(remaining)}
              <small>TIME LEFT</small>
            </div>
          )}
        </div>
        <p className="notice" role="status">
          {room.notice}
        </p>
        <div className="phase-body">
          {arcade[room.game] ? (
            <Task {...{ room, uid, priv, act, expired }} disabled={!canAct} />
          ) : !live && !(local && phase === "discussion") ? (
            <div className="waiting">
              You're a spectator. Watch the remaining players.
            </div>
          ) : phase === "clue" ? (
            turn ? (
              <>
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
              {host && (
                <button
                  className="button ghost full"
                  disabled={busy}
                  onClick={() => act("advance")}
                >
                  End discussion / open voting →
                </button>
              )}
            </>
          ) : phase === "vote" ? (
            room.voted.includes(uid) ? (
              <p className="waiting">
                ✓ Your ballot is locked. Waiting for the crew.
              </p>
            ) : (
              <>
                {selectPlayer(
                  alive.filter((id) => id !== uid),
                  "Who is suspicious?",
                )}
                <button
                  className="button primary full"
                  disabled={!canAct || !selected}
                  onClick={() => submit("vote", { target: choice })}
                >
                  Lock secret vote →
                </button>
                <p className="fine-print">
                  Your individual vote is private. The tally will be revealed
                  after voting.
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
            ) : !["Mafia", "Doctor", "Detective"].includes(priv.role) ? (
              <p className="waiting">
                The city is asleep. Wait for the night roles.
              </p>
            ) : priv.nightActed && priv.nightSeq === room.phaseSeq ? (
              <p className="waiting">✓ Your night action is locked.</p>
            ) : (
              <>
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
      {!arcade[room.game] && (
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
