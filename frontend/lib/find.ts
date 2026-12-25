const words = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * How well an item fits what was typed, from 0 to 1. Every word typed has to start a word of the item. Its name counts
 * for more than what it is for, so "ldl" puts LDL first and "sugar" still finds glucose and HbA1c.
 *
 * An item's value is its name, then a line break and whatever makes it unique, which is not searched.
 */
export function rank(value: string, search: string, keywords: string[] = []): number {
  const name = words(value.split("\n")[0]);
  const initials = name.length > 1 ? [name.map((w) => w[0]).join("")] : []; // "bp"
  const rest = [...initials, ...words(keywords.join(" "))];
  let score = 1;
  for (const typed of words(search)) {
    if (name.some((w) => w.startsWith(typed))) continue;
    if (!rest.some((w) => w.startsWith(typed))) return 0;
    score *= 0.5;
  }
  return score;
}
