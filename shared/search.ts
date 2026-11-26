// Spellings listeners type that differ from how mixes are tagged.
const ALIASES: [RegExp, string][] = [[/brasil(ien)?/g, 'brazil']];

function normalize(text: string): string {
  const plain = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return ALIASES.reduce((result, [pattern, word]) => result.replace(pattern, word), plain);
}

/** True when every word of the query appears somewhere in the text. */
export function matchesSearch(text: string, query: string): boolean {
  const haystack = normalize(text);
  return normalize(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}
