import { getToolI18nKey, tools } from '@/tools';
import type { ToolDefinition } from '@/tools/types';

/**
 * The same text for everything that counts as equal: capital and full width
 * letters, letters with and without accents. Korean syllables are divided into
 * their letters, so that a syllable that is still being typed matches too.
 */
const normalize = (text: string) =>
  text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();

const EXACT = 100;
const START = 80;
const PART = 60;
const DESCRIPTION = 50;
const ALL_WORDS = 40;
const LETTERS = 20;

function getScore(query: string, text: string) {
  if (text === query) return EXACT;
  if (text.startsWith(query)) return START;
  return text.includes(query) ? PART : 0;
}

/** "pwgn" for "password generator" */
function hasLettersInOrder(query: string, text: string) {
  let found = 0;
  for (const letter of text) if (letter === query[found]) found++;
  return found === query.length;
}

/**
 * Tools for what the user typed, the best match first. Searches the short name,
 * the heading of the page, the keywords in all languages, and the descriptions
 * in English and in the language of the page.
 * @param t - texts of the page
 */
export function searchTools(
  input: string,
  t: (key: string) => string
): ToolDefinition[] {
  const query = normalize(input);
  if (!query) return [...tools];
  const words = query.split(/\s+/);

  const scored = tools.map((tool) => {
    const key = getToolI18nKey(tool);
    const title = normalize(tool.title);
    const names = [
      title,
      tool.id,
      ...[t(`tool.${key}.title`), ...tool.keywords].map(normalize),
    ];
    const descriptions = [
      tool.description,
      t(`tool.${key}.description`),
      t(`toolSummary.${key}`),
    ].map(normalize);

    let score = Math.max(...names.map((name) => getScore(query, name)));
    if (score === 0) {
      const all = [...names, ...descriptions].join('\n');
      if (descriptions.some((text) => text.includes(query))) score = DESCRIPTION;
      else if (words.every((word) => all.includes(word))) score = ALL_WORDS;
      else if (hasLettersInOrder(query, title)) score = LETTERS;
    }
    return { tool, score };
  });

  // Scattered letters occur in many names. They count only without a real match.
  const best = Math.max(...scored.map(({ score }) => score));
  const least = best > LETTERS ? ALL_WORDS : LETTERS;
  return scored
    .filter(({ score }) => score >= least)
    .sort((a, b) => b.score - a.score)
    .map(({ tool }) => tool);
}
