const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  page.on('console', msg => console.log('[BROWSER]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[ERROR]', err.message));

  console.log('Loading page...');
  await page.goto('http://127.0.0.1:5174?q=high', { waitUntil: 'networkidle', timeout: 60000 });
  console.log('Page loaded');

  await page.waitForSelector('canvas', { timeout: 30000 });
  console.log('Canvas found');

  // Wait for intro to complete
  console.log('Waiting for intro to complete...');
  await page.waitForTimeout(10000);

  const canvas = await page.$('canvas');
  const box = await canvas.boundingBox();

  // Try clicking at multiple positions to find a flower
  const positions = [
    { x: box.x + box.width * 0.3, y: box.y + box.height * 0.5, name: 'left' },
    { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5, name: 'center' },
    { x: box.x + box.width * 0.7, y: box.y + box.height * 0.5, name: 'right' },
    { x: box.x + box.width * 0.5, y: box.y + box.height * 0.3, name: 'top' },
    { x: box.x + box.width * 0.5, y: box.y + box.height * 0.7, name: 'bottom' },
    { x: box.x + box.width * 0.3, y: box.y + box.height * 0.3, name: 'top-left' },
    { x: box.x + box.width * 0.7, y: box.y + box.height * 0.3, name: 'top-right' },
    { x: box.x + box.width * 0.3, y: box.y + box.height * 0.7, name: 'bottom-left' },
    { x: box.x + box.width * 0.7, y: box.y + box.height * 0.7, name: 'bottom-right' },
  ];

  let flowerFound = false;
  let clickCount = 0;

  for (const pos of positions) {
    if (flowerFound) break;
    clickCount++;
    console.log(`\n=== Click attempt ${clickCount}: ${pos.name} (${Math.round(pos.x)}, ${Math.round(pos.y)}) ===`);
    await page.mouse.click(pos.x, pos.y);
    await page.waitForTimeout(1500);

    const afterClick = await page.evaluate(() => {
      const focusCard = document.querySelector('.focus-card.on');
      const focusName = document.querySelector('.focus-card strong')?.textContent || '';
      const focusLatin = document.querySelector('.focus-card em')?.textContent || '';
      const pickButton = document.querySelector('.focus-card .pill');
      return {
        focusVisible: !!focusCard,
        focusName,
        focusLatin,
        pickButtonText: pickButton?.textContent || '',
        pickButtonDisabled: pickButton?.disabled || false,
      };
    });
    console.log('Result:', afterClick);

    if (afterClick.focusVisible) {
      flowerFound = true;
      console.log('\n*** FLOWER FOUND! ***');

      // Try to pick it
      if (afterClick.pickButtonText.includes('Pick')) {
        console.log('Picking flower...');
        await page.click('.focus-card .pill:not([disabled])');
        await page.waitForTimeout(1000);

        const afterPick = await page.evaluate(() => {
          return {
            bouquetCount: document.querySelector('.bouquet-count')?.textContent || '0',
            focusVisible: document.querySelector('.focus-card.on') !== null,
          };
        });
        console.log('After pick:', afterPick);
      }
    } else {
      // Click empty space to dismiss any focus
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
  }

  if (!flowerFound) {
    console.log('\n*** NO FLOWER FOUND - trying scroll first ***');
    // Try scrolling a bit first then clicking
    await page.mouse.wheel(0, 1000);
    await page.waitForTimeout(1000);

    // Try clicking again at a few positions after scroll
    for (const pos of positions.slice(0, 3)) {
      await page.mouse.click(pos.x, pos.y);
      await page.waitForTimeout(1500);

      const result = await page.evaluate(() => ({
        focusVisible: document.querySelector('.focus-card.on') !== null,
        focusName: document.querySelector('.focus-card strong')?.textContent || '',
      }));
      console.log('After scroll + click:', result);
      if (result.focusVisible) {
        flowerFound = true;
        break;
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
  }

  // Test bouquet panel regardless
  console.log('\n=== Testing bouquet panel ===');
  await page.click('.bouquet-toggle');
  await page.waitForTimeout(500);

  const bouquetState = await page.evaluate(() => {
    return {
      bouquetOpen: document.querySelector('.bouquet-card') !== null,
      collectedCount: document.querySelector('.bouquet-card p')?.textContent || '',
      brewButtonText: document.querySelector('.brew-button')?.textContent || '',
      brewButtonDisabled: document.querySelector('.brew-button')?.disabled || false,
    };
  });
  console.log('Bouquet state:', bouquetState);

  // Test keyboard navigation
  console.log('\n=== Testing keyboard navigation ===');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(500);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(500);
  const afterKeys = await page.evaluate(() => document.querySelector('.journey span')?.style.transform || '');
  console.log('After keyboard:', afterKeys);

  // Take screenshot
  await page.screenshot({ path: 'garden-test2.png', fullPage: true });
  console.log('\nScreenshot saved as garden-test2.png');

  await browser.close();
})();