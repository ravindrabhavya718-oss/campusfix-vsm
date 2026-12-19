import type { LostFoundItem, MatchSuggestion } from '../types';

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'near',
  'from',
  'left',
  'found',
  'lost',
  'my',
  'on',
  'in',
  'at',
  'to',
  'of',
  'a',
  'an',
  'is',
  'it',
]);

function tokenize(input: string): Set<string> {
  const words = input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
  return new Set(words);
}

export function findMatchSuggestions(target: LostFoundItem, allItems: LostFoundItem[]): MatchSuggestion[] {
  const oppositeKind = target.kind === 'lost' ? 'found' : 'lost';
  const targetTokens = tokenize(
    `${target.title} ${target.description} ${target.tags.join(' ')} ${target.category}`,
  );
  const targetDate = new Date(target.dateOccurred).getTime();

  const candidates: MatchSuggestion[] = [];

  for (const item of allItems) {
    if (item.id === target.id || item.kind !== oppositeKind || item.resolved) continue;

    let score = 0;
    const reasons: string[] = [];

    if (item.category === target.category) {
      score += 36;
      reasons.push(`Same category (${item.category})`);
    }

    if (item.building === target.building) {
      score += 26;
      reasons.push(`Same building (${item.building})`);
    }

    const itemTokens = tokenize(
      `${item.title} ${item.description} ${item.tags.join(' ')} ${item.category}`,
    );
    const shared: string[] = [];
    for (const token of targetTokens) {
      if (itemTokens.has(token)) {
        shared.push(token);
      }
    }
    if (shared.length > 0) {
      const keywordBoost = Math.min(30, shared.length * 10);
      score += keywordBoost;
      reasons.push(`Matching keywords: ${shared.slice(0, 3).join(', ')}`);
    }

    const itemDate = new Date(item.dateOccurred).getTime();
    if (!Number.isNaN(targetDate) && !Number.isNaN(itemDate)) {
      const daysDiff = Math.abs(targetDate - itemDate) / 864e5;
      if (daysDiff <= 2) {
        score += 14;
        reasons.push('Reported within 48 hours');
      } else if (daysDiff <= 5) {
        score += 7;
        reasons.push('Reported same week');
      }
    }

    if (score >= 35) {
      candidates.push({
        item,
        score: Math.min(98, score),
        reasons,
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, 3);
}
