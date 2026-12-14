import { wordCategories } from "./word-categories.mjs";

export const timers = {
  reveal: 45,
  clue: 35,
  question: 35,
  answer: 45,
  discussion: 90,
  vote: 45,
  guess: 35,
  night: 60,
  defence: 30,
  lastWords: 20,
  study: 6,
  play: 60,
  judge: 45,
};

export const presets = {
  "Quick Play": timers,
  Chill: {
    ...timers,
    clue: 60,
    vote: 90,
    play: 120,
    discussion: 120,
    night: 90,
    judge: 75,
    guess: 60,
  },
  Chaos: {
    ...timers,
    clue: 15,
    vote: 20,
    play: 30,
    discussion: 60,
    night: 30,
    judge: 20,
    guess: 20,
  },
};
export const choices = {
  category: wordCategories,
  capacity: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  mafia: [0, 1, 2, 3],
  imposters: [0, 1, 2, 3],
  matching: ["Exact", "Normalized", "Synonyms"],
  idle: [0, 15, 30, 60, 120],
  points: [1, 2, 3],
  difficulty: ["Normal", "Hard", "Easy", "Mixed"],
  ballot: ["Plurality", "Majority"],
  tie: ["Default", "Revote"],
  language: ["English", "Hindi", "Hinglish"],
};
export const defaults = {
  ...timers,
  capacity: 12,
  category: "Mixed",
  mafia: 0,
  imposters: 0,
  idle: 0,
  bodyguard: false,
  tracker: false,
  trial: false,
  hintMode: false,
  freeClues: false,
  matching: "Synonyms",
  points: 1,
  difficulty: "Normal",
  ballot: "Plurality",
  tie: "Default",
  language: "English",
  randomFirst: true,
  manual: false,
  changes: false,
  anonymous: true,
};
export function options(data, count, min, fail) {
  const result = { ...defaults };
  for (const [key, initial] of Object.entries(defaults)) {
    const value = data[key] ?? initial;
    const valid = Object.hasOwn(timers, key)
      ? Number.isInteger(value) && value >= 5 && value <= 600
      : choices[key]
        ? choices[key].includes(value)
        : typeof value === "boolean";
    if (!valid)
      fail(
        "Invalid " +
          key +
          (Object.hasOwn(timers, key)
            ? " time. Use 5–600 whole seconds."
            : "."),
      );
    result[key] = value;
  }
  if (result.capacity < Math.max(count, min))
    fail("Keep enough seats for this game and group.");
  return result;
}
export function timing(r, p, seconds) {
  if (!seconds) return 0;
  if ((r.options?.manual ?? r.local) && p !== "study") return 0;
  if (r.local && p === "reveal") return 0;
  return r.options?.[p] ?? seconds;
}
export function refreshExpiry(r, now, action) {
  if (
    r.local ||
    !r.order.length ||
    ["close", "pulse", "away", "longer", "resume"].includes(action)
  )
    return;
  const minutes =
    r.options?.idle || (["finished", "lobby"].includes(r.phase) ? 30 : 60);
  const interval = minutes * 60000;
  r.expiresAt = Math.min(
    r.createdAt + 21600000,
    now + interval + (r.bonus || 0),
  );
}
export const packs = {
  Hindi: {
    caption: [
      "जब मम्मी ने ग्रुप चैट पढ़ ली",
      "ऑटो वाले ने मीटर चालू किया",
      "जब चाय में बिस्कुट डूब गया",
      "शादी में डीजे का आखिरी गाना",
    ],
    wrong: [
      "गोलगप्पा गोल क्यों होता है?",
      "चाँद पर चाय कैसे बनती है?",
      "ट्रेन हमेशा लेट क्यों होती है?",
    ],
    pairs: [
      "बारिश का नाश्ता",
      "शादी का गाना",
      "मुंबई की पहचान",
      "चाय के साथ क्या लोगे?",
    ],
    consensus: ["दीवाली", "क्रिकेट", "रेल यात्रा", "बॉलीवुड", "पानी पूरी"],
    likely: [
      "कौन शादी में सबसे पहले नाचेगा?",
      "कौन अपना स्टेशन भूल जाएगा?",
      "कौन चाय की दुकान खोलेगा?",
    ],
    either: ["चाय|कॉफी", "समोसा|कचौरी", "गोवा|मनाली", "क्रिकेट|कबड्डी"],
  },
  Hinglish: {
    caption: [
      "Jab papa ne meme forward kiya",
      "Baarish mein auto mil gaya",
      "Shaadi ka missing gulab jamun",
      "Jab Wi-Fi gaya aur match shuru hua",
    ],
    wrong: [
      "Chai ka password kya hai?",
      "Auto wale bhaiya Mars ka kitna lenge?",
      "Samosa triangle kyun hai?",
    ],
    pairs: [
      "Monsoon ka snack",
      "Shaadi ka dance song",
      "Mumbai ka landmark",
      "Tiffin mein kya hai?",
    ],
    consensus: [
      "Gully cricket",
      "Dilli ki sardi",
      "Chai break",
      "Baarish",
      "Filmy dialogue",
    ],
    likely: [
      "Kaun baraat mein DJ banega?",
      "Kaun station miss karega?",
      "Kaun midnight maggi banayega?",
    ],
    either: ["Chai|Coffee", "Dosa|Paratha", "Goa|Manali", "Cricket|Kabaddi"],
  },
};
