// Nine Lanterns — rendering the table.
// Builds card faces, lantern art and score displays as HTML strings. Cards
// carry a big numeral, a suit glyph told apart by colour and shape, and a
// suit name, so every card stays readable when the table is shrunk.

import { SUITS, SPECIALS, RULES, glyphSvg } from './config.js';
import { rowSum, neededValue, exactCardInHand } from './engine.js';

export function suitOf(card) {
  return card.suit ? SUITS[card.suit] : null;
}

export function cardFaceHtml(card, options = {}) {
  const size = options.size || 'hand';
  if (card.kind === 'special') {
    const special = SPECIALS[card.special];
    return `<div class="card special ${size}" style="--card:${special.color};--card-dark:${special.dark}">
      <div class="card-top"><span class="card-value special-mark">${glyphSvg(special.glyph, special.color, 26)}</span></div>
      <div class="card-glyph">${glyphSvg(special.glyph, special.color, size === 'hand' ? 36 : 32)}</div>
      <div class="card-name">${special.name}</div>
      <div class="card-blurb">${special.blurb}</div>
    </div>`;
  }
  const suit = SUITS[card.suit];
  return `<div class="card ${size}" style="--card:${suit.color};--card-dark:${suit.dark}">
    <div class="card-top"><span class="card-value">${card.value}</span><span class="card-mini">${glyphSvg(suit.glyph, suit.color, 20)}</span></div>
    <div class="card-glyph">${glyphSvg(suit.glyph, suit.color, size === 'hand' ? 46 : 36)}</div>
    <div class="card-name">${suit.name}</div>
  </div>`;
}

export function playedCardHtml(played, options = {}) {
  const suit = played.suit ? SUITS[played.suit] : null;
  const special = played.special ? SPECIALS[played.special] : null;
  const color = special ? special.color : suit.color;
  const dark = special ? special.dark : suit.dark;
  const glyph = special ? special.glyph : suit.glyph;
  const label = special ? special.name : suit.name;
  const extra = options.extraClass || '';
  return `<div class="card played ${extra}" style="--card:${color};--card-dark:${dark}">
    <div class="card-top"><span class="card-value">${played.value}</span><span class="card-mini">${glyphSvg(glyph, color, 16)}</span></div>
    <div class="card-glyph">${glyphSvg(glyph, color, 29)}</div>
    <div class="card-name">${label}</div>
  </div>`;
}

export function cardBackHtml(extraClass = '') {
  return `<div class="card back ${extraClass}"><div class="back-lantern">${lanternMiniSvg('#f5b93f')}</div></div>`;
}

export function lanternMiniSvg(color) {
  return `<svg viewBox="0 0 60 76" width="34" height="44" aria-hidden="true">
    <rect x="24" y="2" width="12" height="5" rx="2" fill="#8a5a2b"/>
    <ellipse cx="30" cy="38" rx="24" ry="30" fill="${color}" opacity="0.92"/>
    <path d="M14 22 Q30 30 46 22 M11 38 Q30 46 49 38 M14 54 Q30 62 46 54" stroke="#8a5a2b" stroke-width="2" fill="none" opacity="0.55"/>
    <rect x="24" y="68" width="12" height="5" rx="2" fill="#8a5a2b"/>
  </svg>`;
}

export function lanternArtSvg(suitId, lit) {
  const suit = SUITS[suitId];
  const glow = lit ? '#ffe9a8' : suit.color;
  return `<svg viewBox="0 0 160 190" class="lantern-art ${lit ? 'lit' : ''}" aria-hidden="true">
    <defs><radialGradient id="lanternGlow" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#fff6d8"/><stop offset="55%" stop-color="${glow}"/><stop offset="100%" stop-color="${suit.dark}"/>
    </radialGradient></defs>
    <line x1="80" y1="0" x2="80" y2="18" stroke="#caa06a" stroke-width="3"/>
    <rect x="62" y="16" width="36" height="10" rx="3" fill="#8a5a2b"/>
    <ellipse cx="80" cy="96" rx="62" ry="72" fill="url(#lanternGlow)"/>
    <path d="M30 58 Q80 76 130 58 M22 96 Q80 114 138 96 M30 134 Q80 152 130 134" stroke="#8a5a2b" stroke-width="3" fill="none" opacity="0.5"/>
    <g transform="translate(52,64) scale(0.56)"><path d="" fill="none"/></g>
    <rect x="62" y="166" width="36" height="10" rx="3" fill="#8a5a2b"/>
    <line x1="80" y1="176" x2="80" y2="190" stroke="#caa06a" stroke-width="3"/>
  </svg>
  <div class="lantern-glyph">${glyphSvg(suit.glyph, '#ffffff', 44)}</div>`;
}

