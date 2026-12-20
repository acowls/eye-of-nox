import { SOLUTIONS, chooseWord, isFantasyWord, scoreGuess } from './game-core.mjs?v=2';
import { STORY } from '../hunt/story.mjs?v=3';

const HUNT = new URLSearchParams(location.search).get('hunt') === '1';
const STORAGE_KEY = HUNT ? 'eye-of-nox-hunt-word-v1' : 'eye-of-nox-arcane-word-v1';
// Keep existing saved games playable, but never choose these old answers for
// a new game now that the answer pool is the agreed 250 words.
const legacyAnswers = new Set(['ELDER', 'CROWN', 'EVOKE', 'LEAFY']);
const board = document.querySelector('#board');
const keyboard = document.querySelector('#keyboard');
const status = document.querySelector('#status');
const newGameButton = document.querySelector('#new-game');
const newGameLabel = document.querySelector('#new-game-label');
const rewardAudio = document.querySelector('#hunt-reward-audio');
const keyButtons = new Map();
const cells = [];
const priority = { absent: 1, present: 2, correct: 3 };
const description = { absent: 'no match left', present: 'in the word, another place', correct: 'correct place' };
let allowedWords;
let game;
let activeFlourish;

function buildBoard() {
  for (let row = 0; row < 6; row += 1) {
    const rowElement = document.createElement('div');
    rowElement.className = 'board-row';
    rowElement.setAttribute('role', 'row');
    const rowCells = [];
    for (let column = 0; column < 5; column += 1) {
      const cell = document.createElement('div');
      cell.className = 'tile';
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', `Attempt ${row + 1}, letter ${column + 1}, empty`);
      rowElement.appendChild(cell);
      rowCells.push(cell);
    }
    board.appendChild(rowElement);
    cells.push(rowCells);
  }
}

function buildKeyboard() {
  const rows = [Array.from('QWERTYUIOP'), Array.from('ASDFGHJKL'), ['ENTER', ...'ZXCVBNM', 'BACKSPACE']];
  rows.forEach((keys) => {
    const row = document.createElement('div');
    row.className = 'keyboard-row';
    keys.forEach((key) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'key' + (key.length > 1 ? ' key-wide' : '');
      button.dataset.key = key;
      button.disabled = true;
      button.textContent = key === 'BACKSPACE' ? '⌫' : key === 'ENTER' ? 'Enter' : key;
      button.setAttribute('aria-label', key === 'BACKSPACE' ? 'Delete last letter' : key === 'ENTER' ? 'Submit guess' : `Letter ${key}`);
      button.addEventListener('click', (event) => {
        pressKey(key);
        // A pointer/tap should not leave focus on a letter key and cause the
        // next physical Enter press to activate that letter instead of submit.
        if (event.detail) button.blur();
      });
      row.appendChild(button);
      keyButtons.set(key, button);
    });
    keyboard.appendChild(row);
  });
}

function isFinished() {
  return game.guesses.includes(game.answer) || game.guesses.length >= 6;
}

function saveGame() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  } catch (_) {
    // Private browsing or storage restrictions shouldn't prevent playing.
  }
}

function restoreGame() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!value || (HUNT && value.answer !== 'CRYPT') || (!isFantasyWord(value.answer) && !legacyAnswers.has(value.answer)) || !Array.isArray(value.guesses) || value.guesses.length > 6 ||
        typeof value.draft !== 'string' || !/^[A-Z]{0,5}$/.test(value.draft) ||
        value.guesses.some((word) => typeof word !== 'string' || !/^[A-Z]{5}$/.test(word) || !allowedWords.has(word))) return null;
    const winningIndex = value.guesses.indexOf(value.answer);
    if ((winningIndex !== -1 && winningIndex !== value.guesses.length - 1) ||
        ((winningIndex !== -1 || value.guesses.length === 6) && value.draft)) return null;
    return { answer: value.answer, guesses: value.guesses, draft: value.draft };
  } catch (_) {
    return null;
  }
}

function showStatus(message, error = false) {
  status.textContent = message;
  status.classList.toggle('is-error', error);
}

function normalStatus() {
  if (game.guesses.includes(game.answer)) return `You found ${game.answer}! The spell is complete.`;
  if (game.guesses.length === 6) return `The word was ${game.answer}. Try another spell!`;
  if (game.guesses.length) return `${game.guesses.length} of 6 guesses used. Keep going!`;
  return 'All answers are fantasy or D&D words.';
}

function clearFlourish() {
  if (!activeFlourish) return;
  clearTimeout(activeFlourish.timer);
  activeFlourish.element.remove();
  activeFlourish.row.classList.remove('is-fantasy');
  activeFlourish = null;
}

function celebrateFantasy(rowIndex) {
  clearFlourish();
  // The text announcement still appears when the player prefers less motion.
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const row = cells[rowIndex][0].parentElement;
  const effect = document.createElement('span');
  effect.className = 'magic-flourish';
  effect.setAttribute('aria-hidden', 'true');
  const sparks = [
    [-132, -35, 0, '✦'], [-98, 36, 60, '✧'], [-63, -55, 100, '✦'],
    [-20, 40, 0, '✧'], [34, -48, 80, '✦'], [78, 40, 120, '✧'],
    [116, -38, 40, '✦'], [136, 25, 140, '✧']
  ];
  for (const [x, y, delay, glyph] of sparks) {
    const spark = document.createElement('span');
    spark.className = 'magic-spark';
    spark.textContent = glyph;
    spark.style.setProperty('--drift-x', `${x}px`);
    spark.style.setProperty('--drift-y', `${y}px`);
    spark.style.setProperty('--delay', `${delay}ms`);
    effect.appendChild(spark);
  }
  row.appendChild(effect);
  row.classList.add('is-fantasy');
  activeFlourish = { row, element: effect, timer: window.setTimeout(clearFlourish, 1800) };
}

