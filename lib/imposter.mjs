import { categoryFor, matchesWord, normalizeWord, wordPool } from "./words.mjs";

/** @typedef {(size: number) => number} RandomIndex */
/** @typedef {{category?: string, difficulty?: string, imposters?: number, matching?: string}} WordOptions */

// A guaranteed rotation would publicly clear the last outsider. Leave everyone
// eligible, with a soft penalty for consecutive appearances in this game.
/**
 * @param {string[]} shuffled
 * @param {Record<string,number>} previous
 * @param {number} count
 * @param {RandomIndex} rng
 */
export function chooseOutsiders(shuffled, previous, count, rng) {
  const preferred = [];
  const deferred = [];
  for (const id of shuffled) {
    const streak = previous[id] || 0;
    const odds = streak > 1 ? 8 : 2;
    if (streak && rng(odds) < odds - 1) deferred.push(id);
    else preferred.push(id);
  }
  return Object.fromEntries(
    preferred
      .concat(deferred)
      .slice(0, count)
      .map((id) => [id, (previous[id] || 0) + 1]),
  );
}

// History stays in the internal document. Reset only the exhausted pool so
// switching categories doesn't clear all the other decks. Never repeat across
// a cycle boundary, even for a small custom pack.
/**
 * @param {WordOptions} options
 * @param {string[]} pack
 * @param {string[]} history
 * @param {string|null} lastWord
 * @param {RandomIndex} rng
 */
export function drawWord(options, pack, history, lastWord, rng) {
  const deck = pack.length
    ? pack
    : wordPool(options.category, options.difficulty);
  const used = new Set(history);
  let candidates = deck.filter((word) => !used.has(word));
  if (!candidates.length) {
    for (const word of deck) used.delete(word);
    candidates = deck.filter((word) => word !== lastWord);
  }
  const word = candidates[rng(candidates.length)];
  used.add(word);
  return { word, category: categoryFor(word), history: [...used].slice(-4096) };
}

/**
 * @param {string} word
 * @param {string} text
 */
export function revealsWord(word, text, matching = "Normalized") {
  if (matching === "Synonyms" && matchesWord(word, text, matching)) return true;
  // Match whole phrases, even across spaces and punctuation. A substring
  // alone (e.g. “rain” in “train”) should never block an unrelated clue.
  const normalized = normalizeWord(word);
  const parts = (text.match(/[\p{L}\p{N}\p{M}]+/gu) || []).map(normalizeWord);
  for (let i = 0; i < parts.length; i++) {
    let phrase = "";
    for (
      let j = i;
      j < parts.length && phrase.length < normalized.length;
      j++
    ) {
      phrase += parts[j];
      if (phrase === normalized) return true;
    }
  }
  return false;
}

/**
 * @param {string} word
 * @param {string|null} guess A null guess means the timer expired or the host skipped.
 * @param {WordOptions} options
 * @param {number} remaining Other imposters still in play
 */
export function guessOutcome(word, guess, options, remaining) {
  if (
    guess !== null &&
    matchesWord(word, guess, options.matching ?? "Synonyms")
  )
    return { team: "outsider", reason: "The imposter guessed the word!" };
  const reason =
    guess === null
      ? "The imposter ran out of time."
      : "The imposter guessed incorrectly.";
  return remaining
    ? {
        team: null,
        reason:
          reason +
          ` Find ${remaining} more ${remaining === 1 ? "imposter" : "imposters"}.`,
      }
    : { team: "insiders", reason };
}
