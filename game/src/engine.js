// Nine Lanterns — the match engine.
// Pure game logic with no DOM access, so the same code drives the browser
// table and the headless self-tests. Two players race to light each lantern
// by landing their running sum exactly on the lantern's target number.

import { RULES, SUIT_IDS, lanternBasePoints } from './config.js';
import { Shoe, mulberry32 } from './deck.js';

export function rowSum(row) {
  return row.reduce((total, played) => total + played.value, 0);
}

export function countSuitPairs(row) {
  let pairs = 0;
  for (let i = 1; i < row.length; i += 1) {
    if (row[i].suit && row[i].suit === row[i - 1].suit) pairs += 1;
  }
  return pairs;
}

export function scoreLanternWin(state, winnerIndex, finalCard) {
  const lantern = state.lantern;
  const row = state.players[winnerIndex].row;
  const base = lanternBasePoints(lantern.target);
  const radiant = finalCard && finalCard.suit === lantern.suit ? RULES.radiantBonus : 0;
  const pairs = Math.min(countSuitPairs(row) * RULES.pairBonus, RULES.pairBonusCap);
  const streak = state.players[winnerIndex].streak + 1;
  const festival = streak % RULES.festivalStreak === 0 ? RULES.festivalBonus : 0;
  return { base, radiant, pairs, festival, total: base + radiant + pairs + festival, streak };
}

export function resolvePlayedValue(state, playerIndex, card) {
  const me = state.players[playerIndex];
  const foe = state.players[1 - playerIndex];
  if (card.kind === 'number') return { value: card.value, suit: card.suit, note: '' };
  if (card.special === 'mirror') {
    const last = foe.row[foe.row.length - 1];
    if (last) return { value: last.value, suit: last.suit, note: `mirrors the rival’s ${last.value}` };
    return { value: 3, suit: state.lantern.suit, note: 'mirrors the lantern glow' };
  }
  if (card.special === 'surge') {
    const last = me.row[me.row.length - 1];
    if (last) return { value: last.value * 2, suit: last.suit, note: `doubles the ${last.value}` };
    return { value: 4, suit: 'gold', note: 'sparks for 4' };
  }
  return { value: 0, suit: null, note: '' };
}

export function createMatch(options) {
  const seed = options.seed ?? Math.floor(Math.random() * 1e9);
  const rng = mulberry32(seed);
  const state = {
    seed,
    rng,
    shoe: new Shoe(rng),
    mode: options.mode || 'ai',
    difficulty: options.difficulty || 'normal',
    players: [
      { name: options.names?.[0] || 'You', hand: [], row: [], score: 0, lanterns: 0, streak: 0, busts: 0, exacts: 0, bestCombo: 0 },
      { name: options.names?.[1] || 'Rival', hand: [], row: [], score: 0, lanterns: 0, streak: 0, busts: 0, exacts: 0, bestCombo: 0 },
    ],
    lantern: null,
    lanternNumber: 0,
    playsUsed: 0,
    turn: 0,
    starter: 0,
    phase: 'lantern',
    log: [],
    lastEvent: null,
    winner: null,
    suddenDeath: false,
  };
  state.players[0].hand = state.shoe.drawMany(RULES.handSize);
  state.players[1].hand = state.shoe.drawMany(RULES.handSize);
  startLantern(state);
  return state;
}

export function startLantern(state) {
  const rng = state.rng;
  const target = RULES.targetMin + Math.floor(rng() * (RULES.targetMax - RULES.targetMin + 1));
  const suit = SUIT_IDS[Math.floor(rng() * SUIT_IDS.length)];
  state.lantern = { target, suit, base: lanternBasePoints(target) };
  state.lanternNumber += 1;
  state.playsUsed = 0;
  state.turn = state.starter;
  state.phase = 'lantern';
  for (const player of state.players) {
    state.shoe.discardCards(player.row.map((played) => played.card));
    player.row = [];
  }
  pushLog(state, `Lantern ${state.lanternNumber}: reach exactly ${target}. ${state.players[state.turn].name} plays first.`);
}

function pushLog(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
}

