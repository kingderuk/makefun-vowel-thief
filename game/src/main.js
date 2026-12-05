// Vowel Thief's boot and screen work: it renders the run state from game.js into the
// page, feeds it the player's vowel presses (keyboard or the gold buttons), runs the
// per-word clock, and stages the deterministic ?shot= scenes the screenshots are taken
// from — the same state object, drawn by the same renderer a player sees.

import {
  MAX_HEARTS, WORDS_PER_RUN, accuracy, advance, createGame, currentVowels,
  currentWord, guess, startRun, tick, timeLimit,
} from './game.js';
import { isVowel } from './words.js';
import * as audio from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const seed = Number(params.get('seed') ?? (Math.random() * 1e9)) >>> 0;
const game = createGame(seed);
window.__vowelThief = { game };

const $ = (id) => document.getElementById(id);
const screens = { title: $('screen-title'), play: $('screen-play'), over: $('screen-over') };

function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) el.classList.toggle('hidden', key !== name);
}

const HEART_SVG = (lost) =>
  `<svg class="heart${lost ? ' lost' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 C7 16.2 2.5 12.8 2.5 8.7 C2.5 5.6 4.9 3.2 7.9 3.2 C9.7 3.2 11.3 4.1 12 5.6 C12.7 4.1 14.3 3.2 16.1 3.2 C19.1 3.2 21.5 5.6 21.5 8.7 C21.5 12.8 17 16.2 12 21 Z"/></svg>`;

function renderTiles() {
  const word = currentWord(game).w;
  const wrap = $('tiles');
  wrap.classList.toggle('solved', game.phase === 'solved');
  wrap.innerHTML = '';
  let vowelSeen = 0;
  for (const letter of word) {
    const tile = document.createElement('span');
    if (!isVowel(letter)) {
      tile.className = 'tile';
      tile.textContent = letter;
    } else {
      const mine = vowelSeen++;
      if (mine < game.filled) {
        tile.className = 'tile filled';
        tile.textContent = letter;
      } else if (game.phase === 'revealed') {
        tile.className = 'tile revealed';
        tile.textContent = letter;
      } else {
        tile.className = 'tile blank' + (mine === game.filled && game.phase === 'playing' ? ' next' : '');
      }
    }
    wrap.appendChild(tile);
  }
}

function renderPlay(feedback = '', mood = '') {
  showScreen('play');
  $('hud-score').textContent = String(game.score);
  $('hud-word').textContent = `${game.wordIndex + 1} / ${WORDS_PER_RUN}`;
  const combo = $('hud-combo');
  combo.textContent = `COMBO ×${game.combo}`;
  combo.classList.toggle('hot', game.combo >= 3);
  $('hud-hearts').innerHTML = Array.from({ length: MAX_HEARTS }, (_, i) => HEART_SVG(i >= game.hearts)).join('');
  $('category').textContent = `CATEGORY: ${currentWord(game).c}`;
  renderTiles();
  renderTimer();
  const fb = $('feedback');
  fb.textContent = feedback;
  fb.className = `feedback ${mood}`;
  const popup = $('popup');
  if (game.phase === 'solved') {
    popup.textContent = `+${game.lastGain}`;
    popup.classList.remove('hidden');
  } else {
    popup.classList.add('hidden');
  }
  $('pause-overlay').classList.toggle('hidden', !game.paused);
}

function renderTimer() {
  const bar = $('timer-bar');
  const pct = Math.max(0, (game.timeLeft / timeLimit(game)) * 100);
  bar.style.width = `${pct}%`;
  bar.classList.toggle('low', pct <= 30);
}

function renderOver() {
  showScreen('over');
  const won = game.solved >= 6;
  $('over-title').textContent = game.hearts <= 0 ? 'THE THIEF GOT AWAY…' : won ? 'VAULT RESTORED!' : 'SO CLOSE!';
  $('over-line').textContent = game.hearts <= 0
    ? 'Three hearts gone — the thief vanished into the night with the last vowels.'
    : `${game.solved} of ${WORDS_PER_RUN} words got their voices back. The vault sings again.`;
  $('stat-score').textContent = String(game.score);
  $('stat-solved').textContent = `${game.solved} / ${WORDS_PER_RUN}`;
  $('stat-combo').textContent = `×${game.bestCombo}`;
  $('stat-acc').textContent = `${accuracy(game)}%`;
}

/** After a word ends (solved, revealed, or fatal), pause for the player to read it, then move on. */
function scheduleAdvance(ms) {
  window.setTimeout(() => {
    const result = advance(game);
    if (result === 'over') {
      audio.sfxGameOver(game.solved >= 6);
      renderOver();
    } else {
      renderPlay('New word — what is it hiding?', '');
    }
  }, ms);
}

