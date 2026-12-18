const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  page.on('console', msg => console.log('[BROWSER]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[PAGE ERROR]', err.message));

  // Navigate to the dev server at tea party position (routeT=0.64)
  const url = 'http://127.0.0.1:5173/?q=low&fx=0&p=0.64';
  console.log('Navigating to:', url);

  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('canvas', { timeout: 15000 });
  await page.waitForTimeout(3000);

  // Check for HAVVA label in all divs
  const label = await page.evaluate(() => {
    const divs = document.querySelectorAll('div');
    for (const div of divs) {
      if (div.textContent?.includes('HAVVA')) return div.textContent;
    }
    return null;
  });
  console.log('HAVVA label found:', label ? 'YES - ' + label : 'NO');

  // Also check the drei HTML overlay
  const overlay = await page.evaluate(() => {
    const overlay = document.querySelector('[data-r3f-overlay]') || document.querySelector('.r3f-html-overlay');
    if (overlay) return overlay.textContent;
    return 'no overlay found';
  });
  console.log('Overlay text:', overlay);

  await page.screenshot({ path: 'havva-highpoly-064.png', fullPage: true });
  console.log('Screenshot saved: havva-highpoly-064.png');

  await browser.close();
})();