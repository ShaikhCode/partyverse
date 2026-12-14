// The lobby can offer these choices without importing the full word bank.
export const wordCategories = [
  "Mixed",
  "Food",
  "Everyday",
  "Places",
  "Entertainment",
  "Nature",
  "Indian culture",
  "Bollywood",
  "Technology",
  "Animals",
  "Travel",
  "Sports",
  "School",
  "Science",
  "Jobs",
  "Situations",
  "Fashion",
  "Music",
];

export function imposterCount(size, requested = 0) {
  return requested || (size >= 11 ? 3 : size >= 7 ? 2 : 1);
}