function refillHand(state, playerIndex) {
  const player = state.players[playerIndex];
  while (player.hand.length < RULES.handSize) {
    const card = state.shoe.drawOne();
    if (!card) break;
    player.hand.push(card);
  }
}

function finishLantern(state, winnerIndex, detail) {
  const winner = state.players[winnerIndex];
  const loser = state.players[1 - winnerIndex];
  winner.score += detail.total;
  winner.lanterns += 1;
  winner.streak = detail.streak;
  loser.streak = 0;
  winner.bestCombo = Math.max(winner.bestCombo, detail.radiant + detail.pairs + detail.festival);
  state.starter = 1 - winnerIndex;
  state.lastEvent = { type: 'lantern', winner: winnerIndex, detail };
  if (state.suddenDeath || winner.score >= RULES.matchPoints) {
    state.winner = winnerIndex;
    state.phase = 'match-over';
    pushLog(state, `${winner.name} wins the match ${winner.score}–${loser.score}!`);
    return;
  }
  if (state.lanternNumber >= RULES.lanternsPerMatch) {
    if (state.players[0].score === state.players[1].score) {
      state.suddenDeath = true;
      pushLog(state, 'Dead level after nine lanterns — sudden death! Next lantern wins the match.');
      startLantern(state);
    } else {
      state.winner = state.players[0].score > state.players[1].score ? 0 : 1;
      state.phase = 'match-over';
      pushLog(state, `${state.players[state.winner].name} wins the match!`);
    }
    return;
  }
  startLantern(state);
}

function settleByCloseness(state) {
  const sums = state.players.map((player) => rowSum(player.row));
  const target = state.lantern.target;
  const legal = sums.map((sum) => sum <= target);
  let winner = -1;
  if (legal[0] && legal[1]) winner = sums[0] === sums[1] ? -1 : (sums[0] > sums[1] ? 0 : 1);
  else if (legal[0]) winner = 0;
  else if (legal[1]) winner = 1;
  if (winner === -1) {
    for (const player of state.players) player.score += RULES.tiePoints;
    state.players[0].streak = 0;
    state.players[1].streak = 0;
    state.lastEvent = { type: 'split', sums };
    pushLog(state, `Both sums level at ${sums[0]} — the lantern splits, +${RULES.tiePoints} each.`);
    if (state.lanternNumber >= RULES.lanternsPerMatch && !state.suddenDeath) {
      if (state.players[0].score === state.players[1].score) {
        state.suddenDeath = true;
        startLantern(state);
        return;
      }
      state.winner = state.players[0].score > state.players[1].score ? 0 : 1;
      state.phase = 'match-over';
      return;
    }
    if (state.suddenDeath) {
      startLantern(state);
      return;
    }
    startLantern(state);
    return;
  }
  const half = Math.ceil(state.lantern.base / 2);
  pushLog(state, `Out of plays — ${state.players[winner].name} is closer (${sums[winner]} of ${target}) and takes ${half}.`);
  finishLantern(state, winner, { base: half, radiant: 0, pairs: 0, festival: 0, total: half, streak: state.players[winner].streak + 1, byCloseness: true });
}

