const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
    console.log('CONSOLE:', msg.type(), msg.text());
  });
  page.on('pageerror', err => {
    errors.push(err.message);
    console.log('PAGE ERROR:', err.message);
  });

  try {
    await page.goto('http://127.0.0.1:5173/?q=low&fx=0&p=0.4', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('canvas', { timeout: 30000 });
    // The p parameter skips the intro; wait until its starting position is reflected in the UI.
    const journey = page.locator('.journey span');
    await page.waitForFunction(() => {
      const transform = document.querySelector('.journey span')?.style.transform || '';
      const match = transform.match(/scaleY\(([^)]+)\)/);
      return match && Number(match[1]) > 0;
    }, null, { timeout: 30000 });
    const beforeScroll = await journey.getAttribute('style');
    await page.mouse.move(640, 360);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(1800);

    const canvas = await page.$('canvas');
    const box = canvas ? await canvas.boundingBox() : null;
    const text = await page.locator('body').innerText();
    const afterScroll = await journey.getAttribute('style');
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(1200);
    const afterKey = await journey.getAttribute('style');
    console.log('Canvas exists:', !!canvas, 'size:', box);
    console.log('Garden controls visible:', /Scroll to wander|Pick this flower|flowers|Bouquet/i.test(text));
    console.log('Wheel changed journey indicator:', beforeScroll !== afterScroll, beforeScroll, '=>', afterScroll);
    console.log('PageDown changed journey indicator:', afterScroll !== afterKey, afterScroll, '=>', afterKey);
    console.log('Visible text:', text.slice(0, 900));
    console.log('Browser errors:', JSON.stringify(errors));

    // Find a bloom by its real pointer hit-test, focus it, then pick it through the UI.
    let flowerHit = null;
    scan: for (let y = 320; y <= 680; y += 28) {
      for (let x = 380; x <= 900; x += 28) {
        await page.mouse.move(x, y);
        if (await canvas.evaluate(el => el.style.cursor) === 'pointer') {
          flowerHit = { x, y };
          break scan;
        }
      }
    }
    console.log('Flower hover target:', flowerHit);
    if (flowerHit) {
      await page.mouse.click(flowerHit.x, flowerHit.y);
      await page.waitForFunction(() => document.querySelector('.focus-card')?.classList.contains('on'), null, { timeout: 8000 });
      const flowerName = await page.locator('.focus-card strong').innerText();
      await page.getByRole('button', { name: 'Pick this flower' }).click();
      await page.waitForFunction(() => document.querySelector('.bouquet-count')?.textContent === '1', null, { timeout: 5000 });
      console.log('Picked flower successfully:', flowerName, 'bouquet count:', await page.locator('.bouquet-count').innerText());
    } else {
      console.log('No flower hover target found in the tested screen area.');
    }
  } finally {
    await browser.close();
  }
})();