function render() {
  const best = Object.create(null);
  for (let row = 0; row < 6; row += 1) {
    const submitted = row < game.guesses.length;
    const letters = submitted ? game.guesses[row] : row === game.guesses.length && !isFinished() ? game.draft : '';
    const marks = submitted ? scoreGuess(game.answer, letters) : [];
    for (let column = 0; column < 5; column += 1) {
      const cell = cells[row][column];
      const letter = letters[column] || '';
      const mark = marks[column];
      cell.textContent = letter;
      cell.className = `tile${letter ? ' filled' : ''}${mark ? ` ${mark}` : ''}`;
      const state = mark ? description[mark] : letter ? 'not submitted' : 'empty';
      cell.setAttribute('aria-label', `Attempt ${row + 1}, letter ${column + 1}, ${letter ? `${letter}, ` : ''}${state}`);
      if (mark && (!best[letter] || priority[mark] > priority[best[letter]])) best[letter] = mark;
    }
  }
  for (const [key, button] of keyButtons) {
    const mark = best[key];
    button.className = `key${key.length > 1 ? ' key-wide' : ''}${mark ? ` ${mark}` : ''}`;
    button.disabled = isFinished();
    if (key.length === 1) button.setAttribute('aria-label', `Letter ${key}${mark ? `, ${description[mark]}` : ''}`);
  }
  newGameButton.disabled = false;
  newGameLabel.textContent = isFinished() ? 'Play again' : 'New word';
  document.querySelector('#hunt-reward').hidden = !HUNT || !game.guesses.includes(game.answer);
}

function pressKey(key) {
  if (!game || isFinished()) return;
  let fantasyGuess = false;
  let wonHunt = false;
  if (key === 'BACKSPACE') {
    game.draft = game.draft.slice(0, -1);
  } else if (key === 'ENTER') {
    if (game.draft.length !== 5) {
      showStatus('A guess needs five letters.', true);
      return;
    }
    if (!allowedWords.has(game.draft)) {
      showStatus('That word isn’t in the spellbook. Try another.', true);
      return;
    }
    fantasyGuess = isFantasyWord(game.draft);
    wonHunt = HUNT && game.draft === game.answer;
    clearFlourish();
    game.guesses.push(game.draft);
    game.draft = '';
  } else if (/^[A-Z]$/.test(key) && game.draft.length < 5) {
    game.draft += key;
  } else {
    return;
  }
  render();
  if (wonHunt && !document.hidden) {
    // This is still inside the Enter tap/key event, allowing iPhone playback.
    // If autoplay is blocked, the visible audio controls remain available.
    try {
      const attempt = rewardAudio.play();
      if (attempt) attempt.catch(() => {});
    } catch (_) { /* Use the audio controls to play the clue. */ }
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('#hunt-reward').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    const title = document.querySelector('#hunt-reward-title');
    try { title.focus({ preventScroll: true }); } catch (_) { title.focus(); }
  }
  showStatus(normalStatus() + (fantasyGuess ? ' ✦ Fantasy word!' : ''));
  saveGame();
  if (fantasyGuess) celebrateFantasy(game.guesses.length - 1);
}

function newGame() {
  if (!game) return;
  if (!isFinished() && (game.guesses.length || game.draft) && !window.confirm('Start a new word? Your current guesses will be cleared.')) return;
  rewardAudio.pause();
  rewardAudio.currentTime = 0;
  clearFlourish();
  game = { answer: HUNT ? 'CRYPT' : chooseWord(game.answer), guesses: [], draft: '' };
  render();
  showStatus(normalStatus());
  saveGame();
}

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.target.closest('a, summary, audio') || event.target.closest('.rules')) return;
  if (event.key === 'Enter' && event.target.closest('button')) return;
  const key = event.key === 'Backspace' ? 'BACKSPACE' : event.key === 'Enter' ? 'ENTER' : event.key.toUpperCase();
  if (/^[A-Z]$/.test(key) || key === 'ENTER' || key === 'BACKSPACE') {
    event.preventDefault();
    pressKey(key);
  }
});
newGameButton.addEventListener('click', (event) => {
  newGame();
  if (event.detail) newGameButton.blur();
});
window.addEventListener('pagehide', () => rewardAudio.pause());
buildBoard();
buildKeyboard();
if (HUNT) {
  document.querySelector('.back-link').href = '../hunt/';
  document.querySelector('#hunt-reward-text').textContent = STORY.wordle_reward;
  document.querySelector('#hunt-word-hint').hidden = false;
}

async function start() {
  try {
    const response = await fetch('./allowed-words.txt');
    if (!response.ok) throw new Error(`Dictionary returned ${response.status}`);
    const text = await response.text();
    const entries = text.split(/\s+/).filter((word) => /^[A-Z]{5}$/.test(word));
    if (entries.length < 5000) throw new Error('Dictionary is missing or incomplete');
    allowedWords = new Set([...entries, ...SOLUTIONS]);
    game = restoreGame() || { answer: HUNT ? 'CRYPT' : chooseWord(), guesses: [], draft: '' };
    render();
    showStatus(normalStatus());
    saveGame();
  } catch (error) {
    console.error('Word list failed to load:', error);
    showStatus('The spellbook couldn’t load. Check your connection and reload.', true);
  }
}

start();
