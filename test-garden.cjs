const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  // Listen for console messages
  page.on('console', msg => console.log('[BROWSER]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[ERROR]', err.message));

  console.log('Loading page...');
  await page.goto('http://127.0.0.1:5174?q=high', { waitUntil: 'networkidle', timeout: 60000 });
  console.log('Page loaded');

  // Wait for canvas to be ready
  await page.waitForSelector('canvas', { timeout: 30000 });
  console.log('Canvas found');

  // Wait for intro to complete (8 seconds + delay)
  console.log('Waiting for intro to complete...');
  await page.waitForTimeout(10000);

  // Check initial state
  const initialState = await page.evaluate(() => {
    // Check for Zustand store
    const store = window.__zustand_store__ || window.useValley;
    return {
      hasCanvas: !!document.querySelector('canvas'),
      scrollHint: document.querySelector('.scroll-hint')?.classList.contains('on') || false,
      bouquetCount: document.querySelector('.bouquet-count')?.textContent || '0',
      focusCardVisible: document.querySelector('.focus-card.on') !== null,
    };
  });
  console.log('Initial state:', initialState);

  // Test scroll to walk
  console.log('\n=== Testing scroll to walk ===');
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(1000);

  const afterScroll = await page.evaluate(() => {
    const scrolled = document.querySelector('.journey span')?.style.transform || '';
    return { scrolled };
  });
  console.log('After scroll:', afterScroll);

  // Test clicking on canvas to find a flower
  console.log('\n=== Testing click interaction ===');
  const canvas = await page.$('canvas');
  const box = await canvas.boundingBox();

  // Click in center of canvas
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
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
  console.log('After click:', afterClick);

  // If we found a flower, try to pick it
  if (afterClick.focusVisible && afterClick.pickButtonText.includes('Pick')) {
    console.log('\n=== Testing pick flower ===');
    await page.click('.focus-card .pill:not([disabled])');
    await page.waitForTimeout(1000);

    const afterPick = await page.evaluate(() => {
      return {
        bouquetCount: document.querySelector('.bouquet-count')?.textContent || '0',
        focusVisible: document.querySelector('.focus-card.on') !== null,
        focusCardText: document.querySelector('.focus-card')?.textContent || '',
      };
    });
    console.log('After pick:', afterPick);
  }

  // Test bouquet panel
  console.log('\n=== Testing bouquet panel ===');
  await page.click('.bouquet-toggle');
  await page.waitForTimeout(500);

  const bouquetState = await page.evaluate(() => {
    return {
      bouquetOpen: document.querySelector('.bouquet-card') !== null,
      collectedCount: document.querySelector('.bouquet-card p')?.textContent || '',
      brewButtonText: document.querySelector('.brew-button')?.textContent || '',
      brewButtonDisabled: document.querySelector('.brew-button')?.disabled || false,
      teaStatus: document.querySelector('.tea-status')?.textContent || '',
    };
  });
  console.log('Bouquet state:', bouquetState);

  // Test sound toggle
  console.log('\n=== Testing sound toggle ===');
  const soundBefore = await page.evaluate(() => document.querySelector('button[title="Nature sounds"]')?.textContent || '');
  await page.click('button[title="Nature sounds"]');
  await page.waitForTimeout(500);
  const soundAfter = await page.evaluate(() => document.querySelector('button[title="Nature sounds"]')?.textContent || '');
  console.log('Sound toggle:', { before: soundBefore, after: soundAfter });

  // Test fullscreen
  console.log('\n=== Testing fullscreen ===');
  await page.click('button[title="Fullscreen"]');
  await page.waitForTimeout(1000);
  const fullscreenState = await page.evaluate(() => !!document.fullscreenElement);
  console.log('Fullscreen:', fullscreenState);
  if (fullscreenState) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }

  // Test keyboard navigation
  console.log('\n=== Testing keyboard navigation ===');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(500);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(500);
  const afterKeys = await page.evaluate(() => document.querySelector('.journey span')?.style.transform || '');
  console.log('After keyboard:', afterKeys);

  // Take screenshot
  await page.screenshot({ path: 'garden-test.png', fullPage: true });
  console.log('\nScreenshot saved as garden-test.png');

  console.log('\n=== SUMMARY ===');
  console.log('All interactive features tested!');

  await browser.close();
})();