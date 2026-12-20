import { GEMS, chooseSecret, isValidSelection, scoreGuess, toggleGem } from './lock-core.mjs';
import { IS_PLACEHOLDER, REVEALED_CLUE } from './clue.mjs';
import { STORY } from '../hunt/story.mjs?v=4';

const HUNT = new URLSearchParams(location.search).get('hunt') === '1';
const STORAGE_KEY = HUNT ? 'eye-of-nox-hunt-lock-v1' : 'eye-of-nox-arcane-lock-v1';
const names = new Map(GEMS.map(({ id, name }) => [id, name]));
const buttons = [...document.querySelectorAll('[data-gem]')];
const slots = Array.from({ length: 4 }, (_, index) => ({
  icon: document.querySelector(`#slot-gem-${index}`),
  name: document.querySelector(`#slot-name-${index}`)
}));
const history = document.querySelector('#history');
const status = document.querySelector('#status');
const submitButton = document.querySelector('#submit');
const submitLabel = document.querySelector('#submit-label');
const clearButton = document.querySelector('#clear');
const newLockButton = document.querySelector('#new-lock');
const seal = document.querySelector('#seal');
const sealStage = document.querySelector('#seal-stage');
const sealTitle = document.querySelector('#seal-title');
const sealDescription = document.querySelector('#seal-description');
const reward = document.querySelector('#reward');
const rewardTitle = document.querySelector('#reward-title');
const rewardAudio = document.querySelector('#hunt-reward-audio');
const rows = [];
let game;
let phase = 'playing';
let openingTimer;
let rewardAudioGeneration = 0;

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function makeGem(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 48 56');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#gem-${id}`);
  svg.appendChild(use);
  return svg;
}

function buildHistory() {
  for (let index = 0; index < 6; index += 1) {
    const row = document.createElement('li');
    row.className = 'attempt';
    const number = document.createElement('span');
    number.className = 'attempt-number';
    number.textContent = String(index + 1).padStart(2, '0');
    number.setAttribute('aria-hidden', 'true');
    const gems = document.createElement('div');
    gems.className = 'attempt-gems';
    gems.setAttribute('aria-hidden', 'true');
    const feedback = document.createElement('div');
    feedback.className = 'attempt-feedback';
    feedback.setAttribute('aria-hidden', 'true');
    const inPlace = document.createElement('span');
    inPlace.className = 'feedback-count';
    const inPlaceValue = document.createElement('b');
    const inPlaceLabel = document.createElement('small');
    inPlaceLabel.textContent = 'in place';
    inPlace.append(inPlaceValue, inPlaceLabel);
    const elsewhere = document.createElement('span');
    elsewhere.className = 'feedback-count';
    const elsewhereValue = document.createElement('b');
    const elsewhereLabel = document.createElement('small');
    elsewhereLabel.textContent = 'elsewhere';
    elsewhere.append(elsewhereValue, elsewhereLabel);
    feedback.append(inPlace, elsewhere);
    row.append(number, gems, feedback);
    history.appendChild(row);
    rows.push({ row, gems, inPlaceValue, elsewhereValue });
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  } catch (_) {
    // Storage restrictions should not stop the puzzle from being played.
  }
}

function restoreState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !isValidSelection(saved.secret) || saved.secret.length !== 4 ||
        !Array.isArray(saved.guesses) || saved.guesses.length > 6 ||
        saved.guesses.some((guess) => !isValidSelection(guess) || guess.length !== 4) ||
        !isValidSelection(saved.draft)) return null;
    const winIndex = saved.guesses.findIndex((guess) => scoreGuess(saved.secret, guess).inPlace === 4);
    if ((winIndex !== -1 && winIndex !== saved.guesses.length - 1) ||
        ((winIndex !== -1 || saved.guesses.length === 6) && saved.draft.length)) return null;
    return { secret: [...saved.secret], guesses: saved.guesses.map((guess) => [...guess]), draft: [...saved.draft] };
  } catch (_) {
    return null;
  }
}

function phaseFromGame() {
  if (game.guesses.some((guess) => scoreGuess(game.secret, guess).inPlace === 4)) return 'solved';
  return game.guesses.length === 6 ? 'lost' : 'playing';
}

