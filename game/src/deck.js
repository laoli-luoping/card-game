// Nine Lanterns — deck building, shuffling and drawing.
// The deck is 40 number cards (1–10 in four suits) plus two copies of each
// special card. Discards are reshuffled back in when the deck runs dry, so a
// lantern can never stall for lack of cards.

import { SUIT_IDS, SPECIAL_IDS } from './config.js';

let cardSerial = 0;

export function makeNumberCard(suit, value) {
  cardSerial += 1;
  return { uid: cardSerial, kind: 'number', suit, value };
}

export function makeSpecialCard(special) {
  cardSerial += 1;
  return { uid: cardSerial, kind: 'special', special, suit: null, value: 0 };
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUIT_IDS) {
    for (let value = 1; value <= 10; value += 1) {
      deck.push(makeNumberCard(suit, value));
    }
  }
  for (const special of SPECIAL_IDS) {
    deck.push(makeSpecialCard(special));
    deck.push(makeSpecialCard(special));
  }
  return deck;
}

export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Shoe {
  constructor(rng) {
    this.rng = rng;
    this.deck = shuffle(buildDeck(), rng);
    this.discard = [];
    this.reshuffles = 0;
  }

  get remaining() {
    return this.deck.length;
  }

  get specialsRemaining() {
    return this.deck.filter((card) => card.kind === 'special').length;
  }

  drawOne() {
    if (this.deck.length === 0) {
      this.deck = shuffle(this.discard, this.rng);
      this.discard = [];
      this.reshuffles += 1;
    }
    return this.deck.pop() || null;
  }

  drawMany(count) {
    const cards = [];
    for (let i = 0; i < count; i += 1) {
      const card = this.drawOne();
      if (card) cards.push(card);
    }
    return cards;
  }

  discardCards(cards) {
    for (const card of cards) this.discard.push(card);
  }
}
