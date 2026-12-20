import { INGREDIENTS, isCorrectOrder, isValidSelection, toggleIngredient } from './puzzle-core.mjs';
import { IS_PLACEHOLDER, REVEALED_CLUE } from './clue.mjs';
import { STORY } from '../hunt/story.mjs?v=4';

const HUNT = new URLSearchParams(location.search).get('hunt') === '1';
const STORAGE_KEY = HUNT ? 'eye-of-nox-hunt-alchemist-v1' : 'eye-of-nox-alchemist-v1';
const names = new Map(INGREDIENTS.map(({ id, name }) => [id, name]));
const buttons = [...document.querySelectorAll('[data-ingredient]')];
const slots = Array.from({ length: 4 }, (_, index) => document.querySelector(`#slot-${index}`));
const status = document.querySelector('#status');
const brewButton = document.querySelector('#brew');
const brewLabel = document.querySelector('#brew-label');
const clearButton = document.querySelector('#clear');
const potionStage = document.querySelector('#potion-stage');
const potionTitle = document.querySelector('#potion-title');
const potionDescription = document.querySelector('#potion-description');
const reward = document.querySelector('#reward');
const rewardTitle = document.querySelector('#reward-title');
const rewardAudio = document.querySelector('#hunt-reward-audio');
let selection = [];
let phase = 'selecting';
let failed = false;
let brewTimer;
let rewardAudioGeneration = 0;

function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function showStatus(message, tone = '') {
  status.textContent = message;
  status.classList.toggle('is-error', tone === 'error');
  status.classList.toggle('is-success', tone === 'success');
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ selection, solved: phase === 'solved' }));
  } catch (_) {
    // Storage restrictions should never prevent the puzzle from being played.
  }
}

function restoreState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || !isValidSelection(saved.selection) || typeof saved.solved !== 'boolean' ||
        (saved.solved && !isCorrectOrder(saved.selection))) return;
    selection = [...saved.selection];
    phase = saved.solved ? 'solved' : 'selecting';
  } catch (_) {
    // Start a fresh puzzle if storage is unavailable or the saved data is bad.
  }
}

function render() {
  slots.forEach((slot, index) => {
    const id = selection[index];
    slot.textContent = id ? names.get(id) : 'Awaiting ingredient';
    slot.parentElement.classList.toggle('is-filled', Boolean(id));
    slot.parentElement.setAttribute('aria-label', `Position ${index + 1}: ${id ? names.get(id) : 'empty'}`);
  });
  buttons.forEach((button) => {
    const id = button.dataset.ingredient;
    const index = selection.indexOf(id);
    const selected = index !== -1;
    button.setAttribute('aria-pressed', String(selected));
    button.setAttribute('aria-label', selected ? `${names.get(id)}, selected as number ${index + 1}. Tap to remove.` : `${names.get(id)}, tap to add.`);
    button.disabled = phase !== 'selecting';
    const badge = button.querySelector('.ingredient-order');
    badge.hidden = !selected;
    badge.textContent = selected ? String(index + 1) : '';
  });
  brewButton.disabled = phase !== 'selecting' || selection.length !== INGREDIENTS.length;
  brewLabel.textContent = phase === 'brewing' ? 'Brewing…' : phase === 'solved' ? 'Potion brewed' : 'Brew the potion';
  clearButton.disabled = phase === 'brewing' || (phase === 'selecting' && selection.length === 0);
  clearButton.textContent = phase === 'solved' ? 'Brew again' : 'Start over';
  reward.hidden = phase !== 'solved';

  if (phase === 'brewing') {
    potionTitle.textContent = 'The potion awakens';
    potionDescription.textContent = 'Magic is rising to the surface.';
  } else if (phase === 'solved') {
    potionTitle.textContent = 'The potion is ready';
    potionDescription.textContent = 'A message waits below.';
  } else if (failed) {
    potionTitle.textContent = 'The brew is quiet';
    potionDescription.textContent = 'The notes may hold the answer.';
  } else {
    potionTitle.textContent = 'A quiet brew';
    potionDescription.textContent = 'The right order will awaken its magic.';
  }
}

function stopRewardAudio() {
  rewardAudioGeneration += 1;
  rewardAudio.pause();
  rewardAudio.currentTime = 0;
  rewardAudio.muted = false;
}

function primeRewardAudio() {
  // Unlock this element during the Brew tap before the bubbling animation.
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

function showReward() {
  brewTimer = undefined;
  phase = 'solved';
  document.querySelector('#reward-text').textContent = HUNT ? STORY.alchemist_reward : REVEALED_CLUE;
  document.querySelector('#placeholder-note').hidden = HUNT || !IS_PLACEHOLDER;
  render();
  if (HUNT && !document.hidden) playRewardAudio();
  showStatus('The potion reveals a message.', 'success');
  saveState();
  reward.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' });
  try {
    rewardTitle.focus({ preventScroll: true });
  } catch (_) {
    rewardTitle.focus();
  }
}

buttons.forEach((button) => {
  button.addEventListener('click', () => {
    if (phase !== 'selecting') return;
    const id = button.dataset.ingredient;
    const wasSelected = selection.includes(id);
    selection = toggleIngredient(selection, id);
    failed = false;
    render();
    showStatus(`${names.get(id)} ${wasSelected ? 'removed' : 'added'}. ${selection.length} of 4 ingredients chosen.`);
    saveState();
  });
});

brewButton.addEventListener('click', () => {
  if (phase !== 'selecting' || selection.length !== INGREDIENTS.length) return;
  if (!isCorrectOrder(selection)) {
    failed = true;
    render();
    showStatus('The potion stays quiet. Reconsider the order and try again.', 'error');
    return;
  }
  if (HUNT && !prefersReducedMotion()) primeRewardAudio();
  failed = false;
  phase = 'brewing';
  render();
  if (prefersReducedMotion()) {
    showReward();
  } else {
    potionStage.classList.add('is-bubbling');
    showStatus('The potion begins to bubble…', 'success');
    potionStage.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    brewTimer = window.setTimeout(showReward, 1600);
  }
});

clearButton.addEventListener('click', () => {
  if (phase === 'brewing') return;
  clearTimeout(brewTimer);
  brewTimer = undefined;
  stopRewardAudio();
  selection = [];
  phase = 'selecting';
  failed = false;
  potionStage.classList.remove('is-bubbling');
  render();
  showStatus('Choose all four ingredients, then brew.');
  saveState();
});

window.addEventListener('pagehide', stopRewardAudio);

if (HUNT) {
  document.querySelector('.back-link').href = '../hunt/';
  document.querySelector('.hunt-return').hidden = false;
  document.querySelector('#hunt-reward-recording').hidden = false;
}
restoreState();
if (phase === 'solved') {
  document.querySelector('#reward-text').textContent = HUNT ? STORY.alchemist_reward : REVEALED_CLUE;
  document.querySelector('#placeholder-note').hidden = HUNT || !IS_PLACEHOLDER;
}
render();
if (phase === 'solved') showStatus('The potion has revealed a message.', 'success');
else if (selection.length) showStatus(`${selection.length} of 4 ingredients chosen.`);
