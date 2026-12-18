// Nine Lanterns — the rival's brain.
// Three readable personalities: Pip plays loose and cheerful, Mara plays for
// exact hits and suit combos, and Master Lumen weighs every candidate card
// against the race — including how close YOU are to lighting the lantern.

import { RULES, lanternBasePoints } from './config.js';
import { rowSum, resolvePlayedValue, countSuitPairs } from './engine.js';

function handCandidates(state, playerIndex) {
  const player = state.players[playerIndex];
  return player.hand.map((card, index) => {
    if (card.kind === 'special' && card.special === 'gust') {
      return { action: 'play', index, card, value: 0, suit: null, isGust: true };
    }
    const resolved = resolvePlayedValue(state, playerIndex, card);
    return { action: 'play', index, card, value: resolved.value, suit: resolved.suit, isGust: false };
  });
}

function exactOutsInHand(state, playerIndex, sumAfter) {
  const need = state.lantern.target - sumAfter;
  if (need <= 0) return 0;
  let outs = 0;
  for (const card of state.players[playerIndex].hand) {
    if (card.kind === 'number' && card.value === need) outs += 1;
  }
  return outs;
}

function scoreCandidate(state, playerIndex, candidate, level) {
  const me = state.players[playerIndex];
  const foe = state.players[1 - playerIndex];
  const target = state.lantern.target;
  const mySum = rowSum(me.row);
  const foeSum = rowSum(foe.row);
  const foeNeed = target - foeSum;

  if (candidate.isGust) {
    if (me.row.length === 0) return level === 'hard' ? 6 : 2;
    const last = me.row[me.row.length - 1];
    const sumWithout = mySum - last.value;
    let score = 10;
    if (mySum > target - 3) score += 26;
    score += exactOutsInHand(state, playerIndex, sumWithout) * 14;
    return score;
  }

  const newSum = mySum + candidate.value;
  if (newSum === target) {
    let score = 1000 + lanternBasePoints(target);
    if (candidate.suit === state.lantern.suit) score += 40;
    const trialRow = me.row.concat([{ suit: candidate.suit }]);
    score += countSuitPairs(trialRow) * 12;
    return score;
  }
  if (newSum > target) {
    // A bust burns the whole row. Only a desperate racer accepts that risk.
    const desperate = level === 'hard' && foeNeed <= 3 && foeNeed > 0 && mySum < foeSum;
    return desperate ? -30 : -400 - candidate.value;
  }

  const needAfter = target - newSum;
  let score = 0;
  score += exactOutsInHand(state, playerIndex, newSum) * (level === 'hard' ? 34 : 20);
  if (needAfter >= 1 && needAfter <= 10) score += 16;
  if (needAfter > 10) score -= 8;
  const lastSuit = me.row.length ? me.row[me.row.length - 1].suit : null;
  if (candidate.suit && candidate.suit === lastSuit) score += level === 'hard' ? 18 : 10;
  if (candidate.suit === state.lantern.suit && needAfter <= 10) score += 6;
  if (candidate.card.kind === 'special') score -= level === 'hard' ? 22 : 6;
  if (foeNeed > 0 && foeNeed <= 4 && level === 'hard') {
    score += needAfter <= 4 ? 30 : -14;
  }
  if (state.playsUsed >= RULES.maxPlaysPerLantern - 3) {
    score += newSum * 2;
    if (newSum > foeSum) score += 26;
  }
  return score;
}

export function chooseAiMove(state, playerIndex) {
  const level = state.difficulty || 'normal';
  const candidates = handCandidates(state, playerIndex);
  const scored = candidates.map((candidate) => ({
    ...candidate,
    score: scoreCandidate(state, playerIndex, candidate, level),
  }));
  scored.sort((a, b) => b.score - a.score);

  if (level === 'easy') {
    const exact = scored.find((entry) => entry.score >= 1000);
    if (exact && state.rng() < 0.72) return exact;
    if (state.rng() < 0.38) {
      const safe = scored.filter((entry) => entry.score > -400);
      const pool = safe.length ? safe : scored;
      return pool[Math.floor(state.rng() * pool.length)];
    }
    const top = scored.slice(0, 3);
    return top[Math.floor(state.rng() * top.length)];
  }

  const best = scored[0];
  if (best && best.score > -120) return best;

  // Nothing playable without burning the row: swap the least useful card.
  const hand = state.players[playerIndex].hand;
  let swapIndex = 0;
  let worst = Infinity;
  hand.forEach((card, index) => {
    const usefulness = card.kind === 'number' ? card.value : 5;
    if (usefulness < worst) {
      worst = usefulness;
      swapIndex = index;
    }
  });
  return { action: 'swap', index: swapIndex, card: hand[swapIndex], score: 0 };
}

export function aiCommentary(state, move) {
  const rival = state.players[1].name;
  if (!move) return '';
  if (move.action === 'swap') return `${rival} swaps a card and watches your row.`;
  if (move.isGust) return `${rival} plays Gust and takes a card back — resetting the row.`;
  if (move.card.kind === 'special') return `${rival} unleashes ${move.card.special === 'mirror' ? 'Mirror' : 'Surge'}!`;
  const need = state.lantern.target - rowSum(state.players[1].row) - move.value;
  if (need === 0) return `${rival} lands the exact hit!`;
  if (need > 0 && need <= 3) return `${rival} is one small card from lighting it — counter fast!`;
  return `${rival} builds toward ${state.lantern.target}.`;
}
