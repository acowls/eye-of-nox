// Optional synthetic-camera test. Each y4m file must show the named rune.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = process.env.TEST_BASE || 'http://127.0.0.1:8765/';
const dir = process.env.FAKE_VIDEO_DIR;
if (!dir) throw new Error('Set FAKE_VIDEO_DIR to the directory containing hunt-<target>.y4m files');

(async () => {
  const names = ['noticeboard', 'cello', 'laundry', 'boardgames', 'pottery', 'chest'];
  for (const name of names) {
    const options = {
      headless: true,
      args: ['--enable-unsafe-swiftshader', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', `--use-file-for-fake-video-capture=${path.join(dir, `hunt-${name}.y4m`)}`]
    };
    if (process.env.CHROMIUM_PATH) options.executablePath = process.env.CHROMIUM_PATH;
    const browser = await chromium.launch(options);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['camera'], ignoreHTTPSErrors: true });
    try {
      const page = await context.newPage();
      await page.goto(base + 'hunt/', { waitUntil: 'domcontentloaded' });
      await page.locator('#start:not([disabled])').waitFor({ timeout: 40000 });
      await page.evaluate(targets => {
        window.foundTargets = [];
        for (const target of targets) document.querySelector(`#target-${target}`).addEventListener('targetFound', () => window.foundTargets.push(target));
      }, names);
      await page.locator('#start').tap();
      await page.waitForFunction(target => window.foundTargets.includes(target) || !document.querySelector('#error-overlay').hidden, name, { timeout: 120000 });
      assert(await page.locator('#error-overlay').isHidden(), await page.locator('#error-text').textContent());
      const found = await page.evaluate(() => window.foundTargets);
      assert(found.includes(name), `${name} not detected`);
      assert.deepEqual([...new Set(found)], [name], `Wrong target detected for ${name}`);
      assert(await page.locator(`#target-${name}`).evaluate(el => el.object3D.visible));
      console.log(`${name}: recognised correctly by the compiled multi-target scanner`);
    } finally {
      await context.close();
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
