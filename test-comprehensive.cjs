const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  page.on('console', msg => console.log('[BROWSER]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[ERROR]', err.message));

  console.log('Loading page...');
  await page.goto('http://127.0.0.1:5174?q=high&p=0.15', { waitUntil: 'networkidle', timeout: 60000 });
  console.log('Page loaded');

  await page.waitForSelector('canvas', { timeout: 30000 });
  console.log('Canvas found');

  // Wait for scene to stabilize
  console.log('Waiting for scene to stabilize...');
  await page.waitForTimeout(3000);

  const canvas = await page.$('canvas');
  const box = await canvas.boundingBox();

  // ===== Test 1: Click and pick 3 flowers =====
  console.log('\n=== PICKING 3 FLOWERS ===');
  let flowersPicked = 0;

  while (flowersPicked < 3) {
    // Click center
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.waitForTimeout(1500);

    const result = await page.evaluate(() => {
      const focusCard = document.querySelector('.focus-card.on');
      const focusName = document.querySelector('.focus-card strong')?.textContent || '';
      const pickButton = document.querySelector('.focus-card .pill');
      return {
        focusVisible: !!focusCard,
        focusName,
        pickButtonText: pickButton?.textContent || '',
        pickButtonDisabled: pickButton?.disabled || false,
      };
    });

    if (result.focusVisible && result.pickButtonText.includes('Pick')) {
      console.log(`Found: ${result.focusName} - picking...`);
      await page.click('.focus-card .pill:not([disabled])');
      await page.waitForTimeout(1000);
      flowersPicked++;

      const bouquetCount = await page.evaluate(() => document.querySelector('.bouquet-count')?.textContent || '0');
      console.log(`Bouquet count: ${bouquetCount}`);
    } else if (result.focusVisible) {
      console.log(`Flower already gathered: ${result.focusName}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    } else {
      console.log('No flower found, trying different position...');
      // Try different positions
      const positions = [
        { x: box.x + box.width * 0.3, y: box.y + box.height * 0.5 },
        { x: box.x + box.width * 0.7, y: box.y + box.height * 0.5 },
        { x: box.x + box.width * 0.5, y: box.y + box.height * 0.3 },
        { x: box.x + box.width * 0.5, y: box.y + box.height * 0.7 },
      ];
      for (const pos of positions) {
        await page.mouse.click(pos.x, pos.y);
        await page.waitForTimeout(1000);
        const check = await page.evaluate(() => ({
          focusVisible: document.querySelector('.focus-card.on') !== null,
          pickButtonText: document.querySelector('.focus-card .pill')?.textContent || '',
        }));
        if (check.focusVisible && check.pickButtonText.includes('Pick')) break;
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
      }
    }
  }

  // ===== Test 2: Bouquet panel and brew tea =====
  console.log('\n=== TESTING BOUQUET PANEL ===');
  await page.click('.bouquet-toggle');
  await page.waitForTimeout(500);

  const bouquetState = await page.evaluate(() => ({
    bouquetOpen: document.querySelector('.bouquet-card') !== null,
    collectedCount: document.querySelector('.bouquet-card p')?.textContent || '',
    brewButtonText: document.querySelector('.brew-button')?.textContent || '',
    brewButtonDisabled: document.querySelector('.brew-button')?.disabled || false,
    teaStatus: document.querySelector('.tea-status')?.textContent || '',
  }));
  console.log('Bouquet state:', bouquetState);

  // Brew tea
  if (!bouquetState.brewButtonDisabled) {
    console.log('Brewing tea...');
    await page.click('.brew-button');
    await page.waitForTimeout(1000);

    const afterBrew = await page.evaluate(() => ({
      bouquetCount: document.querySelector('.bouquet-count')?.textContent || '0',
      teaStatus: document.querySelector('.tea-status')?.textContent || '',
      brewButtonText: document.querySelector('.brew-button')?.textContent || '',
    }));
    console.log('After brew:', afterBrew);
  }

  // Close bouquet
  await page.click('.bouquet-close');
  await page.waitForTimeout(300);

  // ===== Test 3: Sound toggle =====
  console.log('\n=== TESTING SOUND TOGGLE ===');
  const soundBefore = await page.evaluate(() => document.querySelector('button[title="Nature sounds"]')?.textContent || '');
  await page.click('button[title="Nature sounds"]');
  await page.waitForTimeout(500);
  const soundAfter = await page.evaluate(() => document.querySelector('button[title="Nature sounds"]')?.textContent || '');
  console.log('Sound toggle:', { before: soundBefore, after: soundAfter });

  // ===== Test 4: Fullscreen =====
  console.log('\n=== TESTING FULLSCREEN ===');
  await page.click('button[title="Fullscreen"]');
  await page.waitForTimeout(1000);
  const fullscreenState = await page.evaluate(() => !!document.fullscreenElement);
  console.log('Fullscreen:', fullscreenState);
  if (fullscreenState) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }

  // ===== Test 5: Keyboard navigation =====
  console.log('\n=== TESTING KEYBOARD NAVIGATION ===');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(500);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(500);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(500);
  const afterKeys = await page.evaluate(() => document.querySelector('.journey span')?.style.transform || '');
  console.log('After keyboard:', afterKeys);

  // ===== Test 6: Scroll to walk =====
  console.log('\n=== TESTING SCROLL TO WALK ===');
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(500);
  const afterScroll = await page.evaluate(() => document.querySelector('.journey span')?.style.transform || '');
  console.log('After scroll:', afterScroll);

  // ===== Test 7: Escape to dismiss focus =====
  console.log('\n=== TESTING ESCAPE TO DISMISS ===');
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.waitForTimeout(1500);
  const hasFocus = await page.evaluate(() => document.querySelector('.focus-card.on') !== null);
  if (hasFocus) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    const afterEscape = await page.evaluate(() => document.querySelector('.focus-card.on') !== null);
    console.log('Focus dismissed:', !afterEscape);
  }

  // Take final screenshot
  await page.screenshot({ path: 'garden-comprehensive.png', fullPage: true });
  console.log('\n=== FINAL SCREENSHOT SAVED ===');

  await browser.close();
})();