function showStatus(message, tone = '') {
  status.textContent = message;
  status.classList.toggle('is-error', tone === 'error');
  status.classList.toggle('is-success', tone === 'success');
}

function feedbackText(result) {
  return `${result.inPlace} in place, ${result.elsewhere} elsewhere.`;
}

function normalStatus() {
  if (phase === 'solved') return 'The lock has opened.';
  if (phase === 'lost') return `${feedbackText(scoreGuess(game.secret, game.guesses[5]))} No attempts left; start a new lock.`;
  if (game.draft.length) return `${game.draft.length} of 4 gems chosen.`;
  if (game.guesses.length) return feedbackText(scoreGuess(game.secret, game.guesses[game.guesses.length - 1]));
  return 'Choose each gem once, then test the seal.';
}

function renderHistory() {
  rows.forEach(({ row, gems, inPlaceValue, elsewhereValue }, index) => {
    const guess = game.guesses[index];
    gems.replaceChildren();
    row.classList.toggle('is-submitted', Boolean(guess));
    if (guess) {
      guess.forEach((id) => gems.appendChild(makeGem(id)));
      const result = scoreGuess(game.secret, guess);
      inPlaceValue.textContent = String(result.inPlace);
      elsewhereValue.textContent = String(result.elsewhere);
      row.setAttribute('aria-label', `Attempt ${index + 1}: ${guess.map((id) => names.get(id)).join(', ')}. ${feedbackText(result)}`);
    } else {
      for (let i = 0; i < 4; i += 1) {
        const empty = document.createElement('span');
        empty.className = 'empty-gem';
        empty.textContent = '◇';
        gems.appendChild(empty);
      }
      inPlaceValue.textContent = '–';
      elsewhereValue.textContent = '–';
      row.setAttribute('aria-label', `Attempt ${index + 1}, not used`);
    }
  });
  document.querySelector('#attempt-count').textContent = `${game.guesses.length} / 6`;
}

function render() {
  slots.forEach(({ icon, name }, index) => {
    const id = game.draft[index];
    icon.replaceChildren();
    if (id) icon.appendChild(makeGem(id));
    else icon.textContent = '◇';
    name.textContent = id ? names.get(id) : 'Empty';
    name.parentElement.classList.toggle('is-filled', Boolean(id));
    name.parentElement.setAttribute('aria-label', `Position ${index + 1}: ${id ? names.get(id) : 'empty'}`);
  });
  buttons.forEach((button) => {
    const id = button.dataset.gem;
    const index = game.draft.indexOf(id);
    const selected = index !== -1;
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', selected ? `${names.get(id)}, selected as number ${index + 1}. Tap to remove.` : `${names.get(id)}, tap to add.`);
    button.disabled = phase !== 'playing';
    const badge = button.querySelector('.gem-order');
    badge.hidden = !selected;
    badge.textContent = selected ? String(index + 1) : '';
  });
  renderHistory();
  submitButton.disabled = phase !== 'playing' || game.draft.length !== 4;
  submitLabel.textContent = phase === 'opening' ? 'Opening…' : phase === 'solved' ? 'Seal opened' : 'Test the seal';
  clearButton.disabled = phase !== 'playing' || game.draft.length === 0;
  newLockButton.disabled = phase === 'opening';
  newLockButton.textContent = phase === 'solved' ? 'Play again' : phase === 'lost' ? 'Try a new lock' : 'Start a new lock';
  seal.classList.toggle('is-opening', phase === 'opening');
  seal.classList.toggle('is-open', phase === 'solved');
  reward.hidden = phase !== 'solved';
  if (phase === 'opening') {
    sealTitle.textContent = 'The seal awakens';
    sealDescription.textContent = 'The ancient magic is stirring.';
  } else if (phase === 'solved') {
    sealTitle.textContent = 'The lock is open';
    sealDescription.textContent = 'A message waits below.';
  } else if (phase === 'lost') {
    sealTitle.textContent = 'The seal holds';
    sealDescription.textContent = 'Start a new lock to try again.';
  } else {
    sealTitle.textContent = 'The lock is waiting';
    sealDescription.textContent = 'The right order will awaken its magic.';
  }
}

function stopRewardAudio() {
  rewardAudioGeneration += 1;
  rewardAudio.pause();
  rewardAudio.currentTime = 0;
  rewardAudio.muted = false;
}

