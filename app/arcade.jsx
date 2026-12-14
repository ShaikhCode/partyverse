import { useState } from "react";
import { packGames } from "../lib/arcade.mjs";
import { GAMES } from "../lib/catalog.mjs";

import { QRCodeSVG } from "qrcode.react";

export function Invite({ code }) {
  const [open, toggle] = useState(false);
  return (
    <>
      <button
        className="button ghost small"
        onClick={() => toggle(!open)}
        aria-expanded={open}
      >
        {open ? "Hide QR" : "Scan to join"}
      </button>
      {open && (
        <div className="qr">
          <QRCodeSVG
            value={location.origin + "/?room=" + code}
            size={184}
            marginSize={4}
            title="Room invite"
          />
          <p>{code}</p>
        </div>
      )}
    </>
  );
}
function Pack({ act, busy, room }) {
  const [value, set] = useState("");
  const [category, setCategory] = useState("");
  const items = value
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  return (
    <details className="tools">
      <summary>Custom pack · {room.packSize || "Default"}</summary>
      {room.game === "imposter" && (
        <label className="field">
          Category hint (optional)
          <input
            maxLength={32}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Family traditions"
          />
        </label>
      )}
      <label className="field">
        {room.game === "imposter"
          ? "3–15 words · all players should know this pack"
          : room.game === "scramble"
            ? "English words, 3–18 letters"
            : "Prompts, up to 48 characters"}{" "}
        · one per line, up to 15
        <textarea
          value={value}
          rows={5}
          maxLength={740}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button
        className="button ghost small"
        disabled={busy || items.length > 15}
        onClick={async () => {
          if (
            await act("pack", { items, category: category.trim() || "Custom" })
          ) {
            set("");
            setCategory("");
          }
        }}
      >
        {items.length ? "Use these " + items.length : "Restore default pack"}
      </button>
    </details>
  );
}
export function Controls({ room, act, busy, local }) {
  return (
    <div className="controls">
      <label className="field">
        Switch game
        <select
          disabled={busy}
          value={room.game}
          onChange={(e) => act("game", { game: e.target.value })}
        >
          {Object.entries(GAMES).map(([id, g]) => (
            <option
              key={id}
              value={id}
              disabled={local && room.order.length < g.min}
            >
              {g.name} · {g.min}+ players
            </option>
          ))}
        </select>
      </label>
      {!local && (
        <label className="field">
          Room mode
          <select
            disabled={busy}
            value={room.mode || "online"}
            onChange={(e) => act("mode", { mode: e.target.value })}
          >
            <option value="online">Online · text discussion</option>
            <option value="party">Party · talk in person</option>
          </select>
        </label>
      )}
      {packGames.includes(room.game) && (
        <Pack key={room.game} {...{ room, act, busy }} />
      )}
      {!room.cup?.left && (
        <button
          className="text-button"
          disabled={busy}
          onClick={() => act("cup")}
        >
          Start a three-round cup ↗
        </button>
      )}
    </div>
  );
}
export function Scores({ room }) {
  const cup = room.cup;
  const standings = (score) =>
    [...room.order]
      .sort((a, b) => score(b) - score(a))
      .map((id) => (
        <div className="rank" key={id}>
          <span>{room.players[id].name}</span>
          <b>{score(id)} pts</b>
        </div>
      ));
  return (
    <section className="panel board">
      {cup && (
        <>
          <h3>
            {cup.left ? "Cup · " + cup.left + " left" : "Final cup standings"}
          </h3>
          {standings((id) => cup.scores[id] || 0)}
        </>
      )}
      <h3>Session standings</h3>
      {standings((id) => room.players[id].score)}
    </section>
  );
}
export function Task({ room, uid, priv, act, disabled, expired }) {
  const [text, set] = useState("");
  const { task, phase, game } = room;
  const judge = phase === "judge";
  const choices =
    game === "likely"
      ? room.order.filter((x) => room.players[x].alive)
      : task.options;
  const locked = room.voted.includes(uid);
  return (
    <div className="task">
      <h2 dir="auto">
        {expired && phase === "study" ? "Time’s up" : task.title}
      </h2>
      {phase === "study" ? (
        <p>Remember these digits</p>
      ) : locked ? (
        <p role="status">
          Locked in · {room.voted.length}/
          {room.order.filter((id) => room.players[id].alive).length}
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act("submit", { text });
          }}
        >
          {choices.length ? (
            <div className="choices" data-game={game}>
              {choices.map((value, i) => {
                const key = judge ? String(i) : value;
                const blocked = judge
                  ? priv?.judgeSeq !== room.phaseSeq || priv.ownEntry === i
                  : game === "likely" && value === uid;
                return (
                  <button
                    type="button"
                    disabled={disabled || blocked}
                    key={i}
                    aria-pressed={text === key}
                    className="button ghost"
                    onClick={() => set(key)}
                  >
                    {game === "likely" ? room.players[value].name : value}
                  </button>
                );
              })}
            </div>
          ) : (
            <label className="field">
              Your answer
              <input
                autoComplete="off"
                inputMode={
                  task.kind === "digits"
                    ? "numeric"
                    : task.kind === "number"
                      ? "decimal"
                      : "text"
                }
                maxLength={
                  task.kind === "digits"
                    ? room.options?.difficulty === "Hard"
                      ? 9
                      : 7
                    : 96
                }
                disabled={disabled}
                value={text}
                onChange={(e) => set(e.target.value)}
              />
            </label>
          )}
          <button
            disabled={disabled || !text.trim()}
            className="button primary full"
          >
            {judge ? "Lock vote" : "Lock answer"} →
          </button>
          <button
            type="button"
            className="text-button"
            disabled={disabled}
            onClick={() => act("submit", { pass: true })}
          >
            Pass this turn
          </button>
        </form>
      )}
    </div>
  );
}
export function Breakdown({ room }) {
  const result = room.result;
  return (
    <>
      {result.tally?.length > 0 && (
        <>
          <h3>Final tally</h3>
          {result.tally.map(({ name, votes }) => (
            <div key={name} className="rank">
              <span>{name}</span>
              <b>{votes}</b>
            </div>
          ))}
        </>
      )}
      {result.responses?.length > 0 && (
        <>
          <h3>Answers</h3>
          {result.responses.map(({ name, value }) => (
            <div key={name} className="rank">
              <b>{name}</b>
              <span>{value}</span>
            </div>
          ))}
        </>
      )}
    </>
  );
}
