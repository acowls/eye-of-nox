(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const scene = $('a-scene');
  const target = $('#target');
  const welcome = $('#welcome');
  const cameraUI = $('#camera-ui');
  const startButton = $('#start');
  const exitButton = $('#exit');
  const openClueButton = $('#open-clue');
  const clueOverlay = $('#clue-overlay');
  const errorOverlay = $('#error-overlay');
  const shapeMode = new URLSearchParams(location.search).get('mode') === 'shape';
  let system;
  let phase = 'preparing';
  let tracking = false;
  let startupTimer;

  function status(title, text, found = false) {
    $('#status-title').textContent = title;
    $('#status-text').textContent = text;
    $('#status-icon').textContent = found ? '✦' : '✧';
    $('#viewfinder').hidden = found;
    openClueButton.hidden = !found || shapeMode;
  }

  function stopCamera() {
    // MindAR's stop() assumes both video and controller exist. A failure or a
    // pending permission prompt can leave either missing, so release safely.
    const video = system && system.video;
    if (video && video.srcObject) {
      video.srcObject.getTracks().forEach((track) => track.stop());
    }
    if (system && system.controller && phase === 'running') {
      system.controller.stopProcessVideo();
    }
  }

  function fail(title, message) {
    clearTimeout(startupTimer);
    stopCamera();
    phase = 'error';
    tracking = false;
    $('#error-title').textContent = title;
    $('#error-text').textContent = message;
    clueOverlay.hidden = true;
    errorOverlay.hidden = false;
    $('#retry').focus();
  }

  function openClue() {
    // A-Frame can raycast invisible children in some situations; never allow a
    // tap after MindAR has reported that the image was lost.
    if (phase !== 'running' || !tracking || shapeMode || !clueOverlay.hidden) return;
    clueOverlay.hidden = false;
    $('#close-clue').focus();
  }

  function closeClue() {
    clueOverlay.hidden = true;
    (tracking ? openClueButton : exitButton).focus();
  }

  scene.addEventListener('arReady', () => {
    if (phase !== 'starting') return;
    clearTimeout(startupTimer);
    phase = 'running';
    status('Find the rune', 'Point your camera at the entire printed illustration.');
  });

  scene.addEventListener('arError', () => {
    if (phase !== 'starting') return;
    fail('The camera couldn’t open', 'Camera access may have been denied or the camera may be in use. In Safari, allow Camera for this website, close other camera apps, and try again.');
  });

  target.addEventListener('targetFound', () => {
    if (phase !== 'running') return;
    tracking = true;
    status('The eye is awake', shapeMode ? 'The purple shape should stay on the rune.' : 'Tap the crystal to reveal its message.', true);
  });

  target.addEventListener('targetLost', () => {
    if (phase !== 'running') return;
    tracking = false;
    status('Find the rune again', 'Move slowly and bring the whole illustration back into view.');
  });

  document.querySelectorAll('#crystal .clickable').forEach((element) => {
    element.addEventListener('click', openClue);
  });
  openClueButton.addEventListener('click', openClue);
  $('#close-clue').addEventListener('click', closeClue);
  $('#retry').addEventListener('click', () => location.reload());
  exitButton.addEventListener('click', () => {
    stopCamera();
    location.reload();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !clueOverlay.hidden) closeClue();
    if (event.key === 'Tab' && !clueOverlay.hidden) {
      event.preventDefault();
      $('#close-clue').focus();
    }
    if (event.key === 'Tab' && !errorOverlay.hidden) {
      event.preventDefault();
      $('#retry').focus();
    }
  });

  // MindAR's async initialization can reject after the camera starts without
  // emitting arError (for example, WebGL or target decoding errors).
  window.addEventListener('unhandledrejection', (event) => {
    if (phase === 'starting') {
      console.error('AR startup failed:', event.reason);
      fail('The magic couldn’t start', 'The tracking image or graphics could not be loaded. Check your connection, reopen this page in Safari, and try again.');
    }
  });

  window.addEventListener('pagehide', stopCamera);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && (phase === 'running' || phase === 'starting')) location.reload();
  });

  startButton.addEventListener('click', () => {
    if (phase !== 'ready') return;
    phase = 'starting';
    welcome.hidden = true;
    cameraUI.hidden = false;
    status('Opening the eye…', 'Allow camera access if asked.');
    try {
      // Call directly from the tap, rather than after an asynchronous fetch.
      system.start();
      startupTimer = setTimeout(() => {
        if (phase === 'starting') {
          fail('The camera is taking a while', 'Check for a camera permission prompt. If you already allowed access, reopen Safari and check your connection before trying again.');
        }
      }, 60000);
    } catch (error) {
      console.error('AR startup failed:', error);
      fail('The magic couldn’t start', 'This browser could not start the camera or graphics. Open the HTTPS link in Safari and try again.');
    }
  });

  function waitForScene() {
    if (scene.hasLoaded) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('scene timeout')), 20000);
      scene.addEventListener('loaded', () => {
        clearTimeout(timeout);
        resolve();
      }, { once: true });
    });
  }

  async function prepare() {
    if (!window.isSecureContext) {
      fail('A secure link is needed', 'Open the HTTPS website in Safari. Camera access will not work from a file or an ordinary HTTP address.');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      fail('Camera access is unavailable', 'This browser does not support the camera features needed here. Open the link directly in an up-to-date Safari on iPhone.');
      return;
    }
    if (!window.AFRAME || !AFRAME.systems['mindar-image-system']) {
      fail('The magic couldn’t load', 'The AR libraries could not be loaded. Check your internet connection, open this link in Safari, and try again.');
      return;
    }
    try {
      const [response] = await Promise.all([fetch('./assets/nox-target.mind?v=2'), waitForScene()]);
      if (!response.ok || (await response.arrayBuffer()).byteLength < 100) throw new Error('target missing or empty');
      system = scene.systems['mindar-image-system'];
      if (!system) throw new Error('MindAR system unavailable');
      // Change A-Frame component values only after the scene has initialized;
      // earlier changes can be overwritten by its initial component parsing.
      if (shapeMode) {
        $('#crystal').setAttribute('visible', 'false');
        $('#test-shape').setAttribute('visible', 'true');
      }
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        $('#crystal').removeAttribute('animation__spin');
        $('#crystal').removeAttribute('animation__float');
        $('#crystal-shape').removeAttribute('animation__glow');
      }
      phase = 'ready';
      startButton.disabled = false;
      startButton.textContent = 'Begin the magic';
    } catch (error) {
      console.error('AR preparation failed:', error);
      fail('The rune couldn’t load', 'The tracking file or graphics could not be loaded. Check your connection and make sure all the website files were uploaded, then try again.');
    }
  }

  prepare();
})();
