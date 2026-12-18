const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', msg => {
    if (msg.type() === 'error') console.log('CONSOLE ERROR:', msg.text());
    if (msg.text().startsWith('PICK TEST')) console.log(msg.text());
  });
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

  try {
    await page.goto('http://127.0.0.1:5173/?q=low&fx=0&p=0.4', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('canvas', { timeout: 30000 });
    await page.waitForFunction(() => {
      const transform = document.querySelector('.journey span')?.style.transform || '';
      const match = transform.match(/scaleY\(([^)]+)\)/);
      return match && Number(match[1]) > 0;
    }, null, { timeout: 30000 });

    const canvas = page.locator('canvas');
    await page.evaluate(() => {
      const c = document.querySelector('canvas');
      c.addEventListener('pointerdown', e => console.log(`PICK TEST pointerdown ${e.clientX},${e.clientY}`), true);
      c.addEventListener('pointerup', e => console.log(`PICK TEST pointerup ${e.clientX},${e.clientY}`), true);
    });

    await page.mouse.move(380, 320);
    console.log('Hover cursor before click:', await canvas.evaluate(el => el.style.cursor));
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(2500);
    console.log('Hover cursor after click:', await canvas.evaluate(el => el.style.cursor));
    console.log('Focus card class:', await page.locator('.focus-card').getAttribute('class'));
    console.log('Focused flower:', await page.locator('.focus-card strong').allInnerTexts());
    console.log('Body text:', (await page.locator('body').innerText()).slice(0, 500));
  } finally {
    await browser.close();
  }
})();