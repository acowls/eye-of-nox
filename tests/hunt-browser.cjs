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
    await page.locator('#start').tap();
    await page.waitForFunction(() => document.querySelector('#status-title').textContent === 'Find a rune', null, { timeout: 90000 });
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
      if (target === 'cello') assert(await page.locator('#play-bard').isVisible());
      await page.locator(`#target-${target}`).evaluate(el => el.dispatchEvent(new CustomEvent('targetLost')));
      assert(await page.locator('#next').isHidden());
    }
    console.log('Scanner starts; all six target events route correctly: PASS');

    await page.goto(base + 'wordle/?hunt=1');
    await page.locator('#new-game:not([disabled])').waitFor();
    assert(await page.locator('#hunt-reward').isHidden());
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-word-v1')))).answer, 'CRYPT');
    for (const letter of 'CRYPT') await page.locator(`[data-key="${letter}"]`).tap();
    await page.locator('[data-key="ENTER"]').tap();
    assert(await page.locator('#hunt-reward').isVisible());
    assert.match(await page.locator('#hunt-reward-text').textContent(), /Steak your claim/);
    await page.reload();
    await page.locator('#hunt-reward:visible').waitFor();
    await page.locator('#new-game').tap();
    assert(await page.locator('#hunt-reward').isHidden());
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-word-v1')))).answer, 'CRYPT');
    console.log('Fixed word, reward, persistence and retry: PASS');

    await page.goto(base + 'lock/?hunt=1');
    await page.waitForFunction(() => localStorage.getItem('eye-of-nox-hunt-lock-v1'));
    assert(await page.locator('#reward').isHidden());
    const secret = await page.evaluate(() => JSON.parse(localStorage.getItem('eye-of-nox-hunt-lock-v1')).secret);
    for (const id of secret) await page.locator(`[data-gem="${id}"]`).tap();
    await page.locator('#submit').tap();
    await page.locator('#reward:visible').waitFor();
    assert.match(await page.locator('#reward-text').textContent(), /spinning wheel/);
    assert(await page.locator('.hunt-return').isVisible());
    await page.reload();
    await page.locator('#reward:visible').waitFor();
    console.log('Gem puzzle reward and persistence: PASS');

    await page.goto(base + 'alchemist/?hunt=1');
    assert(await page.locator('#reward').isHidden());
    for (const id of ['moonflower', 'dragon-scale', 'phoenix-ash', 'basilisk-venom']) await page.locator(`[data-ingredient="${id}"]`).tap();
    await page.locator('#brew').tap();
    await page.locator('#reward:visible').waitFor();
    assert.match(await page.locator('#reward-text').textContent(), /final treasure/);
    assert(await page.locator('.hunt-return').isVisible());
    await page.reload();
    await page.locator('#reward:visible').waitFor();
    console.log('Potion reward and persistence: PASS');

    await page.goto(base + 'bard/?hunt=1');
    assert(await page.locator('#hunt-recording audio').isVisible());
    assert(await page.locator('#reward').isHidden());
    if (process.env.FAKE_AUDIO_FILE) {
      await page.locator('#mic-control').tap();
      await page.locator('#reward:visible').waitFor({ timeout: 30000 });
    } else {
      await page.evaluate(() => localStorage.setItem('eye-of-nox-hunt-bard-v1', JSON.stringify({ solved: true })));
      await page.reload();
      await page.locator('#reward:visible').waitFor();
    }
    assert.match(await page.locator('#reward-text').textContent(), /clean note/);
    assert(await page.locator('.hunt-return').isVisible());
    console.log(`Bard replay and ${process.env.FAKE_AUDIO_FILE ? 'simulated notes' : 'restored solution'}: PASS`);

    await page.goto(base + 'bard/');
    assert(await page.locator('#hunt-recording').isHidden());
    assert(await page.locator('#reward').isHidden());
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