function primeRewardAudio() {
  // Unlock this element during the winning tap before the opening animation.
  // The controls still work if Safari does not permit automatic playback.
  const run = ++rewardAudioGeneration;
  rewardAudio.muted = true;
  try {
    Promise.resolve(rewardAudio.play()).then(() => {
      if (run !== rewardAudioGeneration) return;
      rewardAudio.pause();
      rewardAudio.currentTime = 0;
      rewardAudio.muted = false;
    }, () => {
      if (run === rewardAudioGeneration) rewardAudio.muted = false;
    });
  } catch (_) {
    rewardAudio.muted = false;
  }
}

function playRewardAudio() {
  stopRewardAudio();
  try {
    const attempt = rewardAudio.play();
    if (attempt) attempt.catch(() => { /* The audio controls provide a manual fallback. */ });
  } catch (_) { /* The audio controls provide a manual fallback. */ }
}

function showReward(focus = true) {
  openingTimer = undefined;
  phase = 'solved';
  document.querySelector('#reward-text').textContent = HUNT ? STORY.lock_reward : REVEALED_CLUE;
  document.querySelector('#placeholder-note').hidden = HUNT || !IS_PLACEHOLDER;
  render();
  showStatus('The seal is broken. A message appears.', 'success');
  saveState();
  if (focus) {
    if (HUNT && !document.hidden) playRewardAudio();
    reward.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
    try { rewardTitle.focus({ preventScroll: true }); } catch (_) { rewardTitle.focus(); }
  }
}

buttons.forEach((button) => {
  button.addEventListener('click', () => {
    if (phase !== 'playing') return;
    const id = button.dataset.gem;
    const wasSelected = game.draft.includes(id);
    game.draft = toggleGem(game.draft, id);
    render();
    showStatus(`${names.get(id)} ${wasSelected ? 'removed' : 'added'}. ${game.draft.length} of 4 gems chosen.`);
    saveState();
  });
});

clearButton.addEventListener('click', () => {
  if (phase !== 'playing') return;
  game.draft = [];
  render();
  showStatus('Current selection cleared.');
  saveState();
});

submitButton.addEventListener('click', () => {
  if (phase !== 'playing' || game.draft.length !== 4) return;
  const guess = [...game.draft];
  const result = scoreGuess(game.secret, guess);
  game.guesses.push(guess);
  game.draft = [];
  if (result.inPlace === 4) {
    if (HUNT && !prefersReducedMotion()) primeRewardAudio();
    phase = 'opening';
    render();
    showStatus('The seal begins to open…', 'success');
    saveState();
    if (prefersReducedMotion()) {
      showReward();
    } else {
      sealStage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      openingTimer = window.setTimeout(showReward, 1400);
    }
  } else {
    if (game.guesses.length === 6) phase = 'lost';
    render();
    showStatus(phase === 'lost' ? `${feedbackText(result)} No attempts left; start a new lock.` : feedbackText(result), phase === 'lost' ? 'error' : '');
    saveState();
  }
});

newLockButton.addEventListener('click', () => {
  if (phase === 'opening') return;
  if (phase === 'playing' && (game.guesses.length || game.draft.length) && !window.confirm('Start a new lock? Your current attempts will be cleared.')) return;
  clearTimeout(openingTimer);
  openingTimer = undefined;
  stopRewardAudio();
  game = { secret: chooseSecret(game.secret), guesses: [], draft: [] };
  phase = 'playing';
  render();
  showStatus(normalStatus());
  saveState();
});

window.addEventListener('pagehide', stopRewardAudio);

if (HUNT) {
  document.querySelector('.back-link').href = '../hunt/';
  document.querySelector('.hunt-return').hidden = false;
  document.querySelector('#hunt-reward-recording').hidden = false;
}
buildHistory();
game = restoreState() || { secret: chooseSecret(), guesses: [], draft: [] };
phase = phaseFromGame();
if (phase === 'solved') {
  document.querySelector('#reward-text').textContent = HUNT ? STORY.lock_reward : REVEALED_CLUE;
  document.querySelector('#placeholder-note').hidden = HUNT || !IS_PLACEHOLDER;
}
render();
showStatus(normalStatus(), phase === 'solved' ? 'success' : phase === 'lost' ? 'error' : '');
saveState();
