// Optional browser integration: install Playwright, start a local HTTP server,
// then run with CHROMIUM_PATH and optionally FAKE_AUDIO_FILE set.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.TEST_BASE || 'http://127.0.0.1:8765/';

(async () => {
  const args = ['--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
  if (process.env.FAKE_AUDIO_FILE) args.push(`--use-file-for-fake-audio-capture=${process.env.FAKE_AUDIO_FILE}`);
  const options = { headless: true, args };
  if (process.env.CHROMIUM_PATH) options.executablePath = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(options);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', ignoreHTTPSErrors: true, permissions: ['camera', 'microphone'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(base + 'hunt/', { waitUntil: 'domcontentloaded' });
    await page.locator('#start:not([disabled])').waitFor({ timeout: 40000 });
    assert(await page.locator('#dartboard-audio').isVisible());
    assert(await page.locator('#dartboard-audio').evaluate(el => el.paused));
    await page.locator('#dartboard-audio').evaluate(el => el.play());
    assert.equal(await page.locator('#dartboard-audio').evaluate(el => el.paused), false);
    await page.evaluate(() => {
      window.scannerPlayEvents = [];
      for (const id of ['cello-audio', 'birthday-audio', 'noticeboard-audio']) {
        const audio = document.getElementById(id);
        const play = audio.play.bind(audio);
        audio.play = () => { window.scannerPlayEvents.push({ id, muted: audio.muted }); return play(); };
      }
    });
    await page.locator('#start').tap();
    assert(await page.locator('#dartboard-audio').evaluate(el => el.paused));
    await page.waitForFunction(() => document.querySelector('#status-title').textContent === 'Find a rune', null, { timeout: 90000 });
    assert.deepEqual(await page.evaluate(() => window.scannerPlayEvents.slice(0, 3)), [
      { id: 'cello-audio', muted: true }, { id: 'birthday-audio', muted: true }, { id: 'noticeboard-audio', muted: true }
    ]);
    const routes = [
      ['noticeboard', null, 'A bard’s lyre'], ['cello', '../bard/?hunt=1', 'The bard’s recording'],
      ['laundry', '../wordle/?hunt=1', 'A word awaits'], ['boardgames', '../lock/?hunt=1', 'The arcane lock'],
      ['pottery', '../alchemist/?hunt=1', 'The alchemist’s trial'], ['chest', null, 'The final spell']
    ];
    for (const [target, route, title] of routes) {
      await page.locator(`#target-${target}`).evaluate(el => el.dispatchEvent(new CustomEvent('targetFound')));
      assert.equal(await page.locator('#status-title').textContent(), title);
      assert.equal(await page.locator('#next').isVisible(), Boolean(route));
      if (route) assert.equal(await page.locator('#next').getAttribute('href'), route);
      if (target === 'noticeboard') {
        assert(await page.locator('#play-noticeboard').isVisible());
        await page.waitForFunction(() => window.scannerPlayEvents.some(event => event.id === 'noticeboard-audio' && !event.muted) && !document.querySelector('#noticeboard-audio').paused);
        const calls = await page.evaluate(() => window.scannerPlayEvents.filter(event => event.id === 'noticeboard-audio' && !event.muted).length);
        await page.locator('#play-noticeboard').tap();
        assert.equal(await page.evaluate(() => window.scannerPlayEvents.filter(event => event.id === 'noticeboard-audio' && !event.muted).length), calls + 1);
        await page.evaluate(() => { document.querySelector('#noticeboard-audio').play = () => Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError')); });
        await page.locator('#play-noticeboard').tap();
        await page.waitForFunction(() => document.querySelector('#status-text').textContent.includes('Tap Play the lyre clue'));
        assert.match(await page.locator('#status-text').textContent(), /four strings/);
        assert(await page.locator('#play-noticeboard').isVisible());
      }
      if (target === 'cello') {
        assert(await page.locator('#play-bard').isVisible());
        assert(await page.locator('#noticeboard-audio').evaluate(el => el.paused));
      }
      if (target === 'chest') {
        assert(await page.locator('#play-birthday').isVisible());
        await page.waitForFunction(() => window.scannerPlayEvents.some(event => event.id === 'birthday-audio' && !event.muted) && !document.querySelector('#birthday-audio').paused);
        assert(await page.locator('#cello-audio').evaluate(el => el.paused));
        const calls = await page.evaluate(() => window.scannerPlayEvents.filter(event => event.id === 'birthday-audio' && !event.muted).length);
        await page.locator('#play-birthday').tap();
        assert.equal(await page.evaluate(() => window.scannerPlayEvents.filter(event => event.id === 'birthday-audio' && !event.muted).length), calls + 1);
        await page.evaluate(() => { document.querySelector('#birthday-audio').play = () => Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError')); });
        await page.locator('#play-birthday').tap();
        await page.waitForFunction(() => document.querySelector('#status-text').textContent.includes('Tap Play birthday message'));
        assert.match(await page.locator('#status-text').textContent(), /Happy Birthday, Isla!/);
        assert(await page.locator('#play-birthday').isVisible());
      }
      await page.locator(`#target-${target}`).evaluate(el => el.dispatchEvent(new CustomEvent('targetLost')));
      assert(await page.locator('#next').isHidden());
      assert(await page.locator('#play-birthday').isHidden());
      assert(await page.locator('#play-noticeboard').isHidden());
    }
    console.log('Scanner starts; all six target events route correctly: PASS');

    await page.goto(base + 'wordle/?hunt=1');
    await page.locator('#new-game:not([disabled])').waitFor();
    assert(await page.locator('#hunt-reward').isHidden());
    assert(await page.locator('#hunt-reward-audio').isHidden());
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-word-v1')))).answer, 'CRYPT');
    await page.evaluate(() => {
      const audio = document.querySelector('#hunt-reward-audio');
      const play = audio.play.bind(audio);
      window.wordRewardPlayCalls = 0;
      audio.play = () => { window.wordRewardPlayCalls += 1; return play(); };
    });
    for (const letter of 'CRYPT') await page.locator(`[data-key="${letter}"]`).tap();
    await page.locator('[data-key="ENTER"]').tap();
    assert(await page.locator('#hunt-reward').isVisible());
    assert.equal(await page.locator('#hunt-reward-text').textContent(), "Stake your claim, but don't show your hand—\nFind the cupboard and take a stand.");
    await page.waitForFunction(() => window.wordRewardPlayCalls === 1 && !document.querySelector('#hunt-reward-audio').paused);
    assert(await page.locator('#hunt-reward-audio').isVisible());
    assert.equal(await page.evaluate(() => document.activeElement.id), 'hunt-reward-title');
    await page.reload();
    await page.locator('#hunt-reward:visible').waitFor();
    assert(await page.locator('#hunt-reward-audio').evaluate(el => el.paused));
    await page.locator('#new-game').tap();
    assert(await page.locator('#hunt-reward').isHidden());
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-word-v1')))).answer, 'CRYPT');
    await page.evaluate(() => {
      window.blockedWordRewardAttempts = 0;
      document.querySelector('#hunt-reward-audio').play = () => {
        window.blockedWordRewardAttempts += 1;
        return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
      };
    });
    for (const letter of 'CRYPT') await page.locator(`[data-key="${letter}"]`).tap();
    await page.locator('[data-key="ENTER"]').tap();
    assert.equal(await page.evaluate(() => window.blockedWordRewardAttempts), 1);
    assert(await page.locator('#hunt-reward-audio').isVisible());
    await page.evaluate(() => localStorage.setItem('eye-of-nox-hunt-word-v1', JSON.stringify({answer:'CRYPT', guesses:Array(6).fill('APPLE'), draft:''})));
    await page.reload();
    await page.locator('#new-game:not([disabled])').waitFor();
    assert(await page.locator('#hunt-reward').isHidden());
    assert(await page.locator('#hunt-reward-audio').evaluate(el => el.paused));
    await page.locator('#new-game').tap();
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-word-v1')))).answer, 'CRYPT');
    console.log('Fixed word, reward audio, autoplay fallback, loss and retry: PASS');

    await page.goto(base + 'lock/?hunt=1');
    await page.waitForFunction(() => localStorage.getItem('eye-of-nox-hunt-lock-v1'));
    assert(await page.locator('#reward').isHidden());
    const secret = await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-lock-v1')).secret);
    await page.evaluate(() => {
      const audio = document.querySelector('#hunt-reward-audio');
      const play = audio.play.bind(audio);
      window.lockRewardPlayCalls = 0;
      audio.play = () => { window.lockRewardPlayCalls += 1; return play(); };
    });
    for (const id of [...secret.slice(1), secret[0]]) await page.locator(`[data-gem="${id}"]`).tap();
    await page.locator('#submit').tap();
    assert(await page.locator('#reward').isHidden());
    assert.equal(await page.evaluate(() => window.lockRewardPlayCalls), 0);
    for (const id of secret) await page.locator(`[data-gem="${id}"]`).tap();
    await page.locator('#submit').tap();
    await page.locator('#reward:visible').waitFor();
    assert.match(await page.locator('#reward-text').textContent(), /spinning wheel/);
    assert(await page.locator('.hunt-return').isVisible());
    assert(await page.locator('#hunt-reward-audio').isVisible());
    await page.waitForFunction(() => window.lockRewardPlayCalls === 1 && !document.querySelector('#hunt-reward-audio').paused);
    await page.reload();
    await page.locator('#reward:visible').waitFor();
    assert(await page.locator('#hunt-reward-audio').evaluate(el => el.paused));
    await page.locator('#new-lock').tap();
    assert(await page.locator('#reward').isHidden());
    await page.evaluate(() => {
      window.blockedLockRewardAttempts = 0;
      document.querySelector('#hunt-reward-audio').play = () => {
        window.blockedLockRewardAttempts += 1;
        return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
      };
    });
    const newSecret = await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-lock-v1')).secret);
    for (const id of newSecret) await page.locator(`[data-gem="${id}"]`).tap();
    await page.locator('#submit').tap();
    await page.locator('#reward:visible').waitFor();
    assert.equal(await page.evaluate(() => window.blockedLockRewardAttempts), 1);
    assert(await page.locator('#hunt-reward-audio').isVisible());
    console.log('Gem reward, audio, persistence and autoplay fallback: PASS');

    const lockAnimatedContext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference', ignoreHTTPSErrors: true });
    try {
      const animated = await lockAnimatedContext.newPage();
      await animated.goto(base + 'lock/?hunt=1');
      await animated.waitForFunction(() => localStorage.getItem('eye-of-nox-hunt-lock-v1'));
      await animated.evaluate(() => {
        const audio = document.querySelector('#hunt-reward-audio');
        const play = audio.play.bind(audio);
        window.lockRewardPlayCalls = 0;
        audio.play = () => { window.lockRewardPlayCalls += 1; return play(); };
      });
      const order = await animated.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-lock-v1')).secret);
      for (const id of order) await animated.locator(`[data-gem="${id}"]`).tap();
      await animated.locator('#submit').tap();
      assert(await animated.locator('#reward').isHidden());
      await animated.locator('#reward:visible').waitFor({ timeout: 5000 });
      await animated.waitForFunction(() => window.lockRewardPlayCalls === 2 && !document.querySelector('#hunt-reward-audio').paused);
      assert.equal(await animated.locator('#hunt-reward-audio').evaluate(el => el.muted), false);
      console.log('Lock animation primes and plays the clue: PASS');
    } finally {
      await lockAnimatedContext.close();
    }

    await page.goto(base + 'alchemist/?hunt=1');
    assert(await page.locator('#reward').isHidden());
    await page.evaluate(() => {
      const audio = document.querySelector('#hunt-reward-audio');
      const play = audio.play.bind(audio);
      window.potionRewardPlayCalls = 0;
      audio.play = () => { window.potionRewardPlayCalls += 1; return play(); };
    });
    for (const id of ['dragon-scale', 'moonflower', 'phoenix-ash', 'basilisk-venom']) await page.locator(`[data-ingredient="${id}"]`).tap();
    await page.locator('#brew').tap();
    assert(await page.locator('#reward').isHidden());
    assert.equal(await page.evaluate(() => window.potionRewardPlayCalls), 0);
    await page.locator('#clear').tap();
    for (const id of ['moonflower', 'dragon-scale', 'phoenix-ash', 'basilisk-venom']) await page.locator(`[data-ingredient="${id}"]`).tap();
    await page.locator('#brew').tap();
    await page.locator('#reward:visible').waitFor();
    assert.match(await page.locator('#reward-text').textContent(), /final treasure/);
    assert(await page.locator('.hunt-return').isVisible());
    assert(await page.locator('#hunt-reward-audio').isVisible());
    await page.waitForFunction(() => window.potionRewardPlayCalls === 1 && !document.querySelector('#hunt-reward-audio').paused);
    await page.reload();
    await page.locator('#reward:visible').waitFor();
    assert(await page.locator('#hunt-reward-audio').evaluate(el => el.paused));
    await page.locator('#clear').tap();
    assert(await page.locator('#reward').isHidden());
    await page.evaluate(() => {
      window.blockedPotionRewardAttempts = 0;
      document.querySelector('#hunt-reward-audio').play = () => {
        window.blockedPotionRewardAttempts += 1;
        return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
      };
    });
    for (const id of ['moonflower', 'dragon-scale', 'phoenix-ash', 'basilisk-venom']) await page.locator(`[data-ingredient="${id}"]`).tap();
    await page.locator('#brew').tap();
    await page.locator('#reward:visible').waitFor();
    assert.equal(await page.evaluate(() => window.blockedPotionRewardAttempts), 1);
    assert(await page.locator('#hunt-reward-audio').isVisible());
    console.log('Potion reward, audio, persistence and autoplay fallback: PASS');

    const animatedContext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'no-preference', ignoreHTTPSErrors: true });
    try {
      const animated = await animatedContext.newPage();
      await animated.goto(base + 'alchemist/?hunt=1');
      await animated.evaluate(() => {
        const audio = document.querySelector('#hunt-reward-audio');
        const play = audio.play.bind(audio);
        window.potionRewardPlayCalls = 0;
        audio.play = () => { window.potionRewardPlayCalls += 1; return play(); };
      });
      for (const id of ['moonflower', 'dragon-scale', 'phoenix-ash', 'basilisk-venom']) await animated.locator(`[data-ingredient="${id}"]`).tap();
      await animated.locator('#brew').tap();
      assert(await animated.locator('#reward').isHidden());
      await animated.locator('#reward:visible').waitFor({ timeout: 5000 });
      await animated.waitForFunction(() => window.potionRewardPlayCalls === 2 && !document.querySelector('#hunt-reward-audio').paused);
      assert.equal(await animated.locator('#hunt-reward-audio').evaluate(el => el.muted), false);
      console.log('Potion animation primes and plays the clue: PASS');
    } finally {
      await animatedContext.close();
    }

    await page.goto(base + 'bard/?hunt=1');
    assert(await page.locator('#hunt-recording audio').isVisible());
    assert(await page.locator('#reward').isHidden());
    if (process.env.FAKE_AUDIO_FILE) {
      await page.evaluate(() => {
        const audio = document.querySelector('#hunt-reward-audio');
        const play = audio.play.bind(audio);
        window.rewardPlayCalls = 0;
        audio.play = () => { window.rewardPlayCalls += 1; return play(); };
      });
      await page.locator('#mic-control').tap();
      await page.locator('#reward:visible').waitFor({ timeout: 30000 });
      await page.waitForFunction(() => window.rewardPlayCalls >= 2 && !document.querySelector('#hunt-reward-audio').paused);
      assert.equal(await page.locator('#hunt-reward-audio').evaluate(el => el.muted), false);
    } else {
      await page.evaluate(() => localStorage.setItem('eye-of-nox-hunt-bard-v1', JSON.stringify({ solved: true })));
      await page.reload();
      await page.locator('#reward:visible').waitFor();
    }
    assert.match(await page.locator('#reward-text').textContent(), /soiled tights and grubby tunics/);
    assert(await page.locator('.hunt-return').isVisible());
    assert(await page.locator('#hunt-reward-audio').isVisible());
    await page.reload();
    await page.locator('#reward:visible').waitFor();
    assert(await page.locator('#hunt-reward-audio').evaluate(el => el.paused));
    if (process.env.FAKE_AUDIO_FILE) {
      await page.locator('#play-again').tap();
      await page.evaluate(() => {
        window.blockedRewardAttempts = 0;
        document.querySelector('#hunt-reward-audio').play = () => {
          window.blockedRewardAttempts += 1;
          return Promise.reject(new DOMException('Autoplay blocked', 'NotAllowedError'));
        };
      });
      await page.locator('#mic-control').tap();
      await page.locator('#reward:visible').waitFor({ timeout: 30000 });
      await page.waitForFunction(() => window.blockedRewardAttempts >= 2);
      assert(await page.locator('#hunt-reward-audio').isVisible());
      assert.equal(await page.locator('#hunt-reward-audio').evaluate(el => el.muted), false);
      console.log('Blocked autoplay retains visible replay controls: PASS');
    }
    console.log(`Bard replay and ${process.env.FAKE_AUDIO_FILE ? 'simulated notes' : 'restored solution'}: PASS`);

    await page.goto(base + 'bard/');
    assert(await page.locator('#hunt-recording').isHidden());
    assert(await page.locator('#reward').isHidden());
    await page.goto(base + 'lock/');
    await page.waitForFunction(() => localStorage.getItem('eye-of-nox-arcane-lock-v1'));
    const standaloneSecret = await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-arcane-lock-v1')).secret);
    for (const id of standaloneSecret) await page.locator(`[data-gem="${id}"]`).tap();
    await page.locator('#submit').tap();
    await page.locator('#reward:visible').waitFor();
    assert(await page.locator('#hunt-reward-recording').isHidden());
    assert(await page.locator('#hunt-reward-audio').evaluate(el => el.paused));
    assert(await page.locator('#placeholder-note').isVisible());
    await page.goto(base + 'alchemist/');
    assert(await page.locator('#reward').isHidden());
    for (const id of ['moonflower', 'dragon-scale', 'phoenix-ash', 'basilisk-venom']) await page.locator(`[data-ingredient="${id}"]`).tap();
    await page.locator('#brew').tap();
    await page.locator('#reward:visible').waitFor();
    assert(await page.locator('#hunt-reward-recording').isHidden());
    assert(await page.locator('#hunt-reward-audio').evaluate(el => el.paused));
    assert(await page.locator('#placeholder-note').isVisible());
    await page.goto(base + 'wordle/');
    await page.locator('#new-game:not([disabled])').waitFor();
    assert(await page.locator('#hunt-reward').isHidden());
    assert.deepEqual(errors, []);
    console.log('Standalone games and separate hunt storage: PASS');
  } finally {
    await context.close();
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
