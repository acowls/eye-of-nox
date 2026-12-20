import { detectPitch, frequencyToNote, isInRange } from './pitch-core.mjs';
import { advanceSequence, StableNoteGate } from './sequence-core.mjs';
import { IS_PLACEHOLDER, REVEALED_CLUE } from './clue.mjs';
import { STORY } from '../hunt/story.mjs?v=2';

const HUNT = new URLSearchParams(location.search).get('hunt') === '1';
const STORAGE_KEY = HUNT ? 'eye-of-nox-hunt-bard-v1' : 'eye-of-nox-bard-v1';
const FRAME_SIZE = 8192;
const ANALYSIS_INTERVAL = 75;
const MAX_NOTE_DEVIATION = 45;
const $ = (selector) => document.querySelector(selector);
const runes = [...document.querySelectorAll('.rune')];
const ranges = [...document.querySelectorAll('input[name="range"]')];
const micButton = $('#mic-control');
const micLabel = $('#mic-label');
const resetButton = $('#reset-runes');
const status = $('#status');
const tuner = $('#tuner');
const noteDisplay = $('#detected-note');
const noteDetail = $('#note-detail');
const tunerState = $('#tuner-state');
const needle = $('#needle');
const reward = $('#reward');
const rewardTitle = $('#reward-title');
const rewardAudio = $('#hunt-reward-audio');
const gate = new StableNoteGate();
let mode = 'focused';
let progress = 0;
let solved = false;
let listeningState = 'idle';
let generation = 0;
let audioContext;
let microphone;
let source;
let highpass;
let lowpass;
let analyser;
let samples;
let animationFrame;
let rewardTimer;
let rewardAudioGeneration = 0;
let lastAnalysis = 0;

function showStatus(message, tone = '') {
  status.textContent = message;
  status.classList.toggle('is-error', tone === 'error');
  status.classList.toggle('is-success', tone === 'success');
}

function saveSolved(value) {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify({ solved: true }));
    else localStorage.removeItem(STORAGE_KEY);
  } catch (_) {
    // The puzzle remains playable if browser storage is unavailable.
  }
}

function restoreSolved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY))?.solved === true;
  } catch (_) {
    return false;
  }
}

function renderRunes(newlyLit = -1) {
  runes.forEach((rune, index) => {
    const lit = index < progress;
    rune.classList.toggle('lit', lit);
    rune.classList.remove('just-lit');
    if (lit && index === newlyLit) {
      // Re-start the animation if the same rune is awakened again.
      void rune.offsetWidth;
      rune.classList.add('just-lit');
    }
    rune.setAttribute('aria-label', `Rune ${index + 1}, ${lit ? 'glowing' : 'unlit'}`);
  });
  $('#progress-text').textContent = `${progress} of 3 runes glowing`;
  resetButton.disabled = progress === 0 || solved;
}

function renderControls() {
  micLabel.textContent = listeningState === 'requesting' ? 'Cancel request' : listeningState === 'listening' ? 'Stop listening' : 'Start listening';
  micButton.disabled = solved;
  ranges.forEach((input) => { input.disabled = solved; });
}

function clearTuner() {
  noteDisplay.textContent = '—';
  noteDetail.textContent = listeningState === 'listening' ? 'Listening for a clear note…' : 'Start listening to see a note.';
  tunerState.textContent = listeningState === 'listening' ? 'LISTENING' : 'MICROPHONE OFF';
  tuner.setAttribute('aria-label', `Live tuning indicator, ${listeningState === 'listening' ? 'waiting for a note' : 'not listening'}`);
  needle.hidden = true;
}

function renderTuner(note, inRange) {
  if (!note) {
    clearTuner();
    return;
  }
  noteDisplay.textContent = note.name;
  const tuning = Math.abs(note.cents) <= 8 ? 'in tune' : `${Math.abs(note.cents)} cents ${note.cents < 0 ? 'flat' : 'sharp'}`;
  let visualHint = '';
  let accessibleHint = '';
  if (!inRange) {
    visualHint = mode === 'focused' ? ' · outside Focused range' : ' · outside Wide range';
    accessibleHint = ', outside the selected range';
  } else if (Math.abs(note.cents) > MAX_NOTE_DEVIATION) {
    visualHint = ' · tune closer';
    accessibleHint = ', tune closer';
  }
  noteDetail.textContent = `${note.frequency.toFixed(1)} Hz · ${tuning}${visualHint}`;
  tunerState.textContent = inRange ? 'LISTENING' : 'OUTSIDE RANGE';
  tuner.setAttribute('aria-label', `Detected ${note.name}, ${note.frequency.toFixed(1)} hertz, ${tuning}${accessibleHint}`);
  needle.style.left = `${Math.max(0, Math.min(100, 50 + note.cents))}%`;
  needle.hidden = false;
}

