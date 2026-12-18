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

  // Wait for scene to stabilize (intro skipped via ?p=0.15)
  console.log('Waiting for scene to stabilize...');
  await page.waitForTimeout(3000);

  // Check live.flowerHeads
  const flowerHeadsInfo = await page.evaluate(() => {
    return window.live?.flowerHeads?.length || 0;
  });
  console.log('live.flowerHeads count:', flowerHeadsInfo);

  // Check camera position
  const cameraInfo = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    if (canvas && canvas.__r3f) {
      const camera = canvas.__r3f.getState().camera;
      return { position: camera.position.toArray() };
    }
    return { position: 'unknown' };
  });
  console.log('Camera position:', cameraInfo);

  // Check if we're in the right area - scroll first
  console.log('\n=== Scrolling to get closer to flowers ===');
  await page.mouse.wheel(0, 2000);
  await page.waitForTimeout(2000);

  const afterScroll = await page.evaluate(() => {
    return {
      scrolled: document.querySelector('.journey span')?.style.transform || '',
      flowerHeads: window.live?.flowerHeads?.length || 0,
    };
  });
  console.log('After scroll:', afterScroll);

  const canvas = await page.$('canvas');
  const box = await canvas.boundingBox();

  // Try clicking at multiple positions
  const positions = [
    { x: box.x + box.width * 0.3, y: box.y + box.height * 0.5, name: 'left' },
    { x: box.x + box.width * 0.5, y: box.y + box.height * 0.5, name: 'center' },
    { x: box.x + box.width * 0.7, y: box.y + box.height * 0.5, name: 'right' },
    { x: box.x + box.width * 0.5, y: box.y + box.height * 0.3, name: 'top' },
    { x: box.x + box.width * 0.7, y: box.y + box.height * 0.3, name: 'top-right' },
    { x: box.x + box.width * 0.3, y: box.y + box.height * 0.7, name: 'bottom-left' },
  ];

  let flowerFound = false;

  for (const pos of positions) {
    if (flowerFound) break;
    console.log(`\n=== Click: ${pos.name} ===`);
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
      if (afterClick.pickButtonText.includes('Pick')) {
        console.log('Picking flower...');
        await page.click('.focus-card .pill:not([disabled])');
        await page.waitForTimeout(1000);

        const afterPick = await page.evaluate(() => ({
          bouquetCount: document.querySelector('.bouquet-count')?.textContent || '0',
          focusVisible: document.querySelector('.focus-card.on') !== null,
        }));
        console.log('After pick:', afterPick);
      }
    } else {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
  }

  if (!flowerFound) {
    console.log('\n*** NO FLOWER FOUND - checking live.flowerHeads again ***');
    const finalHeads = await page.evaluate(() => window.live?.flowerHeads?.length || 0);
    console.log('Final flowerHeads count:', finalHeads);
  }

  await page.screenshot({ path: 'garden-test3.png', fullPage: true });
  console.log('\nScreenshot saved as garden-test3.png');

  await browser.close();
})();