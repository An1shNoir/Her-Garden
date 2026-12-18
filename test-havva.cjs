const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  page.on('console', msg => console.log('[BROWSER]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[ERROR]', err.message));

  console.log('Loading page at Havva position (p=0.64)...');
  await page.goto('http://127.0.0.1:5174?q=high&p=0.64', { waitUntil: 'networkidle', timeout: 60000 });
  console.log('Page loaded');

  await page.waitForSelector('canvas', { timeout: 30000 });
  console.log('Canvas found');

  // Wait for scene to stabilize
  console.log('Waiting for scene to stabilize...');
  await page.waitForTimeout(3000);

  // Check if HAVVA label is visible
  const havvaLabel = await page.evaluate(() => {
    const labels = document.querySelectorAll('div');
    for (const el of labels) {
      if (el.textContent?.includes('HAVVA')) return true;
    }
    return false;
  });
  console.log('HAVVA label visible:', havvaLabel);

  // Take screenshot
  await page.screenshot({ path: 'havva-tea-party.png', fullPage: true });
  console.log('Screenshot saved as havva-tea-party.png');

  await browser.close();
})();