const definitions = [
  [
    "trivia",
    "Brainwave",
    "Trivia",
    "Pick the right answer from four choices. Everyone correct scores.",
    "#c2afff",
    "?",
  ],
  [
    "closest",
    "Ballpark",
    "Estimation",
    "Estimate a number. The closest guess wins, including ties.",
    "#ffc976",
    "≈",
  ],
  [
    "scramble",
    "Unspun",
    "Word puzzle",
    "Unscramble the letters to find the original word.",
    "#92dceb",
    "Aa",
  ],
  [
    "memory",
    "Afterimage",
    "Memory",
    "Study the sequence for six seconds, then type the digits in order.",
    "#feaccc",
    "01",
  ],
  [
    "math",
    "Quick Sum",
    "Mental math",
    "Solve the equation. Multiply before adding. All correct answers score.",
    "#bfe994",
    "×",
  ],
  [
    "odd",
    "Misfit",
    "Pattern spotting",
    "Four things, one exception. Pick the one that breaks the rule.",
    "#f59e86",
    "◇",
  ],
  [
    "caption",
    "Punchline",
    "Comedy",
    "Write a caption. Vote anonymously for a different player’s line. Most votes wins.",
    "#ffe282",
    "”",
  ],
  [
    "category",
    "One of One",
    "Word game",
    "Write something in the category. Matching answers cancel. Vote for the best unique answer.",
    "#acdec0",
    "A",
  ],
  [
    "likely",
    "Usual Suspect",
    "Group poll",
    "Nominate another player. The most nominated players score.",
    "#8ec6ff",
    "◎",
  ],
  [
    "minority",
    "Against the Tide",
    "Prediction",
    "Choose a side. The smaller nonempty group scores. A split tie scores nothing.",
    "#ffb27e",
    "½",
  ],
  [
    "consensus",
    "In Sync",
    "Mind reading",
    "Type the first thing you associate with the prompt. The largest matching groups score.",
    "#d1bcff",
    "∞",
  ],
  [
    "bid",
    "Low Key",
    "Strategy",
    "Secretly pick a number from 1 to 9. The lowest number nobody else picked wins.",
    "#dbe975",
    "↓",
  ],
];
export const arcade = Object.fromEntries(
  definitions.map(([id, name, tag, description, tint, glyph]) => [
    id,
    {
      name,
      tag,
      description,
      tint,
      glyph,
      min: ["likely", "minority", "caption", "category"].includes(id) ? 3 : 2,
      max: 12,
      duration: "1–3 min",
      rules: [
        description,
        "One point per winner. Missing submissions abstain. Tied leaders share the win.",
      ],
    },
  ]),
);
export const packGames = [
  "caption",
  "category",
  "consensus",
  "likely",
  "scramble",
];
const prompts = {
  caption: [
    "A pigeon walks into a job interview",
    "The last text before the spaceship lost contact",
    "An apology from a talking fridge",
    "Your dog’s secret diary",
    "The worst possible wedding toast",
    "A fortune cookie written by a villain",
    "A new slogan for Monday",
    "An alien reviews planet Earth",
  ],
  category: [
    "Something in a hotel",
    "A red food",
    "A movie set in space",
    "Something that squeaks",
    "A city starting with B",
    "A team sport",
    "A yellow object",
    "Something found in a backpack",
  ],
  consensus: [
    "Midnight",
    "Vacation",
    "Breakfast",
    "Magic",
    "Winter",
    "School",
    "Superhero",
    "Speed",
    "Beach",
    "Lucky",
    "Space",
    "Music",
  ],
  likely: [
    "Who would befriend a ghost?",
    "Who would survive on a desert island?",
    "Who would become a game show host?",
    "Who would pack for a trip ten minutes before leaving?",
    "Who would adopt twelve cats?",
    "Who would accidentally go viral?",
    "Who would win a dance battle?",
    "Who would invent a holiday?",
  ],
  scramble: [
    "BALLOON",
    "VOLCANO",
    "COMPASS",
    "PENGUIN",
    "SKYLINE",
    "FESTIVAL",
    "CRYSTAL",
    "POPCORN",
    "OCTOPUS",
    "MELODY",
    "THUNDER",
    "PLANET",
  ],
  minority: [
    "Sunrise|Sunset",
    "Cats|Dogs",
    "Beach|Mountains",
    "Sweet|Salty",
    "Fly|Teleport",
    "Past|Future",
    "Rain|Snow",
    "Stage|Audience",
  ],
  trivia: [
    "Largest planet?|Jupiter|Saturn|Neptune|Earth",
    "Capital of Kenya?|Nairobi|Mombasa|Accra|Lagos",
    "Which element is Fe?|Iron|Fluorine|Gold|Lead",
    "Who wrote Hamlet?|Shakespeare|Dickens|Austen|Homer",
    "Square root of 169?|13|11|17|19",
    "Which animal is a mammal?|Whale|Shark|Salmon|Trout",
    "Which is a prime number?|29|21|27|33",
    "Which is a dwarf planet?|Pluto|Venus|Mars|Mercury",
  ],
  odd: [
    "Only fruit|Pear|Carrot|Potato|Radish",
    "Only even number|18|11|13|17",
    "Only non-metal|Oxygen|Iron|Silver|Tin",
    "Only flightless bird|Emu|Eagle|Pigeon|Sparrow",
    "Only ocean|Atlantic|Asia|Europe|Africa",
    "Only string instrument|Cello|Flute|Trumpet|Clarinet",
    "Only moon|Titan|Mars|Earth|Venus",
  ],
  closest: [
    "Minutes in a week|10080",
    "Keys on a standard piano|88",
    "Squares on a chessboard (unit squares)|64",
    "Days in 12 non-leap years|4380",
    "Metres in a marathon|42195",
    "Seconds in a day|86400",
    "Faces of a dodecahedron|12",
    "Cards in four standard decks without jokers|208",
  ],
};
export const normalizeAnswer = (x) =>
  x.normalize("NFKC").toLowerCase().trim().replace(/\s+/g, " ");