export function playCard(state, playerIndex, handIndex) {
  if (state.phase !== 'lantern' || state.turn !== playerIndex) return { ok: false, reason: 'not-your-turn' };
  const player = state.players[playerIndex];
  const card = player.hand[handIndex];
  if (!card) return { ok: false, reason: 'no-card' };
  player.hand.splice(handIndex, 1);

  if (card.kind === 'special' && card.special === 'gust') {
    const taken = player.row.pop();
    state.shoe.discardCards([card]);
    if (taken) {
      player.hand.push(taken.card);
      pushLog(state, `${player.name} plays Gust and takes the ${taken.value} back. Sum ${rowSum(player.row)}.`);
      state.lastEvent = { type: 'gust', player: playerIndex, tookBack: taken };
    } else {
      const extra = state.shoe.drawOne();
      if (extra) player.hand.push(extra);
      pushLog(state, `${player.name} plays Gust and draws a fresh card.`);
      state.lastEvent = { type: 'gust', player: playerIndex, tookBack: null };
    }
    state.playsUsed += 1;
    refillHand(state, playerIndex);
    if (state.playsUsed >= RULES.maxPlaysPerLantern) settleByCloseness(state);
    else state.turn = 1 - playerIndex;
    return { ok: true, event: state.lastEvent };
  }

  const resolved = resolvePlayedValue(state, playerIndex, card);
  const played = { card, value: resolved.value, suit: resolved.suit, special: card.special || null };
  player.row.push(played);
  const sum = rowSum(player.row);
  const target = state.lantern.target;
  state.playsUsed += 1;
  refillHand(state, playerIndex);

  if (sum === target) {
    player.exacts += 1;
    const detail = scoreLanternWin(state, playerIndex, played);
    const extras = [];
    if (detail.radiant) extras.push(`Radiant +${detail.radiant}`);
    if (detail.pairs) extras.push(`Suit pairs +${detail.pairs}`);
    if (detail.festival) extras.push(`Festival +${detail.festival}`);
    pushLog(state, `${player.name} hits ${target} exactly and lights the lantern for ${detail.total}${extras.length ? ` (${extras.join(', ')})` : ''}!`);
    state.lastEvent = { type: 'exact', player: playerIndex, played, detail };
    finishLantern(state, playerIndex, detail);
    return { ok: true, event: state.lastEvent };
  }
  if (sum > target) {
    player.busts += 1;
    const burned = player.row.slice();
    state.shoe.discardCards(burned.map((entry) => entry.card));
    player.row = [];
    pushLog(state, `${player.name} overshoots to ${sum} — the row burns! Back to 0.`);
    state.lastEvent = { type: 'bust', player: playerIndex, played, burned, sum };
    if (state.playsUsed >= RULES.maxPlaysPerLantern) settleByCloseness(state);
    else state.turn = 1 - playerIndex;
    return { ok: true, event: state.lastEvent };
  }
  const need = target - sum;
  pushLog(state, `${player.name} plays ${describePlayed(played)}${resolved.note ? ` (${resolved.note})` : ''}. Sum ${sum} — needs ${need}.`);
  state.lastEvent = { type: 'play', player: playerIndex, played, sum, need };
  if (state.playsUsed >= RULES.maxPlaysPerLantern) settleByCloseness(state);
  else state.turn = 1 - playerIndex;
  return { ok: true, event: state.lastEvent };
}

export function swapCard(state, playerIndex, handIndex) {
  if (state.phase !== 'lantern' || state.turn !== playerIndex) return { ok: false, reason: 'not-your-turn' };
  const player = state.players[playerIndex];
  const card = player.hand[handIndex];
  if (!card) return { ok: false, reason: 'no-card' };
  player.hand.splice(handIndex, 1);
  state.shoe.discardCards([card]);
  const fresh = state.shoe.drawOne();
  if (fresh) player.hand.push(fresh);
  state.playsUsed += 1;
  pushLog(state, `${player.name} swaps a card and waits.`);
  state.lastEvent = { type: 'swap', player: playerIndex };
  if (state.playsUsed >= RULES.maxPlaysPerLantern) settleByCloseness(state);
  else state.turn = 1 - playerIndex;
  return { ok: true, event: state.lastEvent };
}

export function describePlayed(played) {
  if (played.special === 'mirror') return `Mirror ${played.value}`;
  if (played.special === 'surge') return `Surge ${played.value}`;
  const suitName = played.suit ? played.suit[0].toUpperCase() + played.suit.slice(1) : '';
  return `${played.value} ${suitName}`;
}

export function neededValue(state, playerIndex) {
  return state.lantern.target - rowSum(state.players[playerIndex].row);
}

export function exactCardInHand(state, playerIndex) {
  const need = neededValue(state, playerIndex);
  if (need <= 0) return null;
  const hand = state.players[playerIndex].hand;
  for (let i = 0; i < hand.length; i += 1) {
    const card = hand[i];
    if (card.kind === 'number' && card.value === need) return { index: i, card, via: 'number' };
    if (card.kind === 'special' && card.special !== 'gust') {
      const resolved = resolvePlayedValue(state, playerIndex, card);
      if (resolved.value === need) return { index: i, card, via: card.special };
    }
  }
  return null;
}
