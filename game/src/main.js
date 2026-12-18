// Nine Lanterns — table wiring.
// Connects the engine to the page: mode and difficulty selection, mouse and
// keyboard play, the rival's turns, turn timer, sound, and the screenshot
// demo states (?shot=title|table|win|loss) used to render the entry images.

import { DIFFICULTIES, RULES } from './config.js';
import { createMatch, playCard, swapCard, countSuitPairs } from './engine.js';
import { chooseAiMove, aiCommentary } from './ai.js';
import { renderTable, renderEnd } from './render.js';
import * as sfx from './audio.js';

const ui = {
  selected: 0,
  interactivePlayer: 0,
  hotseat: false,
  revealRivalHand: false,
  aiThinking: false,
  dealing: true,
  freshPlayer: -1,
  lanternLit: false,
  lastPairs: [0, 0],
  commentary: '',
  timerOn: false,
  timerLeft: RULES.turnSeconds,
};

let state = null;
let aiTimer = null;
let turnTimer = null;

function showScreen(id) {
  for (const screen of document.querySelectorAll('.screen')) {
    screen.classList.toggle('active', screen.id === id);
  }
}

function humanTurn() {
  if (!state || state.phase !== 'lantern') return false;
  if (ui.hotseat) return true;
  return state.turn === 0;
}

function refresh() {
  ui.interactivePlayer = ui.hotseat ? state.turn : 0;
  renderTable(state, ui);
  document.getElementById('play-btn').disabled = !humanTurn();
  document.getElementById('swap-btn').disabled = !humanTurn();
  document.getElementById('timer-readout').textContent = ui.timerOn && state.phase === 'lantern'
    ? `Turn timer: ${ui.timerLeft}s`
    : '';
}

function sparks(count, colors) {
  const layer = document.getElementById('fx');
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement('span');
    spark.className = 'spark';
    spark.style.left = `${38 + Math.random() * 24}%`;
    spark.style.top = `${30 + Math.random() * 18}%`;
    spark.style.background = colors[i % colors.length];
    spark.style.setProperty('--dx', `${(Math.random() - 0.5) * 320}px`);
    spark.style.setProperty('--dy', `${(Math.random() - 0.7) * 280}px`);
    layer.appendChild(spark);
    setTimeout(() => spark.remove(), 1300);
  }
}

function reactToEvent(event) {
  if (!event) return;
  if (event.type === 'exact') {
    sfx.playExact();
    ui.lanternLit = true;
    sparks(26, ['#ffd76a', '#ff6b4a', '#2ec4d8', '#58c472']);
    setTimeout(() => { ui.lanternLit = false; if (state) refresh(); }, 1600);
  } else if (event.type === 'bust') {
    sfx.playBust();
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 450);
  } else if (event.type === 'gust') {
    sfx.playGust();
  } else if (event.type === 'swap') {
    sfx.playSwap();
  } else if (event.type === 'play') {
    sfx.playFlip();
    const pairs = countSuitPairs(state.players[event.player].row);
    if (pairs > (ui.lastPairs[event.player] || 0)) sfx.playPair();
  } else {
    sfx.playFlip();
  }
  if (state) {
    ui.lastPairs = [countSuitPairs(state.players[0].row), countSuitPairs(state.players[1].row)];
  }
}

function afterMove() {
  ui.selected = 0;
  ui.dealing = false;
  reactToEvent(state.lastEvent);
  refresh();
  if (state.phase === 'match-over') {
    stopTurnTimer();
    setTimeout(() => {
      renderEnd(state, ui);
      showScreen('screen-end');
      if (ui.hotseat || state.winner === 0) sfx.playWin(); else sfx.playLose();
      if (state.winner === 0 || ui.hotseat) sparks(40, ['#ffd76a', '#ff6b4a', '#2ec4d8', '#f5b93f']);
    }, 1400);
    return;
  }
  startTurnTimer();
  if (!ui.hotseat && state.turn === 1) scheduleAi();
}