function pressVowel(letter) {
  if (game.phase !== 'playing' || game.paused) return;
  const result = guess(game, letter);
  if (result === 'correct') {
    audio.sfxCorrect(game.combo);
    renderPlay(`Yes! ${letter} is back. ${currentVowels(game).length - game.filled} to go.`, 'good');
  } else if (result === 'solved') {
    audio.sfxSolved();
    renderPlay('WORD STOLEN BACK!', 'good');
    scheduleAdvance(1500);
  } else if (result === 'wrong') {
    audio.sfxWrong();
    const wrap = $('tiles');
    wrap.classList.remove('shake');
    void wrap.offsetWidth;
    wrap.classList.add('shake');
    if (game.hearts <= 0) {
      game.phase = 'revealed';
      renderPlay(`It was ${currentWord(game).w} — and that was your last heart!`, 'bad');
      scheduleAdvance(1600);
    } else {
      renderPlay(`No ${letter} there! ${game.hearts} ${game.hearts === 1 ? 'heart' : 'hearts'} left.`, 'bad');
    }
  }
}

function togglePause() {
  if (game.phase !== 'playing' && game.phase !== 'solved') return;
  game.paused = !game.paused;
  audio.sfxClick();
  renderPlay($('feedback').textContent, '');
}

function toggleMute() {
  audio.setMuted(!audio.isMuted());
  $('btn-mute').textContent = audio.isMuted() ? '✕' : '♪';
  if (!audio.isMuted()) audio.sfxClick();
}

function startHunt() {
  audio.sfxClick();
  game.phase = 'playing';
  renderPlay('Type the first missing vowel!', '');
}

function playAgain() {
  audio.sfxClick();
  startRun(game);
  renderPlay('Type the first missing vowel!', '');
}

// ---- wiring ----

$('btn-start').addEventListener('click', startHunt);
$('btn-again').addEventListener('click', playAgain);
$('btn-pause').addEventListener('click', togglePause);
$('btn-resume').addEventListener('click', togglePause);
$('btn-mute').addEventListener('click', toggleMute);
for (const btn of document.querySelectorAll('.vowel-btn')) {
  btn.addEventListener('click', () => pressVowel(btn.dataset.v));
}
document.addEventListener('keydown', (event) => {
  const key = event.key.toUpperCase();
  if (key === 'ENTER') {
    if (!screens.title.classList.contains('hidden')) startHunt();
    else if (!screens.over.classList.contains('hidden')) playAgain();
    return;
  }
  if (key === 'P') { togglePause(); return; }
  if (key === 'M') { toggleMute(); return; }
  if (['A', 'E', 'I', 'O', 'U'].includes(key)) pressVowel(key);
});

// The per-word clock. In ?shot= scenes the frame is staged and frozen, so no clock runs.
if (!SHOT) {
  let last = performance.now();
  window.setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    if (game.phase === 'playing' && !game.paused) {
      const ranOut = tick(game, dt);
      if (ranOut) {
        audio.sfxTimeout();
        renderPlay(`Time! It was ${currentWord(game).w}.`, 'bad');
        scheduleAdvance(1700);
      } else {
        renderTimer();
      }
    }
  }, 100);
}

// ---- screenshot scenes: staged states of the real game, rendered by the code above ----

function stagePlay() {
  game.run[3] = { w: 'PENGUIN', c: 'ANIMAL' };
  game.wordIndex = 3;
  game.solved = 3;
  game.score = 340;
  game.combo = 3;
  game.bestCombo = 3;
  game.hearts = 3;
  game.filled = 1; // the E is back; U and I are still in the sack
  game.timeLeft = 6.1; // of the 11-second clock for word 4
  game.phase = 'playing';
  renderPlay('Yes! E is back — two vowels to go.', 'good');
}

function stageSolved() {
  game.run[4] = { w: 'BANANA', c: 'FOOD' };
  game.wordIndex = 4;
  game.solved = 5;
  game.score = 860;
  game.combo = 4;
  game.bestCombo = 4;
  game.hearts = 3;
  game.filled = 3;
  game.timeLeft = 5;
  game.lastGain = 120; // 3 vowels × 10 × combo 3, plus 30 speed bonus
  game.phase = 'solved';
  renderPlay('WORD STOLEN BACK!', 'good');
}

function stageEnd() {
  game.score = 1240;
  game.solved = 9;
  game.bestCombo = 5;
  game.presses = 50;
  game.correctPresses = 46; // 92% accuracy
  game.hearts = 1;
  game.phase = 'over';
  renderOver();
}

if (SHOT === 'play') stagePlay();
else if (SHOT === 'solved') stageSolved();
else if (SHOT === 'end') stageEnd();
else showScreen('title');