function sumBadgeHtml(state, playerIndex) {
  const sum = rowSum(state.players[playerIndex].row);
  const target = state.lantern.target;
  const need = target - sum;
  const stateClass = sum === target ? 'exact' : need <= 3 ? 'close' : '';
  const needText = sum === target ? 'EXACT!' : `needs ${need}`;
  return `<div class="sum-badge ${stateClass}"><span class="sum-now">${sum}</span><span class="sum-of">/ ${target}</span><span class="sum-need">${needText}</span></div>`;
}

function rowHtml(state, playerIndex, ui) {
  const player = state.players[playerIndex];
  if (!player.row.length) return '<div class="row-empty">No cards yet — the row is dark.</div>';
  return player.row.map((played, i) => {
    const isLast = i === player.row.length - 1;
    const extra = isLast && ui.freshPlayer === playerIndex ? 'just-played' : '';
    return playedCardHtml(played, { extraClass: extra });
  }).join('');
}

function handHtml(state, playerIndex, ui) {
  const player = state.players[playerIndex];
  const interactive = ui.interactivePlayer === playerIndex;
  return player.hand.map((card, i) => {
    const selected = interactive && ui.selected === i ? 'selected' : '';
    const playable = interactive ? 'playable' : '';
    const delay = ui.dealing ? `style="animation-delay:${i * 90}ms"` : '';
    return `<button type="button" class="hand-slot ${selected} ${playable}" data-hand-index="${i}" ${delay} aria-label="card ${i + 1}">${cardFaceHtml(card)}</button>`;
  }).join('');
}

function rivalHandHtml(state, ui) {
  const count = state.players[1].hand.length;
  if (ui.revealRivalHand) {
    return state.players[1].hand.map((card) => `<div class="hand-slot rival-open">${cardFaceHtml(card, { size: 'mini' })}</div>`).join('');
  }
  return Array.from({ length: count }, () => cardBackHtml()).join('');
}

function lanternPipsHtml(state) {
  const pips = [];
  for (let i = 1; i <= RULES.lanternsPerMatch; i += 1) {
    const cls = i < state.lanternNumber ? 'done' : i === state.lanternNumber ? 'current' : '';
    pips.push(`<span class="pip ${cls}"></span>`);
  }
  return pips.join('');
}