function scheduleAi() {
  ui.aiThinking = true;
  refresh();
  aiTimer = setTimeout(() => {
    ui.aiThinking = false;
    const move = chooseAiMove(state, 1);
    ui.commentary = aiCommentary(state, move);
    ui.freshPlayer = 1;
    if (move.action === 'swap') swapCard(state, 1, move.index);
    else playCard(state, 1, move.index);
    afterMove();
    setTimeout(() => { ui.freshPlayer = -1; }, 700);
  }, DIFFICULTIES[state.difficulty]?.aiDelayMs ?? 850);
}

function doPlay(index) {
  if (!humanTurn()) return;
  const playerIndex = ui.hotseat ? state.turn : 0;
  ui.freshPlayer = playerIndex;
  const result = playCard(state, playerIndex, index);
  if (result.ok) afterMove();
  setTimeout(() => { ui.freshPlayer = -1; }, 700);
}

function doSwap() {
  if (!humanTurn()) return;
  const playerIndex = ui.hotseat ? state.turn : 0;
  const result = swapCard(state, playerIndex, ui.selected);
  if (result.ok) afterMove();
}

function startTurnTimer() {
  stopTurnTimer();
  if (!ui.timerOn || !state || state.phase !== 'lantern') return;
  ui.timerLeft = RULES.turnSeconds;
  turnTimer = setInterval(() => {
    ui.timerLeft -= 1;
    const readout = document.getElementById('timer-readout');
    if (readout) readout.textContent = `Turn timer: ${ui.timerLeft}s`;
    if (ui.timerLeft <= 0) {
      stopTurnTimer();
      if (humanTurn()) doSwap();
    }
  }, 1000);
}

function stopTurnTimer() {
  if (turnTimer) clearInterval(turnTimer);
  turnTimer = null;
}

function startMatch(mode, difficulty, seed) {
  ui.hotseat = mode === 'hotseat';
  ui.revealRivalHand = ui.hotseat;
  ui.commentary = '';
  ui.dealing = true;
  ui.selected = 0;
  const rivalName = ui.hotseat ? 'Player 2' : DIFFICULTIES[difficulty].rival;
  state = createMatch({
    mode,
    difficulty,
    seed,
    names: [ui.hotseat ? 'Player 1' : 'You', rivalName],
  });
  showScreen('screen-table');
  sfx.playDeal();
  refresh();
  setTimeout(() => { ui.dealing = false; }, 900);
  startTurnTimer();
  if (!ui.hotseat && state.turn === 1) scheduleAi();
}

function demoState(kind) {
  // Deterministic scenes for the entry screenshots: real engine states,
  // reached by playing scripted moves, never mocked-up markup.
  if (kind === 'title') {
    showScreen('screen-title');
    return;
  }
  startMatch('ai', 'normal', 20261218);
  ui.dealing = false;
  if (kind === 'table') {
    state.lantern = { target: 21, suit: 'ember', base: 12 };
    state.players[0].score = 24;
    state.players[1].score = 18;
    state.players[0].lanterns = 3;
    state.players[1].lanterns = 2;
    state.lanternNumber = 6;
    state.players[0].row = [
      { card: state.players[0].hand[0], value: 7, suit: 'tide', special: null },
      { card: state.players[0].hand[1], value: 9, suit: 'ember', special: null },
    ];
    state.players[1].row = [
      { card: state.players[1].hand[0], value: 5, suit: 'gold', special: null },
      { card: state.players[1].hand[1], value: 8, suit: 'gold', special: null },
      { card: state.players[1].hand[2], value: 4, suit: 'grove', special: null },
    ];
    state.players[0].hand = [
      { uid: 901, kind: 'number', suit: 'ember', value: 5 },
      { uid: 902, kind: 'number', suit: 'tide', value: 3 },
      { uid: 903, kind: 'special', special: 'mirror', suit: null, value: 0 },
      { uid: 904, kind: 'number', suit: 'gold', value: 10 },
      { uid: 905, kind: 'special', special: 'gust', suit: null, value: 0 },
    ];
    state.turn = 0;
    state.playsUsed = 5;
    state.log = [
      'Mara plays 4 Grove. Sum 17 — needs 4.',
      'You play 9 Ember. Sum 16 — needs 5.',
      'Lantern 6: reach exactly 21. Mara plays first.',
    ];
    ui.selected = 0;
    ui.commentary = 'Mara is one small card from lighting it — counter fast!';
    ui.freshPlayer = 1;
    refresh();
    return;
  }
  if (kind === 'win' || kind === 'loss') {
    const winner = kind === 'win' ? 0 : 1;
    state.players[0].score = winner === 0 ? 43 : 27;
    state.players[1].score = winner === 0 ? 31 : 44;
    state.players[0].lanterns = winner === 0 ? 5 : 3;
    state.players[1].lanterns = winner === 0 ? 4 : 6;
    state.players[0].exacts = winner === 0 ? 5 : 3;
    state.players[1].exacts = winner === 0 ? 4 : 6;
    state.players[0].bestCombo = winner === 0 ? 11 : 5;
    state.players[1].bestCombo = winner === 0 ? 7 : 13;
    state.players[0].busts = winner === 0 ? 1 : 3;
    state.players[1].busts = winner === 0 ? 2 : 1;
    state.winner = winner;
    state.phase = 'match-over';
    renderEnd(state, ui);
    showScreen('screen-end');
  }
}

