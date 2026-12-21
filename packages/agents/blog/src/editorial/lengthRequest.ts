import type { ArticleDepth } from '@bb/shared-types';

// An explicit length in the user's request ("about 3000 words", "a 2,500-word
// piece", "3k words") is a user instruction: it outranks the depth the planner
// would infer from how much research came back (CLAUDE.md: explicit instruction
// overrides inferred behaviour unless it breaks an accuracy rule). Length never
// licenses invented facts — the writer reaches it with mechanism, context, history,
// worked examples and honest caveats — and a draft that still falls short says so
// in the reply instead of shrinking silently.

const MIN_REQUESTABLE = 300;
const MAX_REQUESTABLE = 8000;

const NUMBER = String.raw`(\d{1,2}[,.]\d{3}|\d{3,5}|\d+(?:\.\d+)?\s*k)`;
const LENGTH_REQUEST = new RegExp(String.raw`${NUMBER}(?:\s*(?:-|–|—|to)\s*${NUMBER})?[\s-]*words?\b`, 'i');

function toNumber(raw: string): number {
  const cleaned = raw.replace(/\s+/g, '').toLowerCase();
  if (cleaned.endsWith('k')) return Math.round(Number.parseFloat(cleaned) * 1000);
  return Number.parseInt(cleaned.replace(/[,.]/g, ''), 10);
}

export function requestedWordCount(text: string | null | undefined): number | null {
  if (!text) return null;
  const match = LENGTH_REQUEST.exec(text);
  if (!match?.[1]) return null;
  const low = toNumber(match[1]);
  const high = match[2] ? toNumber(match[2]) : low;
  const target = Math.round((low + high) / 2);
  return Number.isFinite(target) && target >= MIN_REQUESTABLE && target <= MAX_REQUESTABLE ? target : null;
}

export function depthForWordCount(words: number): ArticleDepth {
  if (words < 1100) return 'short_explainer';
  if (words < 2000) return 'standard';
  if (words < 3300) return 'deep_analysis';
  return 'investigation';
}

export function wordRangeForRequest(words: number): [number, number] {
  return [Math.round(words * 0.9), Math.round(words * 1.15)];
}

// Below this share of the request the final editor is told to expand, and the reply
// reports the shortfall.
export const REQUESTED_LENGTH_FLOOR = 0.85;
