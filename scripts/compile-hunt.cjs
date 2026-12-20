// Compile the exact printable targets together, in scanner target-index order.
// Requires Playwright, a Chromium browser and a local server at HUNT_BASE_URL.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const base = process.env.HUNT_BASE_URL || 'http://127.0.0.1:8765';
const images = [
  '/hunt/assets/targets/noticeboard.png',
  '/hunt/assets/targets/cello.png',
  '/hunt/assets/targets/laundry.png',
  '/hunt/assets/targets/boardgames.png',
  '/hunt/assets/targets/pottery.png',
  '/birthday/assets/nox-rune.png'
];

(async () => {
  const options = { headless: true, args: ['--enable-unsafe-swiftshader'] };
  if (process.env.CHROMIUM_PATH) options.executablePath = process.env.CHROMIUM_PATH;
  const browser = await chromium.launch(options);
  try {
    const page = await browser.newPage({ ignoreHTTPSErrors: true });
    page.on('pageerror', error => console.error(error));
    await page.goto(base + images[0]);
    const result = await page.evaluate(async paths => {
      const loaded = await Promise.all(paths.map(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      }));
      const { Compiler } = await import('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image.prod.js');
      const compiler = new Compiler();
      const data = await compiler.compileImageTargets(loaded, () => {});
      const bytes = compiler.exportData();
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return {
        base64: btoa(binary),
        targets: data.map(item => ({
          width: item.targetImage.width,
          height: item.targetImage.height,
          matching: item.matchingData.map(layer => layer.maximaPoints.length + layer.minimaPoints.length),
          tracking: item.trackingData.map(layer => layer.points.length)
        }))
      };
    }, images);
    fs.writeFileSync(path.join(root, 'hunt/assets/targets/hunt.mind'), Buffer.from(result.base64, 'base64'));
    console.log(JSON.stringify(result.targets.map((target, index) => ({ image: images[index], ...target })), null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
