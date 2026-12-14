import { useEffect, useState } from "react";
import { PHASES } from "../lib/catalog.mjs";

const lessons = {
  imposter: [
    [
      "Your word is mango. What’s a fair clue?",
      "Monsoon",
      "Mango shake",
      "Hint at the season. Never say the word itself.",
      1,
    ],
    [
      "You have a blank card. What now?",
      "Name the secret",
      "Fit in with a clue",
      "Listen for a theme. Save your guess for a vote against you.",
      2,
    ],
    [
      "The first imposter misses their guess. One remains.",
      "Discuss and vote again",
      "Reveal the word",
      "Keep the word secret until every imposter is caught.",
      1,
    ],
  ],
  mafia: [
    [
      "The Mafia and Doctor both pick Jo. What happens?",
      "Jo survives",
      "Jo leaves",
      "Protection resolves before an elimination.",
      1,
    ],
    [
      "You’re Detective. Who receives your finding?",
      "All the town",
      "Just you",
      "Decide what to tell the group. Public claims can be bluffs.",
      2,
    ],
    [
      "Two Mafia and two town remain. Who wins?",
      "Mafia",
      "Town",
      "Parity gives Mafia control. Town must remove every Mafia player first.",
      1,
    ],
  ],
  near: [
    [
      "Both cards say ‘Your word’. Who has the odd one?",
      "The first speaker",
      "You can’t tell yet",
      "Listen for clues close to yours, but a little off.",
      2,
    ],
  ],
  spyfall: [
    [
      "How do you ask about the airport?",
      "What’s the longest wait here?",
      "Which airport is this?",
      "Ask a question only someone there could answer. Protect the location.",
      1,
    ],
  ],
};
export function Guide({ id, game }) {
  const [step, go] = useState(0);
  const [choice, choose] = useState(null);
  const steps = lessons[id];
  const item = steps?.[step];
  return (
    <details className="tools guide">
      <summary>How to play · {game.name}</summary>
      <ol className="rules">
        {game.rules.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
      {item && (
        <div className="lesson">
          <p className="eyebrow">
            TRY IT · {step + 1} / {steps.length}
          </p>
          <strong>{item[0]}</strong>
          <div className="rack">
            {[1, 2].map((i) => (
              <button
                key={i}
                className="button ghost"
                aria-pressed={choice === i}
                onClick={() => choose(i)}
              >
                {item[i]}
              </button>
            ))}
          </div>
          {choice && (
            <p role="status">
              {choice === item[4] ? "Exactly. " : "Try again. "}
              {item[3]}
            </p>
          )}
          {choice === item[4] && (
            <button
              className="text-button"
              onClick={() => {
                go(step + 1);
                choose(null);
              }}
            >
              {step === steps.length - 1
                ? "Finish practice"
                : "Next situation →"}
            </button>
          )}
        </div>
      )}
      {steps && !item && (
        <button className="text-button" onClick={() => go(0)}>
          Practice again
        </button>
      )}
    </details>
  );
}

// Read only the public phase and its outcome. Never pass a private view here.
export function Narrator({ room }) {
  const [enabled, set] = useState(false);
  const [available, show] = useState(false);
  useEffect(() => {
    show("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
  }, []);
  const phase = room.phase;
  const line = room.paused
    ? "Game paused."
    : phase === "lobby"
      ? "Narrator ready."
      : phase === "finished"
        ? room.result.reason
        : phase === "night"
          ? (room.cycle > 1
              ? room.feed.findLast(
                  (x) =>
                    x.type === "system" &&
                    /was voted out|Nobody was eliminated/.test(x.text),
                )?.text || ""
              : "") +
            " Night " +
            room.cycle +
            ". Everyone, check your own screen privately."
          : phase === "discussion"
            ? "Morning " +
              room.cycle +
              ". " +
              room.notice +
              " Discuss your suspicions."
            : PHASES[phase] + ". " + room.notice;
  useEffect(() => {
    if (!enabled) return;
    const speech = new SpeechSynthesisUtterance(line);
    speech.lang = "en";
    speechSynthesis.speak(speech);
    return () => speechSynthesis.cancel();
  }, [enabled, line]);
  return available ? (
    <button
      className="text-button"
      aria-pressed={enabled}
      onClick={() => set(!enabled)}
    >
      Voice narrator {enabled ? "on" : "off"}
    </button>
  ) : null;
}
export function MatchReport({ result }) {
  if (!result.timeline) return null;
  return (
    <section className="recap">
      <h3>City report</h3>
      <div className="stats">
        {Object.entries(result.stats).map(([key, value]) => (
          <span key={key}>
            <b>{String(value)}</b>{" "}
            {key.replace(/[A-Z]/g, (m) => " " + m.toLowerCase())}
          </span>
        ))}
      </div>
      <details>
        <summary>Match timeline</summary>
        <ol className="rules">
          {result.timeline.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ol>
      </details>
    </section>
  );
}