function releaseAudio() {
  generation += 1;
  if (animationFrame !== undefined) cancelAnimationFrame(animationFrame);
  animationFrame = undefined;
  if (microphone) microphone.getTracks().forEach((track) => track.stop());
  microphone = undefined;
  for (const node of [source, highpass, lowpass, analyser]) {
    if (node) {
      try { node.disconnect(); } catch (_) { /* Already disconnected. */ }
    }
  }
  source = highpass = lowpass = analyser = samples = undefined;
  const context = audioContext;
  audioContext = undefined;
  if (context && context.state !== 'closed') {
    try {
      Promise.resolve(context.close()).catch(() => {});
    } catch (_) { /* The browser has already closed it. */ }
  }
  gate.reset();
  lastAnalysis = 0;
}

function stopListening(message = 'Microphone stopped. Your glowing runes remain.') {
  releaseAudio();
  listeningState = 'idle';
  renderControls();
  clearTuner();
  showStatus(message);
}

function errorMessage(error) {
  if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
    return 'Microphone access was denied. In Safari, allow Microphone in Website Settings, then try again.';
  }
  if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
    return 'No microphone was found. Connect or enable one, then try again.';
  }
  if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
    return 'The microphone may be in use by another app. Close it and try again.';
  }
  return 'The microphone or audio could not start. Open this HTTPS page in Safari and try again.';
}

async function requestMicrophone(run) {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false
    });
  } catch (error) {
    if (run === generation && (error?.name === 'OverconstrainedError' || error?.name === 'TypeError')) {
      return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    }
    throw error;
  }
}

function waitForResume(promise) {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(new Error('Audio context did not resume')), 5000);
    promise.then((error) => { clearTimeout(timer); resolve(error); });
  });
}

function stopRewardAudio() {
  rewardAudioGeneration += 1;
  rewardAudio.pause();
  rewardAudio.currentTime = 0;
  rewardAudio.muted = false;
}

function primeRewardAudio() {
  // Attempt to unlock this same element during the Start listening tap.
  // A visible audio control remains available if Safari rejects autoplay.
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
  reward.hidden = false;
  $('#reward-text').textContent = HUNT ? STORY.bard_reward : REVEALED_CLUE;
  $('#placeholder-note').hidden = HUNT || !IS_PLACEHOLDER;
  if (focus) {
    if (HUNT && !document.hidden) playRewardAudio();
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reward.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    try { rewardTitle.focus({ preventScroll: true }); } catch (_) { rewardTitle.focus(); }
  }
}

function receiveNote(pitchClass) {
  if (solved) return;
  const previous = progress;
  const result = advanceSequence(progress, pitchClass);
  progress = result.progress;
  if (result.outcome === 'complete') {
    solved = true;
    saveSolved(true);
    releaseAudio();
    listeningState = 'idle';
    renderRunes(progress - 1);
    renderControls();
    clearTuner();
    showStatus('All three runes are awake. The microphone is off.', 'success');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) showReward();
    else rewardTimer = window.setTimeout(() => { rewardTimer = undefined; showReward(); }, 700);
  } else if (result.outcome === 'correct') {
    renderRunes(progress - 1);
    showStatus(`A rune awakens. ${progress} of 3.`, 'success');
  } else if (result.outcome === 'restart') {
    renderRunes(progress - 1);
    showStatus('The melody begins again. 1 of 3 runes is glowing.', 'success');
  } else {
    renderRunes();
    showStatus(previous ? 'The runes fade. Try the melody again.' : 'That note did not awaken a rune. Try another.');
  }
}

function listenFrame(now, run) {
  if (run !== generation || listeningState !== 'listening' || !analyser || !audioContext) return;
  animationFrame = requestAnimationFrame((time) => listenFrame(time, run));
  if (now - lastAnalysis < ANALYSIS_INTERVAL) return;
  lastAnalysis = now;
  try {
    analyser.getFloatTimeDomainData(samples);
    const estimate = detectPitch(samples, audioContext.sampleRate);
    const note = estimate ? frequencyToNote(estimate.frequency) : null;
    const inRange = note ? isInRange(note.frequency, mode) : false;
    renderTuner(note, inRange);
    const stable = gate.observe(note && inRange && Math.abs(note.cents) <= MAX_NOTE_DEVIATION ? note.pitchClass : null, now);
    if (stable) receiveNote(stable);
  } catch (error) {
    console.error('Pitch analysis stopped:', error);
    stopListening('The audio was interrupted. Tap Start listening to try again.');
  }
}