export function challenge(game, pack, last, rng, shuffle) {
  const list = pack?.length ? pack : prompts[game] || [""];
  const available = list.filter((x) => x !== last);
  const source = available.length ? available[rng(available.length)] : list[0];
  let [title, ...options] = pack?.length ? [source] : source.split("|");
  let answer = null,
    kind = "text",
    hint = "";
  switch (game) {
    case "trivia":
    case "odd":
      answer = options[0];
      options = shuffle(options, rng);
      if (game === "odd") {
        hint = title;
        title = "Which one doesn’t belong?";
      }
      break;
    case "closest":
      answer = options.pop();
      kind = "number";
      break;
    case "math": {
      const a = rng(70) + 10,
        b = rng(13) + 2,
        c = rng(10) + 2;
      title = a + " + " + b + " × " + c;
      answer = String(a + b * c);
      kind = "number";
      break;
    }
    case "memory":
      answer = Array.from({ length: 7 }, () => rng(10)).join("");
      title = answer;
      kind = "digits";
      break;
    case "scramble":
      answer = title;
      title = shuffle([...title], rng).join("");
      if (title === answer) title = title.slice(1) + title[0];
      break;
    case "bid":
      title = "Find the lowest unique number";
      options = Array.from({ length: 9 }, (_, i) => String(i + 1));
      break;
    case "minority":
      options.unshift(title);
      title = "Choose the quieter side";
      break;
  }
  return { source, answer, hint, task: { title, options, kind } };
}
export function evaluate(game, answers, answer) {
  const entries = Object.entries(answers);
  const groups = new Map();
  for (const [id, value] of entries) {
    const key = normalizeAnswer(value);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(id);
  }
  const sets = [...groups.values()];
  switch (game) {
    case "category":
      return sets.filter((g) => g.length === 1).flat();
    case "minority":
      return sets.length === 2 && sets[0].length !== sets[1].length
        ? sets.sort((a, b) => a.length - b.length)[0]
        : [];
    case "bid":
      return (
        [...groups]
          .filter(([, ids]) => ids.length === 1)
          .sort(([a], [b]) => Number(a) - Number(b))[0]?.[1] || []
      );
    case "consensus": {
      const max = Math.max(2, ...sets.map((g) => g.length));
      return sets.filter((g) => g.length === max).flat();
    }
    case "closest": {
      const diff = (x) => Math.abs(Number(x) - Number(answer));
      const best = Math.min(...entries.map(([, x]) => diff(x)));
      return entries.filter(([, x]) => diff(x) === best).map(([id]) => id);
    }
    default:
      return entries
        .filter(([, x]) => normalizeAnswer(x) === normalizeAnswer(answer))
        .map(([id]) => id);
  }
}
