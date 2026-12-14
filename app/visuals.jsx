const paths = {
  sound: "M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6",
  users:
    "M15 20v-2a6 5 0 0 0-12 0v2 M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M16 5q6 2 0 6m1 3q5 1 4 6",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6m0-10v.3",
  join: "M14 4h6v16h-6m-11-8h12m-5-5 5 5-5 5",
  close: "M5 5l14 14M5 19 19 5",
};
export function Icon({ name }) {
  return (
    <svg
      width="20"
      height="20"
      aria-hidden="true"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export const color = (id) =>
  ({ imposter: "#bcfa61", mafia: "#ff917f", spyfall: "#85caff" })[id];
const symbols = {
  near: "M68 52a29 29 0 1 1-58 0 29 29 0 1 1 58 0M110 52a29 29 0 1 1-58 0 29 29 0 1 1 58 0M32 48v9m52-9v9",
  wrong: "M19 17h82v62H71L46 97V79H19zM44 32l32 32M44 64l32-32",
  either: "M60 96V60L20 22m0 32V22h31m9 38 40-38v32m0-32H69",
  bluff: "M22 30h54v65H22zM42 19l42-9 16 66-12 3M48 42l15 20-15 18-14-18z",
  mafia: "M19 59h82L84 20 61 29 37 20zM35 69l20 8-14 4zM85 69l-20 8 14 4z",
  spyfall:
    "M78 72l25 24M85 48a33 33 0 1 1-66 0 33 33 0 1 1 66 0M34 48q18-23 36 0-18 23-36 0M52 47v2",
  trivia: "M25 20h70v55H60L39 93V75H25zM51 39q8-13 17-3t-8 16v2m0 9v1",
  closest:
    "M15 47l78-23 11 36-78 23zM36 41l4 12m11-16 3 8m12-13 4 13m11-17 3 8",
  scramble: "M20 36l17-16 28 26 14-14 7 39-40-7 12-12zM22 79l20-18m31-26 19-17",
  memory:
    "M10 55Q60-15 110 55 60 125 10 55M80 55a20 20 0 1 1-40 0 20 20 0 1 1 40 0M60 53v4",
  math: "M20 35h28M34 21v28m30 17h30m-30 14h30M24 64l20 20m0-20L24 84M65 35h29",
  odd: "M23 19h27v27H23zM70 19h27v27H70zM23 62h27v27H23zM81 57l18 32H63z",
  caption: "M12 20h96v58H75L52 96V78H12zM38 49v1m22-1v1m22-1v1",
  category: "M60 10l12 28 33 4-24 22 7 32-28-17-28 17 7-32-24-22 33-4z",
  likely:
    "M20 90q3-30 40-30t40 30M79 35a19 19 0 1 1-38 0 19 19 0 1 1 38 0M90 12v18m-9-9h18",
  minority:
    "M18 61h84M60 24v68M41 92h38M18 61l16-35 16 35m20 0 16-35 16 35M34 26h52",
  consensus: "M52 33Q36 13 20 36T21 75Q38 91 60 54T98 33Q116 55 98 76T68 74",
  bid: "M21 16h78v78H21zM38 34v1m22 19v1m22 19v1",
  pairs: "M55 22H17v62h38zM66 22h38v62H66zM35 46v8m49-8v8",
  crowd: "M18 88V55h18v33zM51 88V36h18v52zM84 88V16h18v72z",
};
export function Sticker({ id }) {
  return (
    <svg viewBox="0 0 120 110" className="sticker" aria-hidden="true">
      <path
        fill="#fff"
        opacity=".56"
        d="M12 7l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM105 73l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"
      />
      {id === "imposter" ? (
        <g stroke="#18172a" strokeWidth="4" strokeLinejoin="round">
          <path
            fill="#7761fc"
            d="M12 98V54C12 3 104 0 104 54v44l-15-12-15 12-15-12-17 12-16-12z"
          />
          <path
            fill="#17162a"
            d="M20 42q35 9 75-4l-4 25q-18 18-36 0-22 17-32-1z"
          />
          <path
            fill="#fff"
            stroke="none"
            d="M30 49l19 7q-16 12-19-7m34 6 19-8q0 18-19 8"
          />
          <path strokeLinecap="round" d="M49 76l10-2" />
        </g>
      ) : id === "mafia" ? (
        <g stroke="#18172a" strokeWidth="4" strokeLinejoin="round">
          <circle cx="61" cy="54" r="46" fill="#ffd898" />
          <path d="M10 100Q11 72 42 69L78 69Q109 72 110 100Z" fill="#332c4e" />
          <path d="M32 43Q21 71 60 87Q95 71 88 43Z" fill="#19172a" />
          <path
            d="M34 51L54 56Q42 66 34 51M86 51L66 56Q78 66 86 51"
            fill="white"
            stroke="none"
          />
          <path d="M25 40L37 11L60 17L81 11L96 40Z" fill="#544380" />
          <path d="M30 29L91 29L96 40H25Z" fill="#ef735b" />
          <path d="M10 40H110Q122 48 60 48Q-2 48 10 40Z" fill="#201e36" />
          <path
            d="M29 67L55 99L30 87L36 82L22 80ZM91 67L65 99L90 87L84 82L98 80Z"
            fill="#8c7bc2"
          />
        </g>
      ) : (
        <path
          stroke="#19182a"
          strokeWidth="6.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
          d={symbols[id]}
        />
      )}
    </svg>
  );
}
