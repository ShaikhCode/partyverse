import assert from "node:assert/strict";
import test from "node:test";
import { wordCategories } from "../lib/word-categories.mjs";
import {
  categoryFor,
  matchesWord,
  normalizeWord,
  wordPool,
} from "../lib/words.mjs";

test("all named decks have three playable tiers, without duplicate cards", () => {
  const words = wordPool("Mixed", "Mixed");
  const named = wordCategories.filter((name) => name !== "Mixed");
  const levels = ["Easy", "Normal", "Hard"];
  assert.ok(words.length >= 2000);
  assert.equal(new Set(words.map(normalizeWord)).size, words.length);
  for (const category of named) {
    const deck = levels.flatMap((level) => {
      const cards = wordPool(category, level);
      assert.ok(cards.length >= 40, category + " " + level);
      assert.ok(Object.isFrozen(cards));
      for (const card of cards) {
        assert.equal(categoryFor(card), category);
        assert.equal(card, card.trim());
        assert.ok(card.length > 1 && card.length <= 32, card);
        assert.doesNotMatch(card, /[\p{C}|]|\s\s/u);
        assert.ok(matchesWord(card, card.toUpperCase(), "Synonyms"), card);
      }
      return cards;
    });
    assert.deepEqual(wordPool(category, "Mixed"), deck);
  }
  for (const level of levels)
    assert.deepEqual(
      wordPool("Mixed", level),
      named.flatMap((name) => wordPool(name, level)),
    );
  assert.equal(categoryFor("A custom word"), undefined);
  assert.throws(() => wordPool("unknown"), RangeError);
  assert.throws(() => wordPool("Food", "unknown"), RangeError);
});

test("normalization folds Latin accents, spaces and punctuation but keeps Indic vowels", () => {
  assert.ok(matchesWord("Café", "CAFE"));
  assert.ok(matchesWord("3 Idiots", "３-IDiots"));
  assert.ok(matchesWord("गुलाब जामुन", "गुलाब-जामुन"));
  assert.equal(matchesWord("कल", "कला"), false);
  assert.equal(matchesWord("किस", "केस"), false);
  assert.equal(matchesWord("?", "!"), false);
  assert.equal(matchesWord("Cake", "Pancake"), false);
  assert.equal(matchesWord("Jalebi", "Jalebi or Lassi", "Synonyms"), false);
});

test("regional synonyms work in either direction, exclusively in synonym mode", () => {
  for (const [a, b] of [
    ["Pani puri", "gol gappa"],
    ["Golgappa", "Phuchka"],
    ["Aubergine", "Brinjal"],
    ["Lift", "Elevator"],
    ["DDLJ", "Dilwale Dulhania Le Jayenge"],
    ["Virtual reality", "V.R."],
    ["Cinema", "Movie theater"],
    ["Torch", "Flashlight"],
  ]) {
    assert.equal(matchesWord(a, b, "Exact"), false);
    assert.equal(matchesWord(a, b, "Normalized"), false);
    assert.equal(matchesWord(a, b, "Synonyms"), true);
    assert.equal(matchesWord(b, a, "Synonyms"), true);
  }
});
