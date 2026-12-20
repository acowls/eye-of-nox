import { STORY } from './story.mjs?v=4';

const $ = selector => document.querySelector(selector);
const scene = $('a-scene');
const audio = $('#cello-audio');
const birthdayAudio = $('#birthday-audio');
const noticeboardAudio = $('#noticeboard-audio');
const runeRecordings = [audio, birthdayAudio, noticeboardAudio];
const dartboardAudio = $('#dartboard-audio');
const start = $('#start');
const next = $('#next');
const playBard = $('#play-bard');
const playBirthday = $('#play-birthday');
const playNoticeboard = $('#play-noticeboard');
const audioGenerations = new WeakMap();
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
let birthdayPlayed = false;
let noticeboardPlayed = false;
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
  runeRecordings.forEach(resetAudio);
  dartboardAudio.pause();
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

function resetAudio(recording) {
  audioGenerations.set(recording, (audioGenerations.get(recording) || 0) + 1);
  recording.pause();
  recording.currentTime = 0;
  recording.muted = false;
}

function primeAudio(recording) {
  // Try to unlock each element during the camera-start tap. Safari may
  // still block autoplay, so each recording also has a visible play button.
  const generation = (audioGenerations.get(recording) || 0) + 1;
  audioGenerations.set(recording, generation);
  recording.muted = true;
  try {
    Promise.resolve(recording.play()).then(() => {
      if (audioGenerations.get(recording) !== generation) return;
      recording.pause();
      recording.currentTime = 0;
      recording.muted = false;
    }, () => {
      if (audioGenerations.get(recording) === generation) recording.muted = false;
    });
  } catch (_) {
    recording.muted = false;
  }
}

function playRecording(recording, name) {
  runeRecordings.filter(item => item !== recording).forEach(resetAudio);
  resetAudio(recording);
  const generation = audioGenerations.get(recording);
  const onFailure = () => {
    if (phase !== 'running' || active !== name || audioGenerations.get(recording) !== generation) return;
    if (name === 'cello') status('The bard’s recording', 'Tap Play the bard to hear the recording.', true);
    else if (name === 'noticeboard') status('A bard’s lyre', `${STORY.noticeboard} Tap Play the lyre clue to listen.`, true);
    else status('The final spell', `${STORY.final} Tap Play birthday message to listen.`, true);
  };
  try {
    const played = recording.play();
    if (played) played.catch(onFailure);
  } catch (_) { onFailure(); }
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
    playBirthday.hidden = name !== 'chest';
    playNoticeboard.hidden = name !== 'noticeboard';
    if (name === 'noticeboard' && !noticeboardPlayed) {
      noticeboardPlayed = true;
      playRecording(noticeboardAudio, 'noticeboard');
    }
    if (name === 'cello' && !celloPlayed) {
      celloPlayed = true;
      playRecording(audio, 'cello');
    }
    if (name === 'chest' && !birthdayPlayed) {
      birthdayPlayed = true;
      playRecording(birthdayAudio, 'chest');
    }
  });
  element.addEventListener('targetLost', () => {
    if (phase !== 'running' || active !== name) return;
    active = null;
    next.hidden = true;
    playBard.hidden = true;
    playBirthday.hidden = true;
    playNoticeboard.hidden = true;
    status('Find the rune again', 'Move slowly and bring the whole illustration back into view.');
  });
}

playBard.addEventListener('click', () => playRecording(audio, 'cello'));
playBirthday.addEventListener('click', () => playRecording(birthdayAudio, 'chest'));
playNoticeboard.addEventListener('click', () => playRecording(noticeboardAudio, 'noticeboard'));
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
  dartboardAudio.pause();
  primeAudio(audio);
  primeAudio(birthdayAudio);
  primeAudio(noticeboardAudio);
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