export function renderTable(state, ui) {
  const lantern = state.lantern;
  const suit = SUITS[lantern.suit];
  const playsLeft = RULES.maxPlaysPerLantern - state.playsUsed;
  document.getElementById('score-you').textContent = state.players[0].score;
  document.getElementById('score-rival').textContent = state.players[1].score;
  document.getElementById('name-you').textContent = state.players[0].name;
  document.getElementById('name-rival').textContent = state.players[1].name;
  document.getElementById('lanterns-you').textContent = state.players[0].lanterns;
  document.getElementById('lanterns-rival').textContent = state.players[1].lanterns;
  document.getElementById('lantern-pips').innerHTML = lanternPipsHtml(state);
  document.getElementById('match-label').textContent = state.suddenDeath
    ? 'Sudden death — next lantern wins'
    : `Lantern ${state.lanternNumber} of ${RULES.lanternsPerMatch} · first to ${RULES.matchPoints}`;
  document.getElementById('lantern-wrap').innerHTML = lanternArtSvg(lantern.suit, ui.lanternLit);
  document.getElementById('lantern-target').innerHTML = `<span class="target-num">${lantern.target}</span><span class="target-word">to light</span>`;
  document.getElementById('lantern-suit').innerHTML = `${glyphSvg(suit.glyph, suit.color, 22)} ${suit.name} lantern · worth ${lantern.base} · Radiant +${RULES.radiantBonus} if your last card is ${suit.name}`;
  document.getElementById('plays-left').textContent = `${playsLeft} plays left on this lantern`;
  document.getElementById('rival-hand').innerHTML = rivalHandHtml(state, ui);
  document.getElementById('rival-row').innerHTML = rowHtml(state, 1, ui);
  document.getElementById('rival-sum').innerHTML = sumBadgeHtml(state, 1);
  document.getElementById('you-row').innerHTML = rowHtml(state, 0, ui);
  document.getElementById('you-sum').innerHTML = sumBadgeHtml(state, 0);
  document.getElementById('you-hand').innerHTML = handHtml(state, ui.hotseat ? state.turn : 0, ui);
  document.getElementById('deck-count').textContent = state.shoe.remaining;
  document.getElementById('log').innerHTML = state.log.map((line) => `<div class="log-line">${line}</div>`).join('');
  const turnName = state.players[state.turn].name;
  const banner = document.getElementById('turn-banner');
  if (state.phase === 'match-over') banner.textContent = 'Match over';
  else if (ui.aiThinking) banner.textContent = `${turnName} is thinking…`;
  else banner.textContent = `${turnName} to play`;
  const need = neededValue(state, ui.hotseat ? state.turn : 0);
  const hint = document.getElementById('need-hint');
  if (state.phase === 'lantern') {
    const me = ui.hotseat ? state.turn : 0;
    const row = state.players[me].row;
    const lastSuit = row.length ? row[row.length - 1].suit : null;
    const exact = exactCardInHand(state, me);
    if (exact) {
      hint.textContent = `You hold the exact ${need}${exact.via === 'number' ? '' : ` (${exact.via})`} — play it and light the lantern!`;
    } else {
      hint.textContent = need > 0
        ? `You need exactly ${need}${lastSuit ? ` · a ${SUITS[lastSuit].name} card also extends your pair combo` : ''}. Overshoot and the row burns!`
        : 'Your row is empty — build toward the target.';
    }
  } else {
    hint.textContent = '';
  }
  document.getElementById('commentary').textContent = ui.commentary || '';
}

export function renderEnd(state, ui) {
  const winner = state.winner;
  const youWon = ui.hotseat ? winner === 0 : winner === 0;
  const title = document.getElementById('end-title');
  const sub = document.getElementById('end-sub');
  if (ui.hotseat) {
    title.textContent = `${state.players[winner].name} wins!`;
    sub.textContent = 'The festival lanterns shine for the winner.';
  } else if (youWon) {
    title.textContent = 'You lit the festival!';
    sub.textContent = `You outshone ${state.players[1].name} under the nine lanterns.`;
  } else {
    title.textContent = 'The rival’s lanterns shine brighter';
    sub.textContent = `${state.players[1].name} takes this match. Run it back?`;
  }
  document.getElementById('end-score').textContent = `${state.players[0].score} — ${state.players[1].score}`;
  const stats = state.players.map((player) => `<div class="stat-card">
    <h3>${player.name}</h3>
    <div class="stat-row"><span>Lanterns lit</span><strong>${player.lanterns}</strong></div>
    <div class="stat-row"><span>Exact hits</span><strong>${player.exacts}</strong></div>
    <div class="stat-row"><span>Best combo bonus</span><strong>+${player.bestCombo}</strong></div>
    <div class="stat-row"><span>Rows burned</span><strong>${player.busts}</strong></div>
  </div>`).join('');
  document.getElementById('end-stats').innerHTML = stats;
  document.getElementById('end-lanterns').innerHTML = Array.from({ length: 9 }, (_, i) =>
    `<span class="end-lantern ${youWon || ui.hotseat ? 'lit' : i < state.players[1].lanterns ? 'rival-lit' : ''}">${lanternMiniSvg(youWon || ui.hotseat ? '#ffd76a' : '#8fa3c8')}</span>`).join('');
}