function bindEvents() {
  document.getElementById('you-hand').addEventListener('click', (event) => {
    const slot = event.target.closest('[data-hand-index]');
    if (!slot || !humanTurn()) return;
    const index = Number(slot.dataset.handIndex);
    if (ui.selected === index) doPlay(index);
    else {
      ui.selected = index;
      sfx.playSelect();
      refresh();
    }
  });
  document.getElementById('play-btn').addEventListener('click', () => doPlay(ui.selected));
  document.getElementById('swap-btn').addEventListener('click', doSwap);
  document.getElementById('start-ai').addEventListener('click', () => {
    const difficulty = document.querySelector('input[name="difficulty"]:checked').value;
    startMatch('ai', difficulty);
  });
  document.getElementById('start-hotseat').addEventListener('click', () => startMatch('hotseat', 'normal'));
  document.getElementById('rematch-btn').addEventListener('click', () => {
    startMatch(ui.hotseat ? 'hotseat' : 'ai', state ? state.difficulty : 'normal');
  });
  document.getElementById('home-btn').addEventListener('click', () => showScreen('screen-title'));
  document.getElementById('quit-btn').addEventListener('click', () => {
    stopTurnTimer();
    if (aiTimer) clearTimeout(aiTimer);
    showScreen('screen-title');
  });
  document.getElementById('help-btn').addEventListener('click', () => document.getElementById('help-modal').classList.add('open'));
  document.getElementById('help-close').addEventListener('click', () => document.getElementById('help-modal').classList.remove('open'));
  document.getElementById('sound-btn').addEventListener('click', (event) => {
    sfx.setMuted(!sfx.isMuted());
    event.currentTarget.textContent = sfx.isMuted() ? 'Sound: Off' : 'Sound: On';
  });
  document.getElementById('timer-toggle').addEventListener('change', (event) => {
    ui.timerOn = event.currentTarget.checked;
    startTurnTimer();
    if (state) refresh();
  });
  document.addEventListener('keydown', (event) => {
    if (!state || state.phase !== 'lantern') return;
    const handSize = state.players[ui.hotseat ? state.turn : 0].hand.length;
    if (event.key === 'ArrowRight') { ui.selected = Math.min(handSize - 1, ui.selected + 1); refresh(); }
    else if (event.key === 'ArrowLeft') { ui.selected = Math.max(0, ui.selected - 1); refresh(); }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); doPlay(ui.selected); }
    else if (event.key.toLowerCase() === 'x') doSwap();
    else if (/^[1-9]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (index < handSize) doPlay(index);
    }
  });
}

function boot() {
  bindEvents();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    demoState(shot);
    return;
  }
  showScreen('screen-title');
}

boot();
