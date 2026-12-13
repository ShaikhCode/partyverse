export const presets = {
  "Quick Play": { clue: 35, vote: 45, play: 60, discussion: 90 },
  Chill: { clue: 60, vote: 90, play: 120, discussion: 120 },
  Chaos: { clue: 15, vote: 20, play: 30, discussion: 60 },
};
export const choices = {
  category: ["Mixed", "Food", "Everyday", "Places", "Entertainment", "Nature"],
  clue: [15, 35, 60],
  vote: [20, 45, 90],
  play: [30, 60, 120],
  discussion: [60, 90, 120],
  capacity: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  mafia: [0, 1, 2],
  points: [1, 2, 3],
  difficulty: ["Normal", "Hard"],
  ballot: ["Plurality", "Majority"],
  tie: ["Default", "Revote"],
  language: ["English", "Hindi", "Hinglish"],
};
export const defaults = {
  ...presets["Quick Play"],
  capacity: 12,
  category: "Mixed",
  mafia: 0,
  points: 1,
  difficulty: "Normal",
  ballot: "Plurality",
  tie: "Default",
  language: "English",
  randomFirst: false,
  manual: false,
  changes: false,
  anonymous: true,
};
export function options(data, count, min, fail) {
  const result = {};
  for (const [key, initial] of Object.entries(defaults)) {
    const value = data[key] ?? initial;
    if (
      choices[key] ? !choices[key].includes(value) : typeof value !== "boolean"
    )
      fail("Invalid " + key + ".");
    result[key] = value;
  }
  if (result.capacity < Math.max(count, min))
    fail("Keep enough seats for this game and group.");
  return result;
}
export function timing(r, p, seconds) {
  if (!seconds) return 0;
  const prefs = r.options || {};
  if (!r.local && prefs.manual && p !== "study") return 0;
  return (
    {
      clue: prefs.clue,
      question: prefs.clue,
      answer: prefs.clue,
      vote: prefs.vote,
      judge: prefs.vote,
      play: prefs.play,
      discussion: prefs.discussion,
    }[p] ?? seconds
  );
}
export function refreshExpiry(r, now, action) {
  if (
    r.local ||
    !r.order.length ||
    ["close", "pulse", "away", "longer", "resume"].includes(action)
  )
    return;
  const interval = ["finished", "lobby"].includes(r.phase) ? 1800000 : 3600000;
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
