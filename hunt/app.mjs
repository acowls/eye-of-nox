import { STORY } from './story.mjs?v=1';

const $ = selector => document.querySelector(selector);
const scene = $('a-scene');
const audio = $('#cello-audio');
const start = $('#start');
const next = $('#next');
const playBard = $('#play-bard');
const targets = {
  noticeboard: { title: 'A bard’s lyre', text: STORY.noticeboard },
  cello: { title: 'The bard’s recording', text: 'Listen to the bard, then open the enchanted strings.', href: '../bard/?hunt=1', label: 'Open the bard’s strings' },
  laundry: { title: 'A word awaits', text: 'The rune has awakened a word puzzle.', href: '../wordle/?hunt=1', label: 'Open the word puzzle' },
  boardgames: { title: 'The arcane lock', text: 'The rune has awakened a gem puzzle.', href: '../lock/?hunt=1', label: 'Open the arcane lock' },
  pottery: { title: 'The alchemist’s trial', text: 'The rune has awakened a potion puzzle.', href: '../alchemist/?hunt=1', label: 'Open the potion puzzle' },
  chest: { title: 'The final spell', text: STORY.final }
};
let system;
let phase = 'preparing';
let active = null;
let celloPlayed = false;
let startupTimer;

function status(title, text, found = false) {
  $('#status-title').textContent = title;
  $('#status-text').textContent = text;
  $('#status-icon').textContent = found ? '✦' : '✧';
  $('#viewfinder').hidden = found;
}

function stopCamera() {
  const video = system?.video;
  if (video?.srcObject) video.srcObject.getTracks().forEach(track => track.stop());
  if (system?.controller && phase === 'running') system.controller.stopProcessVideo();
  audio.pause();
}

function fail(title, message) {
  clearTimeout(startupTimer);
  stopCamera();
  phase = 'error';
  $('#error-title').textContent = title;
  $('#error-text').textContent = message;
  $('#error-overlay').hidden = false;
  $('#retry').focus();
}

function playRecording() {
  audio.currentTime = 0;
  audio.volume = 1;
  const played = audio.play();
  if (played) played.catch(() => {
    if (active === 'cello') status('The bard’s recording', 'Tap Play the bard to hear the recording.', true);
  });
}

scene.addEventListener('arReady', () => {
  if (phase !== 'starting') return;
  clearTimeout(startupTimer);
  phase = 'running';
  status('Find a rune', 'Point your camera at the entire printed illustration.');
});
scene.addEventListener('arError', () => {
  if (phase === 'starting') fail('The camera couldn’t open', 'Camera access may have been denied or the camera may be in use. Allow Camera in Safari’s website settings and try again.');
});

for (const [name, item] of Object.entries(targets)) {
  const element = $(`#target-${name}`);
  element.addEventListener('targetFound', () => {
    if (phase !== 'running') return;
    active = name;
    status(item.title, item.text, true);
    next.hidden = !item.href;
    if (item.href) { next.href = item.href; next.textContent = item.label; }
    playBard.hidden = name !== 'cello';
    if (name === 'cello' && !celloPlayed) {
      celloPlayed = true;
      playRecording();
    }
  });
  element.addEventListener('targetLost', () => {
    if (phase !== 'running' || active !== name) return;
    active = null;
    next.hidden = true;
    playBard.hidden = true;
    status('Find the rune again', 'Move slowly and bring the whole illustration back into view.');
  });
}

playBard.addEventListener('click', playRecording);
next.addEventListener('click', stopCamera);
$('#retry').addEventListener('click', () => location.reload());
$('#exit').addEventListener('click', () => { stopCamera(); location.reload(); });
window.addEventListener('pagehide', stopCamera);
window.addEventListener('pageshow', event => { if (event.persisted && (phase === 'running' || phase === 'starting')) location.reload(); });
window.addEventListener('unhandledrejection', event => {
  if (phase === 'starting') {
    console.error('AR startup failed:', event.reason);
    fail('The magic couldn’t start', 'The tracking images or graphics could not be loaded. Check your connection and reopen this page in Safari.');
  }
});

start.addEventListener('click', () => {
  if (phase !== 'ready') return;
  // Unlock this same audio element during the tap. Safari can still block a
  // later automatic play, so the visible replay button is always available.
  audio.volume = 0;
  const priming = audio.play();
  if (priming) priming.then(() => { audio.pause(); audio.currentTime = 0; audio.volume = 1; }).catch(() => { audio.volume = 1; });
  phase = 'starting';
  $('#welcome').hidden = true;
  $('#camera-ui').hidden = false;
  status('Opening the eye…', 'Allow camera access if asked.');
  try {
    system.start();
    startupTimer = setTimeout(() => {
      if (phase === 'starting') fail('The camera is taking a while', 'Check for a camera permission prompt. If you already allowed access, reopen Safari and check your connection.');
    }, 60000);
  } catch (error) {
    console.error(error);
    fail('The magic couldn’t start', 'This browser could not start the camera or graphics. Open the HTTPS link in Safari and try again.');
  }
});

function waitForScene() {
  if (scene.hasLoaded) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('scene timeout')), 20000);
    scene.addEventListener('loaded', () => { clearTimeout(timer); resolve(); }, { once: true });
  });
}

async function prepare() {
  if (!window.isSecureContext) return fail('A secure link is needed', 'Open the HTTPS website in Safari. Camera access does not work from a file or an ordinary HTTP address.');
  if (!navigator.mediaDevices?.getUserMedia) return fail('Camera access is unavailable', 'Open this link directly in an up-to-date Safari on iPhone.');
  if (!window.AFRAME || !AFRAME.systems['mindar-image-system']) return fail('The magic couldn’t load', 'The AR libraries could not be loaded. Check your internet connection and try again.');
  try {
    const [response] = await Promise.all([fetch('./assets/targets/hunt.mind?v=1'), waitForScene()]);
    if (!response.ok || (await response.arrayBuffer()).byteLength < 100) throw new Error('missing target');
    system = scene.systems['mindar-image-system'];
    if (!system) throw new Error('MindAR system unavailable');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('#birthday-object').removeAttribute('animation__hover');
    phase = 'ready';
    start.disabled = false;
    start.textContent = 'Begin the magic';
  } catch (error) {
    console.error('AR preparation failed:', error);
    fail('The runes couldn’t load', 'The tracking images or artwork could not be loaded. Check your connection and try again.');
  }
}
prepare();