async function startListening() {
  if (solved || listeningState !== 'idle') return;
  if (!window.isSecureContext) {
    showStatus('A secure HTTPS link is needed for microphone access. Open this page in Safari.', 'error');
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!navigator.mediaDevices?.getUserMedia || !AudioContextClass) {
    showStatus('This browser cannot use the microphone and audio features needed here. Open the link in an up-to-date Safari.', 'error');
    return;
  }
  const run = ++generation;
  listeningState = 'requesting';
  renderControls();
  showStatus('Waiting for microphone permission…');
  try {
    const context = new AudioContextClass();
    audioContext = context;
    context.addEventListener('statechange', () => {
      if (run === generation && listeningState === 'listening' && context.state !== 'running') {
        stopListening('Audio was interrupted. Tap Start listening to continue.');
      }
    });
    // Invoke resume and getUserMedia directly from the tap, before any await.
    const resumed = Promise.resolve(context.resume()).then(() => null, (error) => error);
    const stream = await requestMicrophone(run);
    if (run !== generation) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    microphone = stream;
    if (!stream.getAudioTracks().length) throw new DOMException('No audio track', 'NotFoundError');
    let resumeError = await waitForResume(resumed);
    if (run !== generation) return;
    if (!resumeError && context.state !== 'running') {
      resumeError = await waitForResume(Promise.resolve(context.resume()).then(() => null, (error) => error));
    }
    if (run !== generation) return;
    if (resumeError || context.state !== 'running') throw resumeError || new Error('Audio context is not running');

    source = context.createMediaStreamSource(stream);
    highpass = context.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 35;
    highpass.Q.value = Math.SQRT1_2;
    lowpass = context.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = Math.min(4000, context.sampleRate * 0.45);
    lowpass.Q.value = Math.SQRT1_2;
    analyser = context.createAnalyser();
    analyser.fftSize = FRAME_SIZE;
    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(analyser);
    samples = new Float32Array(FRAME_SIZE);
    stream.getAudioTracks().forEach((track) => {
      track.addEventListener('ended', () => {
        if (run === generation && listeningState === 'listening') stopListening('The microphone stopped. Tap Start listening to try again.');
      });
    });
    gate.reset();
    listeningState = 'listening';
    renderControls();
    clearTuner();
    showStatus('Listening. Play one note and let it ring.');
    animationFrame = requestAnimationFrame((time) => listenFrame(time, run));
  } catch (error) {
    if (run !== generation) return;
    console.error('Microphone could not start:', error);
    releaseAudio();
    listeningState = 'idle';
    renderControls();
    clearTuner();
    showStatus(errorMessage(error), 'error');
  }
}

micButton.addEventListener('click', () => {
  if (listeningState === 'idle') {
    if (HUNT) {
      $('#hunt-recording audio').pause();
      primeRewardAudio();
    }
    startListening();
  } else stopListening(listeningState === 'requesting' ? 'Microphone request cancelled.' : undefined);
});

ranges.forEach((input) => {
  input.addEventListener('change', () => {
    if (!input.checked || solved) return;
    mode = input.value;
    $('#range-help').textContent = mode === 'focused'
      ? 'Focused mode listens in the middle register. Switch to Wide for lower or higher guitar notes.'
      : 'Wide mode covers a standard guitar’s low and high notes. It is experimental and needs real-device testing.';
    if (listeningState === 'listening') {
      gate.reset(true);
      clearTuner();
      showStatus('Range changed. Let the sound fade, then play a note.');
    }
  });
});

resetButton.addEventListener('click', () => {
  if (solved) return;
  progress = 0;
  gate.reset(listeningState === 'listening');
  renderRunes();
  showStatus(listeningState === 'listening' ? 'Runes reset. Let the sound fade, then play again.' : 'Runes reset. Start listening when you are ready.');
});

$('#play-again').addEventListener('click', () => {
  clearTimeout(rewardTimer);
  rewardTimer = undefined;
  stopRewardAudio();
  solved = false;
  progress = 0;
  saveSolved(false);
  reward.hidden = true;
  renderRunes();
  renderControls();
  clearTuner();
  showStatus('Tap Start listening and allow microphone access.');
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && listeningState !== 'idle') stopListening('Microphone stopped while the page was away. Tap Start listening to continue.');
});
window.addEventListener('pagehide', () => {
  if (listeningState !== 'idle') stopListening('Microphone stopped while the page was away. Tap Start listening to continue.');
  stopRewardAudio();
});

if (HUNT) {
  $('.back-link').href = '../hunt/';
  $('#verse-text').textContent = STORY.bard_verse;
  $('#hunt-recording').hidden = false;
  $('#hunt-reward-recording').hidden = false;
  $('.hunt-return').hidden = false;
}
solved = restoreSolved();
if (solved) {
  progress = 3;
  showReward(false);
  showStatus('The seal is already broken. The microphone is off.', 'success');
}
renderRunes();
renderControls();
clearTuner();
